-- Reconciliação do caixa da Prefeitura: MSC (SICONFI) contra a Disponibilidade de Caixa Bruta do RGF (Anexo 02).
-- Grão: portal_slug, ano, mes_fim_periodo (4, 8 e 12 nos quadrimestres; 6 e 12 nos semestres).
-- O RGF vale como valor oficial quando os dois divergem acima do limiar (var limiar_reconciliacao_caixa).
with anos_semestrais as (
    select distinct portal_slug, ano
    from {{ ref('stg_siconfi__rgf_caixa') }}
    where periodicidade = 'semestral'
),

msc_prefeitura as (
    select
        portal_slug,
        ano,
        mes_referencia as mes_fim_periodo,
        sum(saldo_caixa_bancos)::numeric(18, 2) as caixa_siconfi_prefeitura
    from {{ ref('fct_saldo_caixa_siconfi') }} f
    where classificacao_orgao = 'prefeitura'
        and (
            mes_referencia = 12
            -- ano semestral fecha em 6 e 12; os demais anos, em 4, 8 e 12
            or (mes_referencia = 6 and exists (
                select 1 from anos_semestrais a where a.portal_slug = f.portal_slug and a.ano = f.ano
            ))
            or (mes_referencia in (4, 8) and not exists (
                select 1 from anos_semestrais a where a.portal_slug = f.portal_slug and a.ano = f.ano
            ))
        )
    group by portal_slug, ano, mes_referencia
),

rgf as (
    select
        portal_slug,
        ano,
        mes_fim_periodo,
        caixa_bruta_rgf::numeric(18, 2) as caixa_bruta_rgf
    from {{ ref('stg_siconfi__rgf_caixa') }}
),

cruzado as (
    select
        coalesce(m.portal_slug, r.portal_slug) as portal_slug,
        coalesce(m.ano, r.ano) as ano,
        coalesce(m.mes_fim_periodo, r.mes_fim_periodo) as mes_fim_periodo,
        m.caixa_siconfi_prefeitura,
        r.caixa_bruta_rgf
    from msc_prefeitura m
    full outer join rgf r
        on r.portal_slug = m.portal_slug
        and r.ano = m.ano
        and r.mes_fim_periodo = m.mes_fim_periodo
),

com_diferenca as (
    select
        *,
        (caixa_siconfi_prefeitura - caixa_bruta_rgf)::numeric(18, 2) as diferenca_valor,
        (abs(caixa_siconfi_prefeitura - caixa_bruta_rgf) / nullif(abs(caixa_bruta_rgf), 0))::numeric(18, 6) as diferenca_percentual
    from cruzado
)

select
    {{ dbt_utils.generate_surrogate_key(['portal_slug', 'ano', 'mes_fim_periodo']) }} as reconciliacao_id,
    portal_slug,
    ano,
    mes_fim_periodo,
    caixa_siconfi_prefeitura,
    caixa_bruta_rgf,
    diferenca_valor,
    diferenca_percentual,
    case
        when caixa_bruta_rgf is null then 'sem_referencia'
        -- RGF declarado e MSC sem caixa da Prefeitura no mês: vale o RGF (diverge); os meses anteriores do período ficam de fora do histórico
        when caixa_siconfi_prefeitura is null then 'diverge'
        when caixa_siconfi_prefeitura = caixa_bruta_rgf then 'confere'
        when diferenca_percentual is null then 'diverge'
        when diferenca_percentual <= {{ var('limiar_reconciliacao_caixa') }} then 'confere'
        else 'diverge'
    end as status_reconciliacao
from com_diferenca
