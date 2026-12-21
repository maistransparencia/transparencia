-- A contagem do mart precisa bater com a contagem direta em fct_pessoal (pessoas no mes de referencia, regime proprio), por portal e ano.
with direta as (
    select
        portal_slug,
        ano,
        count(distinct matricula) + count(*) filter (where matricula is null) as contribuintes
    from {{ ref('fct_pessoal') }} f
    where
        regime_previdenciario = 'rpps'
        and mes = (
            select max(g.mes)
            from {{ ref('fct_pessoal') }} g
            where g.portal_slug = f.portal_slug and g.ano = f.ano
        )
    group by portal_slug, ano
)

select
    m.portal_slug,
    m.ano,
    m.servidores_contribuintes_instituto,
    coalesce(d.contribuintes, 0) as contribuintes_direta
from {{ ref('fct_previdencia_historia_metricas') }} m
left join direta d
    on m.portal_slug = d.portal_slug
    and m.ano = d.ano
where m.servidores_contribuintes_instituto != coalesce(d.contribuintes, 0)
