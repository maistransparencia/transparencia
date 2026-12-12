{{
    config(
        materialized='table'
    )
}}

with receitas_root as (
    select
        t.portal_slug,
        t.empresa_id,
        t.ano,
        t.codigo,
        t.previsao_atualizada,
        t.arrecadado
    from {{ ref('fct_receitas') }} t
    where t.tipo_receita = 'orcamentaria'
      and not exists (
        select 1 from {{ ref('fct_receitas') }} t2
        where t2.tipo_receita = t.tipo_receita
          and t2.ano = t.ano
          and t2.empresa_id = t.empresa_id
          and t2.codigo != t.codigo
          and t.codigo like rtrim(t2.codigo, '0.') || '%'
          and length(rtrim(t2.codigo, '0.')) < length(rtrim(t.codigo, '0.'))
      )
),

totais_orcamentarios as (
    select
        portal_slug,
        empresa_id,
        ano,
        sum(coalesce(previsao_atualizada, 0)) as total_previsto,
        sum(coalesce(arrecadado, 0)) as total_arrecadado,
        sum(
            case
                when codigo like '1%' or codigo like '9%' or codigo like '7%'
                then coalesce(arrecadado, 0)
                else 0
            end
        ) as receita_corrente_liquida
    from receitas_root
    group by portal_slug, empresa_id, ano
),

receitas_breakdown_root as (
    select
        t.portal_slug,
        t.empresa_id,
        t.ano,
        t.tipo_receita,
        t.codigo,
        t.descricao,
        t.previsao_atualizada,
        t.arrecadado
    from {{ ref('fct_receitas') }} t
    where t.tipo_receita = 'extra_orcamentaria'
       or not exists (
        select 1 from {{ ref('fct_receitas') }} t2
        where t2.tipo_receita = t.tipo_receita
          and t2.ano = t.ano
          and t2.empresa_id = t.empresa_id
          and t2.codigo != t.codigo
          and t.codigo like rtrim(t2.codigo, '0.') || '%'
          and length(rtrim(t2.codigo, '0.')) < length(rtrim(t.codigo, '0.'))
    )
),

receitas_breakdown as (
    select
        portal_slug,
        empresa_id,
        ano,
        sum(case when tipo_receita = 'uniao' then coalesce(previsao_atualizada, 0) else 0 end) as transferencias_uniao_previsto,
        sum(case when tipo_receita = 'uniao' then coalesce(arrecadado, 0) else 0 end) as transferencias_uniao_arrecadado,
        sum(case when tipo_receita = 'estado' then coalesce(previsao_atualizada, 0) else 0 end) as transferencias_estado_previsto,
        sum(case when tipo_receita = 'estado' then coalesce(arrecadado, 0) else 0 end) as transferencias_estado_arrecadado,
        sum(case when tipo_receita = 'extra_orcamentaria' then coalesce(arrecadado, 0) else 0 end) as receita_extra_orcamentaria_arrecadado
    from receitas_breakdown_root
    group by portal_slug, empresa_id, ano
),

carros_chefe as (
    select
        portal_slug,
        empresa_id,
        ano,
        sum(
            case
                when (codigo like '1711.51%' or codigo like '1.7.1.8.01.2%' or codigo like '1718012%' or codigo ilike '%FPM%' or descricao ilike '%FPM%' or {{ target.schema }}.unaccent(descricao) ilike '%PARTICIPACAO DOS MUNICIPIOS%')
                     and codigo not like '1711.00%' and codigo not like '9%'
                then coalesce(arrecadado, 0)
                else 0
            end
        ) as fpm_arrecadado,
        sum(
            case
                when (codigo like '1721.50%' or codigo like '1.7.2.8.01.1%' or codigo like '1728011%' or codigo ilike '%ICMS%' or descricao ilike '%ICMS%')
                     and codigo not like '1721.00%' and codigo not like '1720.00%' and codigo not like '9%'
                then coalesce(arrecadado, 0)
                else 0
            end
        ) as icms_arrecadado,
        sum(
            case
                when (codigo like '1112.50%' or codigo like '1114.51%' or codigo like '1.1.1.8.01%' or codigo like '1.1.1.8.02%' or descricao ilike '%IPTU%' or descricao ilike '%ISS%' or {{ target.schema }}.unaccent(descricao) ilike '%SERVICOS DE QUALQUER NATUREZA%')
                     and codigo not like '1114.00%' and codigo not like '1110.00%' and codigo not like '9%'
                then coalesce(arrecadado, 0)
                else 0
            end
        ) as iss_iptu_arrecadado
    from {{ ref('fct_receitas') }}
    where tipo_receita in ('orcamentaria', 'uniao', 'estado')
    group by portal_slug, empresa_id, ano
),

