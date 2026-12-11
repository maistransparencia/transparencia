{{ config(
    materialized='table',
    pre_hook="set local statement_timeout = '60min'"
) }}

-- O papel do dbt no pooler tem statement_timeout curto; este modelo cruza fct_despesas duas vezes com fct_contratos
-- por exercicio e estourou o limite na ingestao semanal. O set local vale so dentro da transacao deste modelo.

with despesas_fornecedor as (
    select
        portal_slug,
        empresa_id,
        ano,
        regexp_replace(fornecedor_cpf_cnpj, '[^\d]', '', 'g') as cnpj_clean,
        sum(case when fonte = 'exercicio' then coalesce(empenhado_liquido, 0) else 0 end) as total_empenhado_exercicio,
        sum(case when fonte = 'restos_a_pagar' then coalesce(empenhado_liquido, 0) else 0 end) as total_empenhado_rap,
        sum(coalesce(liquidado, 0)) as total_liquidado,
        sum(coalesce(pago, 0)) as total_pago,
        -- Mesma base do empenhado: o exercicio e, sem empenho do ano, os restos a pagar.
        -- O total acima (caixa do ano) mistura pagamento de empenho antigo com a reserva do ano.
        case
            when sum(case when fonte = 'exercicio' then coalesce(empenhado_liquido, 0) else 0 end) != 0
            then sum(case when fonte = 'exercicio' then coalesce(liquidado, 0) else 0 end)
            else sum(case when fonte = 'restos_a_pagar' then coalesce(liquidado, 0) else 0 end)
        end as total_liquidado_base_empenhado,
        case
            when sum(case when fonte = 'exercicio' then coalesce(empenhado_liquido, 0) else 0 end) != 0
            then sum(case when fonte = 'exercicio' then coalesce(pago, 0) else 0 end)
            else sum(case when fonte = 'restos_a_pagar' then coalesce(pago, 0) else 0 end)
        end as total_pago_base_empenhado
    from {{ ref('fct_despesas') }}
    where fornecedor_cpf_cnpj is not null
    group by portal_slug, empresa_id, ano, regexp_replace(fornecedor_cpf_cnpj, '[^\d]', '', 'g')
),

exercicios as (
    select distinct portal_slug, empresa_id, ano
    from despesas_fornecedor
),

contratos_base as (
    select
        c.contrato_id,
        c.portal_slug,
        c.empresa_id,
        e.ano,
        c.contrato_numero,
        c.licitacao_numero,
        split_part(c.licitacao_numero, '/', 1) as licitacao_clean,
        c.fornecedor_nome,
        c.fornecedor_cpf_cnpj as fornecedor_cnpj,
        regexp_replace(c.fornecedor_cpf_cnpj, '[^\d]', '', 'g') as cnpj_clean,
        coalesce(c.objeto_completo, c.objeto, 'contrato_prestacao_servicos') as objeto_descricao,
        c.data_inicio,
        c.vencimento_atual,
        coalesce(c.valor_contrato, 0) as valor_contrato_inicial,
        coalesce(c.valor_aditado, 0) as valor_aditado,
        (coalesce(c.valor_contrato, 0) + coalesce(c.valor_aditado, 0)) as valor_contrato_total,
        greatest(0, coalesce(nullif(c.empenhado, 0), (coalesce(c.valor_contrato, 0) + coalesce(c.valor_aditado, 0)), 0)) as empenhado_contrato
    from {{ ref('fct_contratos') }} c
    join exercicios e
        on c.portal_slug = e.portal_slug
       and c.empresa_id = e.empresa_id
       and (c.data_inicio is null or extract(year from c.data_inicio) <= e.ano)
       and (c.vencimento_atual is null or extract(year from c.vencimento_atual) >= e.ano)
    where c.fornecedor_cpf_cnpj is not null
      and (c.data_inicio is not null or c.vencimento_atual is not null)
),

