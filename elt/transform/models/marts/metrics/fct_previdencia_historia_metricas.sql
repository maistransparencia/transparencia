{{ config(materialized='table') }}

with portais as (
    select
        portal_slug,
        previdencia_sigla,
        previdencia_cnpj,
        plano_saude_habilitado,
        plano_saude_sigla,
        plano_saude_cnpj
    from {{ ref('dim_portais') }}
),

despesas_filtradas as (
    select
        d.portal_slug,
        d.ano,
        d.elemento,
        coalesce(d.empenhado_liquido, 0) as empenhado_liquido,
        coalesce(d.liquidado, 0) as liquidado,
        coalesce(d.pago, 0) as pago,
        (
            d.elemento = '13' and (
                (
                    nullif(trim(p.previdencia_sigla), '') is not null and (
                        lower({{ target.schema }}.unaccent(d.fornecedor_nome)) ilike '%' || lower({{ target.schema }}.unaccent(p.previdencia_sigla)) || '%'
                        or lower({{ target.schema }}.unaccent(d.natureza_despesa)) ilike '%' || lower({{ target.schema }}.unaccent(p.previdencia_sigla)) || '%'
                        or lower({{ target.schema }}.unaccent(d.descricao)) ilike '%' || lower({{ target.schema }}.unaccent(p.previdencia_sigla)) || '%'
                    )
                )
                or (
                    nullif(trim(p.previdencia_cnpj), '') is not null
                    and regexp_replace(coalesce(d.fornecedor_cpf_cnpj, ''), '[^0-9]', '', 'g') = p.previdencia_cnpj
                )
                or lower({{ target.schema }}.unaccent(d.fornecedor_nome)) ilike '%rpps%'
                or lower({{ target.schema }}.unaccent(d.natureza_despesa)) ilike '%rpps%'
                or lower({{ target.schema }}.unaccent(d.descricao)) ilike '%rpps%'
            )
        ) as is_patronal,
        (
            p.plano_saude_habilitado = true
            and d.elemento not in ('13', '71', '97')
            and (
                (
                    nullif(trim(p.plano_saude_sigla), '') is not null and (
                        lower({{ target.schema }}.unaccent(d.fornecedor_nome)) ilike '%' || lower({{ target.schema }}.unaccent(p.plano_saude_sigla)) || '%'
                        or lower({{ target.schema }}.unaccent(d.natureza_despesa)) ilike '%' || lower({{ target.schema }}.unaccent(p.plano_saude_sigla)) || '%'
                        or lower({{ target.schema }}.unaccent(d.descricao)) ilike '%' || lower({{ target.schema }}.unaccent(p.plano_saude_sigla)) || '%'
                    )
                )
                or (
                    nullif(trim(p.plano_saude_cnpj), '') is not null
                    and regexp_replace(coalesce(d.fornecedor_cpf_cnpj, ''), '[^0-9]', '', 'g') = p.plano_saude_cnpj
                )
            )
        ) as is_casp
    from {{ ref('fct_despesas') }} d
    join portais p on d.portal_slug = p.portal_slug
    where
        d.fonte = 'exercicio'
        and (
            d.elemento in ('13', '71', '97')
            or (
                nullif(trim(p.previdencia_sigla), '') is not null and (
                    lower({{ target.schema }}.unaccent(d.fornecedor_nome)) ilike '%' || lower({{ target.schema }}.unaccent(p.previdencia_sigla)) || '%'
                    or lower({{ target.schema }}.unaccent(d.natureza_despesa)) ilike '%' || lower({{ target.schema }}.unaccent(p.previdencia_sigla)) || '%'
                    or lower({{ target.schema }}.unaccent(d.descricao)) ilike '%' || lower({{ target.schema }}.unaccent(p.previdencia_sigla)) || '%'
                )
            )
            or (
                nullif(trim(p.previdencia_cnpj), '') is not null
                and regexp_replace(coalesce(d.fornecedor_cpf_cnpj, ''), '[^0-9]', '', 'g') = p.previdencia_cnpj
            )
            or (
                p.plano_saude_habilitado = true and (
                    (
                        nullif(trim(p.plano_saude_sigla), '') is not null and (
                            lower({{ target.schema }}.unaccent(d.fornecedor_nome)) ilike '%' || lower({{ target.schema }}.unaccent(p.plano_saude_sigla)) || '%'
                            or lower({{ target.schema }}.unaccent(d.natureza_despesa)) ilike '%' || lower({{ target.schema }}.unaccent(p.plano_saude_sigla)) || '%'
                            or lower({{ target.schema }}.unaccent(d.descricao)) ilike '%' || lower({{ target.schema }}.unaccent(p.plano_saude_sigla)) || '%'
                        )
                    )
                    or (
                        nullif(trim(p.plano_saude_cnpj), '') is not null
                        and regexp_replace(coalesce(d.fornecedor_cpf_cnpj, ''), '[^0-9]', '', 'g') = p.plano_saude_cnpj
                    )
                )
            )
            or lower({{ target.schema }}.unaccent(d.descricao)) ilike '%rpps%'
            or lower({{ target.schema }}.unaccent(d.natureza_despesa)) ilike '%rpps%'
        )
        and (d.tipo_empenho is null or d.tipo_empenho != 'AN')
),