emendas_classificadas as (
    select
        portal_slug,
        empresa_id,
        ano,
        coalesce(valor_total, empenhado, 0) as valor_programado,
        coalesce(empenhado, 0) as valor_empenhado,
        upper(coalesce(esfera_origem, '')) as esfera_origem,
        {{ target.schema }}.unaccent(lower(split_part(coalesce(tipo_emenda, ''), ' ', 1))) as tipo_emenda_codigo,
        {{ target.schema }}.unaccent(lower(coalesce(resumo, '') || ' ' || coalesce(destinacao, ''))) ~ '\m(transferencia especial|pix)\M' as menciona_transferencia_especial
    from {{ ref('fct_emendas') }}
),

-- classificação pela fonte: esfera_origem e tipo_emenda; só a transferência especial depende de texto, com fronteira de palavra.
-- Na esfera federal, a transferência especial (EC 105/2019, art. 166-A) só existe em emenda individual.
emendas_fct as (
    select
        portal_slug,
        empresa_id,
        ano,
        sum(case when esfera_origem = 'FEDERAL' and tipo_emenda_codigo = 'individual' and menciona_transferencia_especial then valor_programado else 0 end) as emendas_federais_transferencia_especial_programado,
        sum(case when esfera_origem = 'FEDERAL' and tipo_emenda_codigo = 'individual' and not menciona_transferencia_especial then valor_programado else 0 end) as emendas_federais_individuais_programado,
        sum(case when esfera_origem = 'FEDERAL' and tipo_emenda_codigo = 'bancada' then valor_programado else 0 end) as emendas_federais_bancada_programado,
        sum(case when esfera_origem = 'FEDERAL' and tipo_emenda_codigo = 'comissao' then valor_programado else 0 end) as emendas_federais_comissao_programado,
        sum(case when esfera_origem = 'FEDERAL' and tipo_emenda_codigo not in ('individual', 'bancada', 'comissao') then valor_programado else 0 end) as emendas_federais_demais_programado,
        sum(case when esfera_origem = 'ESTADUAL' and menciona_transferencia_especial then valor_programado else 0 end) as emendas_estaduais_transferencia_especial_programado,
        sum(case when esfera_origem = 'ESTADUAL' and not menciona_transferencia_especial then valor_programado else 0 end) as emendas_estaduais_demais_programado,
        sum(valor_empenhado) as emendas_total_empenhado
    from emendas_classificadas
    group by portal_slug, empresa_id, ano
),

receitas_base as (
    select
        t.portal_slug,
        t.empresa_id,
        t.ano,
        t.total_previsto,
        t.total_arrecadado,
        t.receita_corrente_liquida,
        coalesce(b.transferencias_uniao_previsto, 0) as transferencias_uniao_previsto,
        coalesce(b.transferencias_uniao_arrecadado, 0) as transferencias_uniao_arrecadado,
        coalesce(b.transferencias_estado_previsto, 0) as transferencias_estado_previsto,
        coalesce(b.transferencias_estado_arrecadado, 0) as transferencias_estado_arrecadado,
        coalesce(b.receita_extra_orcamentaria_arrecadado, 0) as receita_extra_orcamentaria_arrecadado,
        coalesce(c.fpm_arrecadado, 0) as fpm_arrecadado,
        coalesce(c.icms_arrecadado, 0) as icms_arrecadado,
        coalesce(c.iss_iptu_arrecadado, 0) as iss_iptu_arrecadado,
        coalesce(ef.emendas_federais_transferencia_especial_programado, 0) as emendas_federais_transferencia_especial_programado,
        coalesce(ef.emendas_federais_individuais_programado, 0) as emendas_federais_individuais_programado,
        coalesce(ef.emendas_federais_bancada_programado, 0) as emendas_federais_bancada_programado,
        coalesce(ef.emendas_federais_comissao_programado, 0) as emendas_federais_comissao_programado,
        coalesce(ef.emendas_federais_demais_programado, 0) as emendas_federais_demais_programado,
        coalesce(ef.emendas_estaduais_transferencia_especial_programado, 0) as emendas_estaduais_transferencia_especial_programado,
        coalesce(ef.emendas_estaduais_demais_programado, 0) as emendas_estaduais_demais_programado,
        coalesce(ef.emendas_total_empenhado, 0) as emendas_total_empenhado
    from totais_orcamentarios t
    left join receitas_breakdown b
        on t.portal_slug = b.portal_slug
        and t.empresa_id = b.empresa_id
        and t.ano = b.ano
    left join carros_chefe c
        on t.portal_slug = c.portal_slug
        and t.empresa_id = c.empresa_id
        and t.ano = c.ano
    left join emendas_fct ef
        on t.portal_slug = ef.portal_slug
        and t.empresa_id = ef.empresa_id
        and t.ano = ef.ano
),