despesas_licitacao as (
    select
        portal_slug,
        empresa_id,
        ano,
        split_part(licitacao_numero, '/', 1) as licitacao_clean,
        regexp_replace(fornecedor_cpf_cnpj, '[^\d]', '', 'g') as cnpj_clean,
        sum(case when fonte = 'exercicio' then coalesce(empenhado_liquido, 0) else 0 end) as total_empenhado_exercicio,
        sum(case when fonte = 'restos_a_pagar' then coalesce(empenhado_liquido, 0) else 0 end) as total_empenhado_rap,
        sum(coalesce(liquidado, 0)) as total_liquidado,
        sum(coalesce(pago, 0)) as total_pago,
        -- Mesma base do empenhado: o exercicio e, sem empenho do ano, os restos a pagar.
        -- O total acima (caixa do ano) mistura pagamento de empenho antigo com a reserva do ano.
        case
            when sum(case when fonte = 'exercicio' then coalesce(empenhado_liquido, 0) else 0 end) != 0
            then sum(case when fonte = 'exercicio' then coalesce(liquidado, 0) else 0 end)
            else sum(case when fonte = 'restos_a_pagar' then coalesce(liquidado, 0) else 0 end)
        end as total_liquidado_base_empenhado,
        case
            when sum(case when fonte = 'exercicio' then coalesce(empenhado_liquido, 0) else 0 end) != 0
            then sum(case when fonte = 'exercicio' then coalesce(pago, 0) else 0 end)
            else sum(case when fonte = 'restos_a_pagar' then coalesce(pago, 0) else 0 end)
        end as total_pago_base_empenhado
    from {{ ref('fct_despesas') }}
    where fornecedor_cpf_cnpj is not null
      and licitacao_numero is not null
      and trim(licitacao_numero) != ''
      and trim(licitacao_numero) != '/'
    group by
        portal_slug,
        empresa_id,
        ano,
        split_part(licitacao_numero, '/', 1),
        regexp_replace(fornecedor_cpf_cnpj, '[^\d]', '', 'g')
),

-- Restos a pagar do fornecedor sem numero de licitacao: no caixa do ano, contratos com licitacao recebem sua parte
-- (rateada como no fornecedor); sem isso, o pago do contrato perde restos de anos anteriores. Contratos sem licitacao
-- ja recebem essa parte pelo total do fornecedor, entao nao ha contagem dupla.
restos_sem_licitacao_fornecedor as (
    select
        portal_slug,
        empresa_id,
        ano,
        regexp_replace(fornecedor_cpf_cnpj, '[^\d]', '', 'g') as cnpj_clean,
        sum(coalesce(liquidado, 0)) as total_liquidado,
        sum(coalesce(pago, 0)) as total_pago
    from {{ ref('fct_despesas') }}
    where fornecedor_cpf_cnpj is not null
      and fonte = 'restos_a_pagar'
      and (licitacao_numero is null or trim(licitacao_numero) in ('', '/'))
    group by portal_slug, empresa_id, ano, regexp_replace(fornecedor_cpf_cnpj, '[^\d]', '', 'g')
),

totais_licitacao as (
    select
        portal_slug,
        empresa_id,
        ano,
        licitacao_clean,
        cnpj_clean,
        sum(empenhado_contrato) as sum_empenhado_contrato
    from contratos_base
    where licitacao_clean is not null and trim(licitacao_clean) != ''
    group by portal_slug, empresa_id, ano, licitacao_clean, cnpj_clean
),

totais_fornecedor as (
    select
        portal_slug,
        empresa_id,
        ano,
        cnpj_clean,
        sum(empenhado_contrato) as sum_empenhado_contrato
    from contratos_base
    group by portal_slug, empresa_id, ano, cnpj_clean
),

