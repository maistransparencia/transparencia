-- Staging: emendas_cad
-- Casts text → numeric e padroniza nomes de colunas.

with source as (
    select * from {{ source('raw_fiorilli', 'emendas_cad') }}
),

renamed as (
    select
        portal_slug,
        ano::int as ano,
        empresa as empresa_id,
        nullif(trim(numero_emenda), '') as numero_emenda,
        nullif(trim(resumo), '') as resumo,
        nullif(trim(objeto), '') as objeto_emenda,
        nullif(replace(valor_total, ',', '.'), '')::numeric(15, 2) as valor_total,
        nullif(replace(empenhado, ',', '.'), '')::numeric(15, 2) as empenhado,
        nullif(trim(autor), '') as autor,
        nullif(trim(tipo_emenda_descr), '') as tipo_emenda,
        nullif(trim(esfera_origem), '') as esfera_origem,
        nullif(trim(ato_normativo), '') as ato_normativo,
        nullif(trim(destinacao_descr), '') as destinacao,
        to_date(nullif(left(trim(data), 10), ''), 'dd/mm/yyyy') as data_emenda
    from source
)

select
    portal_slug,
    ano,
    empresa_id,
    numero_emenda,
    resumo,
    objeto_emenda,
    valor_total,
    empenhado,
    autor,
    tipo_emenda,
    esfera_origem,
    ato_normativo,
    destinacao,
    data_emenda
from renamed
