-- O status precisa seguir o limiar: confere nunca passa dele, diverge com diferença calculada nunca fica abaixo.
select reconciliacao_id
from {{ ref('fct_caixa_reconciliacao_rgf') }}
where (status_reconciliacao = 'confere' and diferenca_percentual > {{ var('limiar_reconciliacao_caixa') }})
    or (status_reconciliacao = 'diverge' and diferenca_percentual <= {{ var('limiar_reconciliacao_caixa') }})
    or (status_reconciliacao = 'sem_referencia' and caixa_bruta_rgf is not null)