calculado as (
    select
        cb.contrato_id,
        cb.portal_slug,
        cb.empresa_id,
        cb.ano,
        cb.contrato_numero,
        cb.fornecedor_nome,
        cb.fornecedor_cnpj,
        cb.objeto_descricao,
        cb.data_inicio,
        cb.vencimento_atual,
        cb.valor_aditado,
        cb.empenhado_contrato,
        round(
            coalesce(
                case
                    when cb.licitacao_clean is not null and trim(cb.licitacao_clean) != '' then
                        (coalesce(nullif(dl.total_empenhado_exercicio, 0), nullif(dl.total_empenhado_rap, 0))
                        * (cb.empenhado_contrato / nullif(tl.sum_empenhado_contrato, 0)))
                end,
                (coalesce(nullif(df.total_empenhado_exercicio, 0), nullif(df.total_empenhado_rap, 0), 0)
                * (cb.empenhado_contrato / nullif(tf.sum_empenhado_contrato, 0))),
                0
            ),
            2
        ) as empenhado_calc,
        -- De onde veio o reservado: empenho do ano ou, sem ele, restos a pagar de anos anteriores (mesma ordem do empenhado_calc).
        case
            when cb.licitacao_clean is not null and trim(cb.licitacao_clean) != ''
             and coalesce(nullif(dl.total_empenhado_exercicio, 0), nullif(dl.total_empenhado_rap, 0))
                 * (cb.empenhado_contrato / nullif(tl.sum_empenhado_contrato, 0)) is not null
            then case when nullif(dl.total_empenhado_exercicio, 0) is not null then 'exercicio' else 'restos_a_pagar' end
            when nullif(df.total_empenhado_exercicio, 0) is not null
             and cb.empenhado_contrato / nullif(tf.sum_empenhado_contrato, 0) is not null
            then 'exercicio'
            when nullif(df.total_empenhado_rap, 0) is not null
             and cb.empenhado_contrato / nullif(tf.sum_empenhado_contrato, 0) is not null
            then 'restos_a_pagar'
            else 'sem_empenho'
        end as origem_reservado,
        -- Como o reservado chegou ao contrato: pelo numero do processo (licitacao) ou, sem ele, rateado pelo fornecedor.
        case
            when cb.licitacao_clean is not null and trim(cb.licitacao_clean) != ''
             and coalesce(nullif(dl.total_empenhado_exercicio, 0), nullif(dl.total_empenhado_rap, 0))
                 * (cb.empenhado_contrato / nullif(tl.sum_empenhado_contrato, 0)) is not null
            then 'processo'
            when coalesce(nullif(df.total_empenhado_exercicio, 0), nullif(df.total_empenhado_rap, 0))
                 * (cb.empenhado_contrato / nullif(tf.sum_empenhado_contrato, 0)) is not null
            then 'fornecedor'
            else 'sem_empenho'
        end as vinculo_reservado,
        round(
            coalesce(
                case
                    when cb.licitacao_clean is not null and trim(cb.licitacao_clean) != '' then
                        nullif(dl.total_liquidado * (cb.empenhado_contrato / nullif(tl.sum_empenhado_contrato, 0)), 0)
                        + coalesce(rsl.total_liquidado * (cb.empenhado_contrato / nullif(tf.sum_empenhado_contrato, 0)), 0)
                end,
                df.total_liquidado * (cb.empenhado_contrato / nullif(tf.sum_empenhado_contrato, 0)),
                0
            ),
            2
        ) as liquidado_calc,
        round(
            coalesce(
                case
                    when cb.licitacao_clean is not null and trim(cb.licitacao_clean) != '' then
                        nullif(dl.total_pago * (cb.empenhado_contrato / nullif(tl.sum_empenhado_contrato, 0)), 0)
                        + coalesce(rsl.total_pago * (cb.empenhado_contrato / nullif(tf.sum_empenhado_contrato, 0)), 0)
                end,
                df.total_pago * (cb.empenhado_contrato / nullif(tf.sum_empenhado_contrato, 0)),
                0
            ),
            2
        ) as pago_calc,
        -- Parte do pago (caixa) que veio de restos a pagar sem numero do processo, rateada pelo fornecedor: so existe
        -- quando o contrato casa pela licitacao; sem licitacao, tudo ja vem pelo fornecedor.
        round(
            case
                when cb.licitacao_clean is not null and trim(cb.licitacao_clean) != ''
                 and nullif(dl.total_pago * (cb.empenhado_contrato / nullif(tl.sum_empenhado_contrato, 0)), 0) is not null
                then coalesce(rsl.total_pago * (cb.empenhado_contrato / nullif(tf.sum_empenhado_contrato, 0)), 0)
                else 0
            end,
            2
        ) as pago_restos_sem_processo_calc,
        round(
            coalesce(
                case
                    when cb.licitacao_clean is not null and trim(cb.licitacao_clean) != '' then
                        nullif(dl.total_liquidado_base_empenhado * (cb.empenhado_contrato / nullif(tl.sum_empenhado_contrato, 0)), 0)
                end,
                df.total_liquidado_base_empenhado * (cb.empenhado_contrato / nullif(tf.sum_empenhado_contrato, 0)),
                0
            ),
            2
        ) as liquidado_base_calc,
        round(
            coalesce(
                case
                    when cb.licitacao_clean is not null and trim(cb.licitacao_clean) != '' then
                        nullif(dl.total_pago_base_empenhado * (cb.empenhado_contrato / nullif(tl.sum_empenhado_contrato, 0)), 0)
                end,
                df.total_pago_base_empenhado * (cb.empenhado_contrato / nullif(tf.sum_empenhado_contrato, 0)),
                0
            ),
            2
        ) as pago_base_calc
    from contratos_base cb
    left join totais_licitacao tl
        on cb.portal_slug = tl.portal_slug
       and cb.empresa_id = tl.empresa_id
       and cb.ano = tl.ano
       and cb.licitacao_clean = tl.licitacao_clean
       and cb.cnpj_clean = tl.cnpj_clean
    left join despesas_licitacao dl
        on cb.portal_slug = dl.portal_slug
       and cb.empresa_id = dl.empresa_id
       and cb.ano = dl.ano
       and cb.licitacao_clean = dl.licitacao_clean
       and cb.cnpj_clean = dl.cnpj_clean
    left join totais_fornecedor tf
        on cb.portal_slug = tf.portal_slug
       and cb.empresa_id = tf.empresa_id
       and cb.ano = tf.ano
       and cb.cnpj_clean = tf.cnpj_clean
    left join despesas_fornecedor df
        on cb.portal_slug = df.portal_slug
       and cb.empresa_id = df.empresa_id
       and cb.ano = df.ano
       and cb.cnpj_clean = df.cnpj_clean
    left join restos_sem_licitacao_fornecedor rsl
        on cb.portal_slug = rsl.portal_slug
       and cb.empresa_id = rsl.empresa_id
       and cb.ano = rsl.ano
       and cb.cnpj_clean = rsl.cnpj_clean
)