calculos as (
    select
        portal_slug,
        empresa_id,
        ano,
        greatest(0, total_previsto - transferencias_uniao_previsto - transferencias_estado_previsto)::numeric(15, 2) as receita_propria_previsto,
        greatest(0, total_arrecadado - transferencias_uniao_arrecadado - transferencias_estado_arrecadado)::numeric(15, 2) as receita_propria_arrecadado,
        transferencias_uniao_previsto::numeric(15, 2) as transferencias_uniao_previsto,
        transferencias_uniao_arrecadado::numeric(15, 2) as transferencias_uniao_arrecadado,
        transferencias_estado_previsto::numeric(15, 2) as transferencias_estado_previsto,
        transferencias_estado_arrecadado::numeric(15, 2) as transferencias_estado_arrecadado,
        receita_extra_orcamentaria_arrecadado::numeric(15, 2) as receita_extra_orcamentaria_arrecadado,
        total_previsto::numeric(15, 2) as total_previsto,
        total_arrecadado::numeric(15, 2) as total_arrecadado,
        receita_corrente_liquida::numeric(15, 2) as receita_corrente_liquida,
        fpm_arrecadado::numeric(15, 2) as fpm_arrecadado,
        icms_arrecadado::numeric(15, 2) as icms_arrecadado,
        iss_iptu_arrecadado::numeric(15, 2) as iss_iptu_arrecadado,
        emendas_federais_transferencia_especial_programado::numeric(15, 2) as emendas_federais_transferencia_especial_programado,
        emendas_federais_individuais_programado::numeric(15, 2) as emendas_federais_individuais_programado,
        emendas_federais_bancada_programado::numeric(15, 2) as emendas_federais_bancada_programado,
        emendas_federais_comissao_programado::numeric(15, 2) as emendas_federais_comissao_programado,
        emendas_federais_demais_programado::numeric(15, 2) as emendas_federais_demais_programado,
        emendas_estaduais_transferencia_especial_programado::numeric(15, 2) as emendas_estaduais_transferencia_especial_programado,
        emendas_estaduais_demais_programado::numeric(15, 2) as emendas_estaduais_demais_programado,
        (emendas_federais_transferencia_especial_programado + emendas_federais_individuais_programado + emendas_federais_bancada_programado + emendas_federais_comissao_programado + emendas_federais_demais_programado + emendas_estaduais_transferencia_especial_programado + emendas_estaduais_demais_programado)::numeric(15, 2) as emendas_total_programado,
        emendas_total_empenhado::numeric(15, 2) as emendas_total_empenhado
    from receitas_base
)

select
    {{ dbt_utils.generate_surrogate_key(['portal_slug', 'empresa_id', 'ano']) }} as fontes_receita_id,
    portal_slug,
    empresa_id,
    ano,
    receita_propria_previsto,
    receita_propria_arrecadado,
    transferencias_uniao_previsto,
    transferencias_uniao_arrecadado,
    transferencias_estado_previsto,
    transferencias_estado_arrecadado,
    receita_extra_orcamentaria_arrecadado,
    total_previsto,
    total_arrecadado,
    receita_corrente_liquida,
    case
        when total_arrecadado > 0
        then (receita_propria_arrecadado / total_arrecadado) * 100
        else
            case
                when total_previsto > 0
                then (receita_propria_previsto / total_previsto) * 100
                else 0
            end
    end::numeric(15, 4) as pct_propria,
    case
        when (
            case
                when total_arrecadado > 0
                then (receita_propria_arrecadado / total_arrecadado) * 100
                else
                    case
                        when total_previsto > 0
                        then (receita_propria_previsto / total_previsto) * 100
                        else 0
                    end
            end
        ) < 10
        then true
        else false
    end as alerta_dependencia,
    fpm_arrecadado,
    icms_arrecadado,
    iss_iptu_arrecadado,
    emendas_federais_transferencia_especial_programado,
    emendas_federais_individuais_programado,
    emendas_federais_bancada_programado,
    emendas_federais_comissao_programado,
    emendas_federais_demais_programado,
    emendas_estaduais_transferencia_especial_programado,
    emendas_estaduais_demais_programado,
    emendas_total_programado,
    emendas_total_empenhado
from calculos
