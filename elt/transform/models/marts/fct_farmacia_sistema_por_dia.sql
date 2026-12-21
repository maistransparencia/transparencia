-- Fato: quantos municipios da UF enviam estoque a cada sistema (horus, si_bnafar...), uma foto por dia de coleta estadual.
-- Grao: codigo_uf, data_coleta, sigla_sistema_origem. Vale a ultima coleta estadual de cada dia (o raw e append-only,
-- entao a serie acumula sozinha e reexecutar nao duplica nem perde dias). Sem portal_slug: a coleta estadual nao cadastra municipios.
{{ config(
    materialized = 'view' if var('test_mode', false) else 'table'
) }}

with ultima_coleta_do_dia as (
    select
        codigo_uf,
        data_coleta,
        max(data_hora_coleta) as data_hora_coleta
    from {{ ref('stg_farmacia_sus__municipios_por_sistema') }}
    group by codigo_uf, data_coleta
),

coleta as (
    select
        municipios.codigo_uf,
        municipios.data_coleta,
        municipios.codigo_ibge6,
        municipios.sigla_sistema_origem
    from {{ ref('stg_farmacia_sus__municipios_por_sistema') }} as municipios
    inner join ultima_coleta_do_dia
        on municipios.codigo_uf = ultima_coleta_do_dia.codigo_uf
        and municipios.data_coleta = ultima_coleta_do_dia.data_coleta
        and municipios.data_hora_coleta = ultima_coleta_do_dia.data_hora_coleta
),

total_uf as (
    select
        codigo_uf,
        data_coleta,
        count(distinct codigo_ibge6)::integer as total_municipios_uf
    from coleta
    group by codigo_uf, data_coleta
)

select
    coleta.codigo_uf,
    coleta.data_coleta,
    coleta.sigla_sistema_origem,
    count(distinct coleta.codigo_ibge6)::integer as total_municipios_no_sistema,
    total_uf.total_municipios_uf
from coleta
inner join total_uf
    on coleta.codigo_uf = total_uf.codigo_uf
    and coleta.data_coleta = total_uf.data_coleta
group by coleta.codigo_uf, coleta.data_coleta, coleta.sigla_sistema_origem, total_uf.total_municipios_uf
