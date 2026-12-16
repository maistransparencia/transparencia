-- Fato: alarme interno de leitura da Farmacia SUS por UF e dia (queda em grupo). Nao aparece na tela do cidadao.
-- Grao: codigo_uf, data_coleta. Causas, por precedencia:
--   coleta_falhou: todos os portais da UF com coleta falhou no dia (causa nossa; nunca vira apagao_ministerio);
--   apagao_ministerio: entre os portais com coleta bem-sucedida (minimo configurado), a parcela sem enviar estoque
--     subiu pelo menos o limiar frente a 7 dias antes; e indicio de causa externa aos municipios, nao conclusao;
--   normal.
{{ config(
    materialized = 'view' if var('test_mode', false) else 'table'
) }}

{% set limiar_queda_em_grupo = var('farmacia_sus_limiar_queda_em_grupo', 0.30) %}
{% set minimo_portais_queda_em_grupo = var('farmacia_sus_minimo_portais_queda_em_grupo', 3) %}

with por_uf_dia as (
    select
        codigo_uf,
        data_coleta,
        count(*)::integer as total_portais,
        count(*) filter (where causa_alarme = 'coleta_falhou')::integer as total_portais_coleta_falhou,
        count(*) filter (where causa_alarme <> 'coleta_falhou')::integer as total_portais_com_coleta,
        count(*) filter (where causa_alarme = 'cidade_parou_de_enviar')::integer as total_portais_parou_de_enviar
    from {{ ref('fct_farmacia_alarme_leitura') }}
    group by codigo_uf, data_coleta
),

com_percentual as (
    select
        *,
        case
            when total_portais_com_coleta > 0
            then total_portais_parou_de_enviar::numeric / total_portais_com_coleta
        end as percentual_portais_parou_de_enviar
    from por_uf_dia
)

select
    atual.codigo_uf,
    atual.data_coleta,
    case
        when atual.total_portais_coleta_falhou = atual.total_portais then 'coleta_falhou'
        when atual.total_portais_com_coleta >= {{ minimo_portais_queda_em_grupo }}
            and atual.percentual_portais_parou_de_enviar - semana_anterior.percentual_portais_parou_de_enviar
                >= {{ limiar_queda_em_grupo }} then 'apagao_ministerio'
        else 'normal'
    end as causa_alarme_uf,
    atual.total_portais,
    atual.total_portais_coleta_falhou,
    atual.total_portais_parou_de_enviar,
    atual.percentual_portais_parou_de_enviar,
    semana_anterior.percentual_portais_parou_de_enviar as percentual_portais_parou_de_enviar_semana_anterior
from com_percentual as atual
left join com_percentual as semana_anterior
    on atual.codigo_uf = semana_anterior.codigo_uf
    and semana_anterior.data_coleta = atual.data_coleta - 7
