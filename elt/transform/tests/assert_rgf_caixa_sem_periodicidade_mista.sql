{{ config(severity='warn') }}
-- Aviso: município com RGF quadrimestral e semestral no mesmo ano; o 3º quadrimestre e o 2º semestre disputam o mês 12
-- e a stg_siconfi__rgf_caixa fica com o quadrimestral.
select portal_slug, ano
from {{ source('raw_siconfi', 'siconfi_rgf') }}
where cod_conta = 'DisponibilidadeDeCaixaBrutaAnexo02'
    and trim(anexo) = 'RGF-Anexo 02'
group by portal_slug, ano
having count(distinct upper(trim(periodicidade))) > 1
