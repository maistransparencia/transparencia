-- Fato: alarme interno de leitura da Farmacia SUS, por portal e dia. Nao aparece na tela do cidadao.
-- Grao: portal_slug, data_coleta. Causas (codigo snake_case), por precedencia:
--   coleta_falhou: ultima coleta com status falha, ou nenhum dia de coleta alem da tolerancia (causa nossa/da coleta);
--   trocou_de_sistema: a posicao mais nova passou de horus para si_bnafar (ou o inverso) em relacao ao dia anterior da serie;
--   cidade_parou_de_enviar: coleta bem-sucedida e posicao de estoque mais velha que o limite de defasagem da tela;
--   normal.
-- Indicio de leitura, nunca conclusao sobre o municipio.
{{ config(
    materialized = 'view' if var('test_mode', false) else 'table'
) }}

{% set limite_dias_defasagem = var('farmacia_sus_limite_dias_defasagem', 15) %}
{% set dias_tolerancia_sem_coleta = var('farmacia_sus_dias_tolerancia_sem_coleta', 3) %}

with serie as (
    select *
    from {{ ref('fct_farmacia_sistema_por_portal_dia') }}
),

datas_da_serie as (
    select max(data_coleta) as ultima_data_da_serie
    from serie
),

-- Um dia por portal ate a ultima data da serie: dias sem linha viram candidatos a coleta_falhou.
calendario as (
    select
        primeira.portal_slug,
        dia::date as data_coleta
    from (
        select portal_slug, min(data_coleta) as primeira_data
        from serie
        group by portal_slug
    ) as primeira
    cross join datas_da_serie
    cross join lateral generate_series(primeira.primeira_data, datas_da_serie.ultima_data_da_serie, interval '1 day') as dia
),

com_ultima_leitura as (
    select
        calendario.portal_slug,
        calendario.data_coleta,
        leitura.codigo_uf,
        leitura.status_coleta,
        leitura.sigla_sistema_origem,
        leitura.data_posicao_mais_recente,
        leitura.data_coleta as data_ultima_coleta
    from calendario
    left join lateral (
        select *
        from serie
        where serie.portal_slug = calendario.portal_slug
            and serie.data_coleta <= calendario.data_coleta
        order by serie.data_coleta desc
        limit 1
    ) as leitura on true
),

dias_avaliados as (
    select
        *,
        (data_coleta - data_ultima_coleta)::integer as dias_sem_coleta,
        (data_ultima_coleta = data_coleta) as tem_coleta_no_dia
    from com_ultima_leitura
    where data_ultima_coleta = data_coleta
        or (data_coleta - data_ultima_coleta) > {{ dias_tolerancia_sem_coleta }}
),

com_sistema_anterior as (
    select
        *,
        lag(sigla_sistema_origem) over (
            partition by portal_slug order by data_coleta
        ) as sistema_anterior
    from dias_avaliados
)

select
    portal_slug,
    codigo_uf,
    data_coleta,
    case
        when not tem_coleta_no_dia or status_coleta = 'falha' then 'coleta_falhou'
        when sigla_sistema_origem in ('horus', 'si_bnafar')
            and sistema_anterior in ('horus', 'si_bnafar')
            and sigla_sistema_origem <> sistema_anterior then 'trocou_de_sistema'
        when data_posicao_mais_recente is not null
            and (data_coleta - data_posicao_mais_recente) > {{ limite_dias_defasagem }} then 'cidade_parou_de_enviar'
        else 'normal'
    end as causa_alarme,
    (data_coleta - data_posicao_mais_recente)::integer as dias_sem_enviar_estoque,
    sigla_sistema_origem as sistema_atual,
    sistema_anterior
from com_sistema_anterior
