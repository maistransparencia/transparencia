-- Staging: RGF Anexo 02 (disponibilidade de caixa bruta) do SICONFI, posição ao fim de cada período.
-- Quadrimestral: meses 4, 8 e 12; semestral: meses 6 e 12. Em reapresentação vale o período mais recente.
-- O rotulo do raw é sempre 'Padrão' (não distingue nada), então a posição é identificada por periodicidade, periodo e coluna.
-- Um município entrega só uma periodicidade por ano (conferido no raw e no teste assert_rgf_caixa_sem_periodicidade_mista);
-- se um dia vierem as duas, o 3º quadrimestre e o 2º semestre disputam o mês 12 e o desempate é explícito: periodo mais recente, depois quadrimestral.

with source as (
    select * from {{ source('raw_siconfi', 'siconfi_rgf') }}
),

posicao as (
    select
        portal_slug,
        ano::int as ano,
        cod_ibge::int as cod_ibge,
        case upper(trim(periodicidade))
            when 'Q' then 'quadrimestral'
            when 'S' then 'semestral'
        end as periodicidade,
        periodo::int as periodo,
        case trim(coluna)
            when 'Até o 1º Quadrimestre' then 4
            when 'Até o 2º Quadrimestre' then 8
            when 'Até o 3º Quadrimestre' then 12
            when 'Até o 1º Semestre' then 6
            when 'Até o 2º Semestre' then 12
        end as mes_fim_periodo,
        valor::numeric as valor,
        data_extracao
    from source
    where trim(anexo) = 'RGF-Anexo 02'
        and cod_conta = 'DisponibilidadeDeCaixaBrutaAnexo02'
        and upper(trim(periodicidade)) in ('Q', 'S')
        and trim(coluna) in ('Até o 1º Quadrimestre', 'Até o 2º Quadrimestre', 'Até o 3º Quadrimestre', 'Até o 1º Semestre', 'Até o 2º Semestre')
        and valor is not null
)

select
    portal_slug,
    ano,
    cod_ibge,
    periodicidade,
    mes_fim_periodo,
    valor as caixa_bruta_rgf,
    data_extracao
from (
    select
        *,
        row_number() over (partition by portal_slug, ano, mes_fim_periodo order by periodo desc, case periodicidade when 'quadrimestral' then 0 else 1 end) as ordem
    from posicao
) ranqueado
where ordem = 1