select
    {{ dbt_utils.generate_surrogate_key(['portal_slug', 'empresa_id', 'ano', 'contrato_id']) }} as contrato_servico_id,
    portal_slug,
    empresa_id,
    ano,
    contrato_numero,
    fornecedor_nome,
    fornecedor_cnpj,
    objeto_descricao,
    data_inicio,
    vencimento_atual,
    valor_aditado::numeric(15, 2) as valor_aditado,
    -- O reservado sobe ate o entregue da mesma base (estorno ou rateio podem deixar o liquidado acima); nunca pelo caixa com restos.
    greatest(0, greatest(coalesce(empenhado_calc, empenhado_contrato), coalesce(liquidado_base_calc, 0)))::numeric(15, 2) as total_empenhado,
    greatest(0, coalesce(liquidado_calc, 0))::numeric(15, 2) as total_liquidado,
    greatest(0, least(coalesce(pago_calc, 0), coalesce(liquidado_calc, 0)))::numeric(15, 2) as total_pago,
    greatest(0, coalesce(liquidado_base_calc, 0))::numeric(15, 2) as total_liquidado_base_empenhado,
    greatest(0, least(coalesce(pago_base_calc, 0), coalesce(liquidado_base_calc, 0)))::numeric(15, 2) as total_pago_base_empenhado,
    origem_reservado,
    vinculo_reservado,
    greatest(0, coalesce(pago_restos_sem_processo_calc, 0))::numeric(15, 2) as total_pago_restos_sem_processo,
    case
        when greatest(0, coalesce(liquidado_base_calc, 0)) = 0
         and greatest(0, least(coalesce(pago_base_calc, 0), coalesce(liquidado_base_calc, 0))) = 0
         and vencimento_atual < current_date
         and ano < extract(year from current_date)
        then 'inexecutado'
        when greatest(0, least(coalesce(pago_base_calc, 0), coalesce(liquidado_base_calc, 0))) >= (greatest(0, greatest(coalesce(empenhado_calc, empenhado_contrato), coalesce(liquidado_base_calc, 0))) * 0.999)
          and greatest(0, greatest(coalesce(empenhado_calc, empenhado_contrato), coalesce(liquidado_base_calc, 0))) > 0
        then 'concluido'
        else 'em_execucao'
    end as status_execucao
from calculado
order by ano desc, total_pago asc, (greatest(empenhado_contrato, coalesce(liquidado_calc, 0)) - least(coalesce(pago_calc, 0), coalesce(liquidado_calc, 0))) desc


