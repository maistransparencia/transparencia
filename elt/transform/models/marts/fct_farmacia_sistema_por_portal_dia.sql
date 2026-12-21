-- Fato: de qual sistema (horus, si_bnafar) vem o estoque de cada portal, a cada dia de coleta.
-- Grao: portal_slug, data_coleta (ultima coleta do dia). O sistema e o da posicao de estoque mais nova conhecida
-- naquele dia (estoque do raw e append-only); posicao antiga de outro sistema nao define o sistema.
-- Codigos: horus, si_bnafar, ambos_sistemas (empate na posicao mais nova), sistema_nao_informado, sem_estoque.
{{ config(
    materialized = 'view' if var('test_mode', false) else 'table'
) }}

with portais as (
    select
        portal_slug,
        left(cod_ibge::bigint::text, 2) as codigo_uf
    from {{ ref('dim_portais') }}
    where cod_ibge is not null
),

coleta_do_dia as (
    select distinct on (portal_slug, data_coleta)
        portal_slug,
        data_coleta,
        status_coleta,
        total_registros_estoque,
        mensagem_erro
    from {{ ref('stg_farmacia_sus__coletas') }}
    where data_coleta is not null
    order by portal_slug, data_coleta, data_hora_coleta desc
),

-- Agrega antes de cruzar: uma linha por portal, dia em que o registro foi visto, posicao e sistema.
posicao_por_sistema as (
    select
        portal_slug,
        data_coleta as data_coleta_registro,
        data_posicao_estoque,
        coalesce(sigla_sistema_origem, 'sistema_nao_informado') as sigla_sistema_origem
    from {{ ref('stg_farmacia_sus__estoque_medicamentos') }}
    where data_posicao_estoque is not null
        and data_coleta is not null
    group by portal_slug, data_coleta, data_posicao_estoque, coalesce(sigla_sistema_origem, 'sistema_nao_informado')
),

posicao_conhecida as (
    select
        coleta_do_dia.portal_slug,
        coleta_do_dia.data_coleta,
        posicao_por_sistema.data_posicao_estoque,
        posicao_por_sistema.sigla_sistema_origem,
        max(posicao_por_sistema.data_posicao_estoque) over (
            partition by coleta_do_dia.portal_slug, coleta_do_dia.data_coleta
        ) as data_posicao_mais_recente
    from coleta_do_dia
    inner join posicao_por_sistema
        on posicao_por_sistema.portal_slug = coleta_do_dia.portal_slug
        and posicao_por_sistema.data_coleta_registro <= coleta_do_dia.data_coleta
        and posicao_por_sistema.data_posicao_estoque <= coleta_do_dia.data_coleta
),

sistema_da_posicao_mais_nova as (
    select
        portal_slug,
        data_coleta,
        data_posicao_mais_recente,
        count(distinct sigla_sistema_origem) filter (where sigla_sistema_origem <> 'sistema_nao_informado')::integer as total_sistemas,
        min(sigla_sistema_origem) filter (where sigla_sistema_origem <> 'sistema_nao_informado') as unico_sistema
    from posicao_conhecida
    where data_posicao_estoque = data_posicao_mais_recente
    group by portal_slug, data_coleta, data_posicao_mais_recente
)

select
    coleta_do_dia.portal_slug,
    portais.codigo_uf,
    coleta_do_dia.data_coleta,
    coleta_do_dia.status_coleta,
    coleta_do_dia.total_registros_estoque,
    coleta_do_dia.mensagem_erro,
    case
        when sistema_da_posicao_mais_nova.portal_slug is null then 'sem_estoque'
        when sistema_da_posicao_mais_nova.total_sistemas = 0 then 'sistema_nao_informado'
        when sistema_da_posicao_mais_nova.total_sistemas > 1 then 'ambos_sistemas'
        else sistema_da_posicao_mais_nova.unico_sistema
    end as sigla_sistema_origem,
    sistema_da_posicao_mais_nova.data_posicao_mais_recente
from coleta_do_dia
inner join portais
    on coleta_do_dia.portal_slug = portais.portal_slug
left join sistema_da_posicao_mais_nova
    on coleta_do_dia.portal_slug = sistema_da_posicao_mais_nova.portal_slug
    and coleta_do_dia.data_coleta = sistema_da_posicao_mais_nova.data_coleta