despesas_previdencia as (
    select
        portal_slug,
        ano,
        sum(case when elemento = '97' then empenhado_liquido else 0 end) as total_aporte_exigido,
        sum(case when elemento = '97' then pago else 0 end) as total_aporte_quitado,
        sum(case when is_patronal then empenhado_liquido else 0 end) as total_empenhado_patronal,
        sum(case when is_patronal then liquidado else 0 end) as total_liquidado_patronal,
        sum(case when is_patronal then pago else 0 end) as total_pago_patronal,
        sum(case when elemento = '71' then pago else 0 end) as total_amortizacao_divida,
        sum(case when is_casp then empenhado_liquido else 0 end) as total_casp_plano_saude,
        sum(empenhado_liquido) as total_empenhado,
        sum(liquidado) as total_liquidado,
        sum(pago) as total_pago
    from despesas_filtradas
    group by portal_slug, ano
),

pessoal_mes_referencia as (
    select
        f.portal_slug,
        f.ano,
        f.matricula,
        f.categoria_regime,
        f.regime_previdenciario,
        max(f.mes) over (partition by f.portal_slug, f.ano) as mes_referencia_folha,
        f.mes
    from {{ ref('fct_pessoal') }} f
),

pessoal_previdencia as (
    select
        portal_slug,
        ano,
        max(mes_referencia_folha) as mes_referencia_folha,
        count(distinct matricula) filter (where categoria_regime in ('efetivo_concurso', 'efetivo_comissao'))
            + count(*) filter (where matricula is null and categoria_regime in ('efetivo_concurso', 'efetivo_comissao')) as servidores_efetivos,
        count(distinct matricula) filter (where categoria_regime in ('comissionado', 'contrato_temporario'))
            + count(*) filter (where matricula is null and categoria_regime in ('comissionado', 'contrato_temporario')) as servidores_temporarios,
        count(distinct matricula) filter (where regime_previdenciario = 'rpps')
            + count(*) filter (where matricula is null and regime_previdenciario = 'rpps') as servidores_contribuintes_instituto
    from pessoal_mes_referencia
    where mes = mes_referencia_folha
    group by portal_slug, ano
),

calculos as (
    select
        d.portal_slug,
        d.ano,
        d.total_aporte_exigido::numeric(15, 2) as total_aporte_exigido,
        d.total_aporte_quitado::numeric(15, 2) as total_aporte_quitado,
        case
            when d.total_aporte_exigido > 0
            then (d.total_aporte_quitado / d.total_aporte_exigido) * 100
            else 100
        end::numeric(15, 4) as taxa_adimplencia_aporte,
        d.total_empenhado_patronal::numeric(15, 2) as total_empenhado_patronal,
        d.total_liquidado_patronal::numeric(15, 2) as total_liquidado_patronal,
        d.total_pago_patronal::numeric(15, 2) as total_pago_patronal,
        greatest(0, d.total_liquidado_patronal - d.total_pago_patronal)::numeric(15, 2) as rombo_patronal_nao_repassado,
        d.total_amortizacao_divida::numeric(15, 2) as total_amortizacao_divida,
        d.total_casp_plano_saude::numeric(15, 2) as total_casp_plano_saude,
        d.total_empenhado::numeric(15, 2) as total_empenhado,
        d.total_liquidado::numeric(15, 2) as total_liquidado,
        d.total_pago::numeric(15, 2) as total_pago,
        coalesce(p.servidores_efetivos, 0)::integer as servidores_efetivos,
        coalesce(p.servidores_temporarios, 0)::integer as servidores_temporarios,
        coalesce(p.servidores_contribuintes_instituto, 0)::integer as servidores_contribuintes_instituto,
        p.mes_referencia_folha::integer as mes_referencia_folha
    from despesas_previdencia d
    left join pessoal_previdencia p
        on d.portal_slug = p.portal_slug
        and d.ano = p.ano
)

select
    {{ dbt_utils.generate_surrogate_key(['portal_slug', 'ano']) }} as previdencia_historia_id,
    portal_slug,
    ano,
    total_aporte_exigido,
    total_aporte_quitado,
    taxa_adimplencia_aporte,
    total_empenhado_patronal,
    total_liquidado_patronal,
    total_pago_patronal,
    rombo_patronal_nao_repassado,
    total_amortizacao_divida,
    total_casp_plano_saude,
    total_empenhado,
    total_liquidado,
    total_pago,
    servidores_efetivos,
    servidores_temporarios,
    servidores_contribuintes_instituto,
    mes_referencia_folha
from calculos
