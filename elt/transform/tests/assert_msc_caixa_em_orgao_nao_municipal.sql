{{ config(severity='warn') }}
-- Aviso de qualidade (só equipe, não falha o build): a MSC traz caixa (111%) ou investimentos (114%) em código de poder/órgão
-- que não é da Prefeitura, do RPPS municipal nem da Câmara (ex.: RPPS federal lançado por engano).
-- Esses valores ficam fora do caixa exibido. Cada linha traz portal_slug, ano, código, último mês e o saldo daquele mês.
with saldo_mensal as (
    select
        m.portal_slug,
        m.ano::int as ano,
        m.mes_referencia::int as mes_referencia,
        trim(m.poder_orgao) as poder_orgao,
        sum(case when upper(m.natureza_conta) = 'C' then -m.valor::numeric else m.valor::numeric end) as saldo
    from {{ source('raw_siconfi', 'siconfi_msc_patrimonial') }} m
    left join {{ ref('seed_siconfi_poder_orgao') }} c
        on c.poder_orgao = trim(m.poder_orgao)
    where m.classe_conta::int = 1
        and m.tipo_valor = 'ending_balance'
        and (m.conta_contabil like '111%' or m.conta_contabil like '114%')
        and coalesce(c.classificacao, 'nao_municipal') = 'nao_municipal'
    group by m.portal_slug, m.ano::int, m.mes_referencia::int, trim(m.poder_orgao)
)

select distinct on (portal_slug, ano, poder_orgao)
    portal_slug,
    ano,
    poder_orgao,
    mes_referencia as ultimo_mes,
    saldo as saldo_fora_do_escopo
from saldo_mensal
where saldo <> 0
order by portal_slug, ano, poder_orgao, mes_referencia desc
