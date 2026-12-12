---
title: 'Receitas: emendas parlamentares com o número certo'
type: 'feature'
created: '2026-12-12'
status: 'in-review'
baseline_commit: '5f8e684273b72a3ca2ef81d0b686f2b71f22c7ea'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/spec-29-5-receitas.md'
  - '{project-root}/docs/glossario-cidadao.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** o bloco "Quanto veio de emendas parlamentares?" de `/receitas` chama de "arrecadado" o valor programado no cadastro da Prefeitura, classifica Pix por texto (`like '%especial%'` pega "atenção especializada"), junta bancada, comissão e estaduais em "individuais" e mistura bases com `greatest`. Em Porciúncula, todo o "Pix" de 2025 (R$ 1.769.411) é uma emenda federal de bancada, de saúde.

**Approach:** o bloco passa a mostrar o que chegou à cidade, separado em federal e estadual, sem chamar valor programado de recebido, e com a classificação vinda de um campo da fonte, não de texto livre.

## Decisões do Julio (2026-12-12)

- **Fonte (opção C):** número principal = *recebido*: federal pela CGU/União (`getEmendasFederais`, `recebidoFavorecido` do ente municipal), estadual pelo arquivo estadual (`modalidade = transferencia_especial`). Linha secundária "programado pela Prefeitura": cadastro (`fct_emendas`) corrigido, classificado por `esfera_origem` e `tipo_emenda`; só "transferência especial" usa texto, com fronteira de palavra. O programado cobre as cidades sem dado da União (Porciúncula, Natividade, Trajano), e a tela diz que não há dado recebido da União para a cidade.
- **Receita contábil:** descartada do bloco (mistura transferência real com rendimento de depósito, código 1321). Sai a parte `receitas_breakdown` das emendas e o `greatest`.
- **Estaduais sem pago:** aparecem como "previsto pelo Estado", com a régua de `fct_emendas_estaduais_receita`; nunca "recebido".
- **Colunas antigas:** renomear com nomes honestos (ex.: `emendas_pix_programado`, `emendas_individuais_programado`) e migrar todos os consumidores na mesma story; nada de coluna `..._arrecadado` para valor programado.

## Boundaries & Constraints

**Always:**
- Valor programado, empenhado e recebido são estágios diferentes e nunca se somam; cada número diz de que estágio é (regra 27). Derivado/estimado diz que é estimativa e como foi calculado.
- Federal e estadual separadas; "Emenda Pix" = transferência especial federal (EC 105/2019); a estadual equivalente se chama "transferência especial estadual" (glossário).
- dbt e banco só no local 5544 (regra 15); nomes explícitos (regra 9); códigos em snake_case (regra 10); `portal_slug` em joins e `group by`, sem tenant, UF ou ano fixo (regra 23); lógica só em `@transparencia/db`/dbt, a tela só renderiza (regra 2).
- Mudança em mart: skills `dbt-transparencia`, `contador-publico` e `jurista-fiscal`; `LeiLink` nas leis; contrato yml, docs do mart e `docs/glossario-cidadao.md` atualizados; textos pelo `editor-cidadao`.
- `greatest` entre bases diferentes deixa de existir.

**Never:** rodar `db/test/build`, `elt/extract` ou dbt fora do 5544; tocar dedupe de receitas por fonte STN ou a carga manual de CSV; mudar a tabela de emendas federais de "Para fiscalizar" além do que a decisão pedir.

## I/O & Edge-Case Matrix

| Cenário | Estado | Esperado |
|---|---|---|
| "Atenção especializada" | cadastro com MAC de saúde | nunca vira Pix |
| Só estaduais | sem federal no ano | bloco mostra só a linha estadual; federal ausente, sem "R$ 0" inventado |
| Sem recebido medido | só valor programado | rótulo "programado", nunca "recebido" |
| Sem emendas no ano | zero em tudo | bloco não aparece |
| Cidade sem dado da União | sem linhas em `raw_emendas_federais` (Porciúncula, Natividade, Trajano) | tela diz que não há dado recebido da União; só o programado aparece, rotulado |
| Estadual sem pago | `pago_estado` = 0 | "previsto pelo Estado" com a régua da receita; nunca "recebido" |
| Outro estado e outro ano | portal fora do RJ, série de 2017 a 2027 | funciona sem literal de UF ou ano |

</frozen-after-approval>

## Code Map

- `elt/transform/models/marts/metrics/fct_fontes_receita_metricas.sql:138-177,211-214` -- `emendas_fct` (regex `%especial%`/`%pix%`), `greatest` (l.175-176), `emendas_total_arrecadado`; `receitas_breakdown` l.76-92 (lado receita: `1.7.1.5`, `%EMENDA%`/`%PARLAMENTAR%`, sem excluir 1321).
- `elt/transform/models/marts/metrics/_fct_fontes_receita_metricas.yml:149-193` -- contrato e seed de teste das colunas de emendas.
- `analytics.fct_emendas` -- tem `esfera_origem` (FEDERAL/ESTADUAL) e `tipo_emenda` (INDIVIDUAL/BANCADA/COMISSÃO/RELATOR GERAL) estruturados; só "transferência especial" depende de texto. Colunas `valor_recebido_fundo`/`recebimento_fundo` (`nao_identificado` em Porciúncula).
- `packages/db/src/queries/emendas-federais.ts` -- `getEmendasFederais({portalSlug, ano})`: `tipo_emenda` (inclui `transferencia_especial`), `recebidoFavorecido` (ente municipal), totais; já usada na tabela de "Para fiscalizar".
- `packages/db/src/queries/emendas-estaduais.ts` e `emendas-estaduais-receita.ts` -- `modalidade`, `dinheiro_chega_prefeitura`, `getComparacaoReceitaEstadual`.
- `packages/db/src/queries/fontes-receita-metrics.ts:28-31,80-89,146-151` -- DTO e select das colunas atuais.
- `apps/web/app/[portalSlug]/receitas/{loader.ts:104-107,page.tsx:166-181,view-model.ts:34-36}` e `app/[portalSlug]/loader.ts:166-167` -- consumidores; `components/emendas-card.tsx` -- rótulos "(estimativa)" e "Ver como calculamos" (saem quando a classificação vier da fonte).
- `packages/db/tests/fixtures/seed.ts`, `receitas/view-model.spec.ts`, `page.spec.tsx` -- testes a ajustar.
- `docs/glossario-cidadao.md:89` -- termo "transferência especial estadual" já existe.

## Tasks & Acceptance

**Execution:**
- [x] `fct_fontes_receita_metricas.sql` + yml -- separar federal/estadual por `esfera_origem`/`tipo_emenda`; texto só para transferência especial, com fronteira de palavra; colunas `..._programado`; remover `greatest` e o lado receita das emendas; consultar `contador-publico` e `jurista-fiscal` (EC 105/2019, individual x bancada x comissão)
- [x] `fontes-receita-metrics.ts` e uma query em `@transparencia/db` que reúna recebido federal (CGU), previsto estadual (arquivo + `getComparacaoReceitaEstadual`) e programado, cada um com seu estágio e rótulo
- [x] Migrar consumidores das colunas renomeadas: `receitas/loader.ts`, `app/[portalSlug]/loader.ts`, `receitas/view-model.ts`, `packages/db/tests/fixtures/seed.ts`
- [x] `emendas-card.tsx`, `receitas/page.tsx`, `view-model.ts`, home `loader.ts` -- renderizar só o DTO; texto sem "estimativa por texto"
- [x] Docs do mart, glossário, `llms` templates se citarem o bloco (`pnpm --filter web llms:generate`)
- [x] Testes: Pix x "atenção especializada", só estadual, sem recebido, ano/UF diferentes; paridade home x `/receitas` se a home usar o número

**Acceptance Criteria:**
- Given o cadastro de Porciúncula, when o bloco carrega, then nenhuma emenda de "atenção especializada" aparece como Pix e federal e estadual aparecem separadas.
- Given cidade sem dado da União, when o bloco carrega, then aparece o aviso e o programado, sem "recebido" federal.
- Given valor só programado, when exibido, then o rótulo diz "programado"; "recebido" só vem de fonte que mede recebimento.
- Given a classificação vinda da fonte, then o texto da tela não diz "estimativa" por causa dela.

## Implementation Notes

- Colunas do mart: `emendas_federais_{transferencia_especial,individuais,bancada,comissao,demais}_programado`, `emendas_estaduais_{transferencia_especial,demais}_programado`, `emendas_total_programado`, `emendas_total_empenhado`. Sem `greatest` e sem o lado receita contábil.
- Regra do Pix federal: `esfera_origem = FEDERAL`, tipo `individual` e texto com fronteira de palavra (`transferencia especial|pix`). Base legal conferida no texto da EC 105/2019 (planalto.gov.br/ccivil_03/constituicao/emendas/emc/emc105.htm): o art. 166-A trata de "emendas individuais impositivas". Parecer de jurista/contador humano segue pendente (risco aceito, sem advogado/contador humano).
- Resultado Porciúncula 2025 (5544): Pix 1.769.411 → 0; o valor aparece em bancada; total programado igual ao anterior (11.278.540).
- Query nova `getEmendasReceitas` (`packages/db/src/queries/emendas-receitas.ts`): recebido federal (CGU), previsto/pago estadual (arquivo + régua da receita) e programado, sem somar estágios.
- Revisão de apoio (sem parecer humano): `jurista-fiscal` confirmou no Planalto que o art. 166-A trata de emendas individuais impositivas; `contador-publico` não achou soma de estágios; textos revistos pelo `editor-cidadao` (aviso de cidade sem dado da União, rótulos programado/recebido/previsto). A tela não cita a EC 105, então não há link legal a pôr.
- Painel: um só número grande (programado), "o que já chegou" em linhas.

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `make test` e `make check` -- expected: verdes (o Julio roda o que depender do 5545)
- `pnpm test` e `pnpm typecheck` -- expected: verdes
- dbt só no 5544: `make dbt/run` do modelo alterado -- expected: sem erro; conferir Porciúncula 2025 e 2026 antes/depois
