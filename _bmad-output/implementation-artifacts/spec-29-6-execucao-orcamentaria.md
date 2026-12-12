---
title: 'Execução orçamentária: quanto do orçamento a Prefeitura já pagou, primeiro'
type: 'feature'
created: '2026-12-12'
status: 'in-review'
baseline_commit: '3242cdad5c417f942989ee0c37166709d6887893'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/DESIGN.md'
  - '{project-root}/EXPERIENCE.md'
  - '{project-root}/docs/glossario-cidadao.md'
  - '{project-root}/_bmad-output/implementation-artifacts/spec-29-5-receitas.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `/orcamento` abre com `h1` "Execução Orçamentária", eyebrow e destaque feitos à mão ("Orçamento já pago"), sem pergunta, e mistura a tabela de órgãos no corpo. A home mostra o mesmo número com 0 casas (`Math.round` em `view-model.tsx:336`, `fmtPercent(…, 0)`); a página também, mas a conta está duplicada (loader da home e `view-model.ts` da página): não há paridade garantida.

**Approach:** Anatomia da Epic 29: `PageHeader`, Resposta igual ao card "Quanto do orçamento a Prefeitura já pagou?" da home (helper único + teste de paridade, como 29.4/29.5), Explicação em blocos com título em pergunta e Fonte no formato único, e "Para fiscalizar" recolhido no fim com a tabela de órgãos.

## Boundaries & Constraints

**Always:**
- Resposta = card da home: mesma query (`getExecucaoOrcamentariaMetrics`), mesmo ano e portal; pergunta, valor pago, percentual, frase de contexto e comparação com o ano anterior saem de um helper único em `lib/situacao-cidade.ts` (padrão `respostaArrecadacao`), usado por `OrcamentoPagoSection` e pela página; teste de paridade compara os dois. Percentual com 1 casa (`fmtPercent(valor, 1)`) na home, na página e no resumo mobile (`lib/resumo-cidade.ts:296`); não é limite legal. A comparação do ano anterior também passa a 1 casa.
- Título da Resposta com `pickTense`: "Quanto do orçamento a Prefeitura já pagou?" (em andamento) / "…pagou em {ano}?" (fechado). Valor pago em destaque, barra do percentual, frase "X,Y% dos R$ Z que a Prefeitura foi autorizada a gastar"; sem orçamento autorizado: "—" e a frase atual. Restos a pagar do ano (`restosPagosNoAno`) seguem à parte, fora do percentual, dito na tela.
- `PageHeader`: `h1` "Execução do orçamento", frase-guia curta, eyebrow `formatExercisePeriod` (administrativa, "parcial" no ano em andamento), `AvisoFonte` como filho (`buildSourceSeal` com a fonte do portal municipal; o loader passa a carregar o frescor como em `receitas/loader.ts`).
- Explicação, nesta ordem, cada bloco nos sete passos com `CardRodape`/`sourceLineProps` no fim: (1) "Até onde o orçamento já avançou?" (funil; "orçamento autorizado" = dotação, empenhado/liquidado/pago sempre qualificados, texto do `editor-cidadao`); (2) "Em que áreas a Prefeitura mais pagou?" (`GastoPorFuncaoBars`, só se houver dado); (3) "Quanto dinheiro a Prefeitura tem em caixa e nos bancos?" (`SaldoCaixaEntidadesSection`, âncora `#disponibilidade-caixa` mantida; título em pergunta por prop, sem mudar o uso na Previdência); (4) "A Prefeitura deve mais do que tem?" (`SecaoDivida`, âncora `#divida`; a régua legal da dívida e a formatação dela ficam como estão).
- "Para fiscalizar" (`ParaFiscalizarSection`): item recolhido "Quanto cada secretaria e fundo recebeu e pagou?" com `ExecucaoOrgaosTable` e resumo com número (qtde de órgãos). Âncora `#execucao-por-orgao`. Nenhuma informação sai da página.
- Cidade sem provedor (`orcamento-sem-provedor.tsx`): mesma anatomia com `PageHeader` (`h1` "Caixa e dívida"), Resposta = caixa, dívida, nota "a execução do orçamento vem do portal da cidade e ainda não está aqui"; confirmar `CardRodape` no formato único da 29.2.
- Regra 23 (sem tenant/UF/ano fixo; ano fechado via `pickTense`), regra 20 (`LeiLink`), regra 27 (valor derivado diz que é estimativa), textos pelo `editor-cidadao`, termos novos em `docs/glossario-cidadao.md`.

**Never:** mudar rota, menu, queries ou dbt; editar `public/llms*.txt` à mão (só `pnpm --filter web llms:generate`); mexer na imagem OG; rodar `db/test/build`, `elt/extract` ou algo que apague o banco local 5544.

## I/O & Edge-Case Matrix

| Cenário | Estado | Esperado |
|---|---|---|
| Ano fechado | dotação > 0 | pergunta no passado, valor pago, "X,Y% dos R$ Z", barra, comparação com o ano anterior |
| Ano em andamento | parcial | pergunta no presente, "até {período}", aviso de que os pagamentos se acumulam até dezembro |
| Sem orçamento autorizado | `totalDotacao = 0` | "—" e "Ainda não há orçamento autorizado registrado para {ano}" |
| Pago acima do autorizado | pago > dotação | barra cheia; percentual com 1 casa (ex.: 101,3%) |
| Sem ano anterior | `percentualPago` nulo | sem a frase de comparação |
| Sem função / sem caixa / sem RGF | dado ausente | bloco 2, 3 ou 4 não aparece |
| Filtro `?entidades=` | entidade filtrada | dívida some (como hoje); caixa mantém o aviso de consolidado |
| Sem provedor municipal | portal sem entidades | `PageHeader` + caixa e dívida na anatomia |

</frozen-after-approval>

## Code Map

- `apps/web/app/[portalSlug]/orcamento/page.tsx` -- tudo à mão (eyebrow/`h1` l. 66-80, destaque l. 82-101, restos e ano anterior l. 103-125, `SectionHeader` por bloco). Reescrever na anatomia.
- `.../orcamento/view-model.ts` -- `percentualPago` calculado aqui (deferred-work: regra 2); passa a vir do helper; `funnelStages` com nomes de etapa; `seloFonte`.
- `.../orcamento/loader.ts` -- adicionar `loadSourceFreshnessOrEmpty` (modelo: `receitas/loader.ts:18,135`); `summarizeExecucao` fornece os totais.
- `apps/web/lib/situacao-cidade.ts:565-603` -- modelo `respostaArrecadacao`; criar `respostaExecucaoOrcamento` ao lado; `lib/escopo-bloco.ts` (`pickTense`).
- `apps/web/components/orcamento-pago-section.tsx` + `app/[portalSlug]/view-model.tsx:334-347,576-578` -- card da home; hoje `Math.round` e `fmtPercent(…, 0)`; passa a usar o helper (1 casa).
- `apps/web/lib/resumo-cidade.ts:60,296` -- "X% do valor autorizado" com 0 casas; alinhar.
- `apps/web/components/saldo-caixa-entidades-section.tsx:119-121` -- `tituloSecao` fixo ("Dinheiro em caixa e nos bancos"); aceitar título por prop; Previdência usa o mesmo componente (não alterar o texto de lá).
- `components/secao-divida.tsx`, `lib/divida-lrf.ts:8-17` -- já em pergunta; só ganha `CardRodape`/âncora se faltar.
- `components/execucao-orgaos-table.tsx`, `funil-execucao-horizontal.tsx` (`colorClass` morto: DW-5), `gasto-por-funcao-bars.tsx`.
- `.../orcamento/orcamento-sem-provedor.tsx` -- `h1` e eyebrow à mão (l. 85-89), `CardRodape` l. 108; migrar para `PageHeader`.
- Modelo: `receitas/page.tsx` (`PageHeader`, `SectionWithHeader`, `ParaFiscalizarSection`, `rodape`), `pessoal/pessoal-sem-provedor.tsx`.
- `orcamento/opengraph-image.tsx` -- fora do escopo (deferred-work).
- `apps/web/llms/llms.template.txt` e `llms-full.template.txt` -- descrevem `/orcamento` e o card; `llms:generate`.
- Specs: `orcamento/page.spec.tsx` (408 l.), `view-model.spec.ts`, `orcamento-sem-provedor.spec.tsx`, `components/orcamento-pago-section.spec.tsx`, `lib/situacao-cidade.spec.ts`, `lib/resumo-cidade.spec.ts:196`.

## Tasks & Acceptance

**Execution:**
- [x] `apps/web/lib/situacao-cidade.ts` (+ spec) -- `respostaExecucaoOrcamento` (pergunta, valor, percentual 1 casa, contexto, ano anterior) -- paridade home x página
- [x] `app/[portalSlug]/view-model.tsx`, `orcamento-pago-section.tsx`, `lib/resumo-cidade.ts` -- usar o helper; 1 casa
- [x] `orcamento/loader.ts`, `orcamento/view-model.ts` -- frescor e `seloFonte`; resposta do helper
- [x] `orcamento/page.tsx` -- `PageHeader`, Resposta, 4 blocos com Fonte, `ParaFiscalizarSection`
- [x] `saldo-caixa-entidades-section.tsx` -- título por prop; `funil-execucao-horizontal` e etapas -- textos do `editor-cidadao`
- [x] `orcamento/orcamento-sem-provedor.tsx` -- mesma anatomia
- [x] `docs/glossario-cidadao.md`, `apps/web/llms/*.template.txt` + `llms:generate`, `DESIGN.md`/`EXPERIENCE.md` só se mudar papel
- [x] Specs -- cobrir a matriz e a paridade
- [x] `_bmad-output/implementation-artifacts/deferred-work.md` -- registrar o que ficar fora (imagem OG; prints manuais; frase do ano anterior com ano incompleto)

**Acceptance Criteria:**
- Given `/orcamento` com execução, when carrega, then o primeiro `h2` é a pergunta da Resposta e valor e percentual são idênticos aos do card da home (mesmo ano e portal).
- Given a tabela de órgãos, when o cidadão abre "Para fiscalizar", then ela está recolhida, com o número de órgãos no resumo, e `#execucao-por-orgao` a abre.
- Given `#disponibilidade-caixa` e `#divida`, when abertos por link da home, then as âncoras funcionam.
- Given cidade sem provedor, when abre `/orcamento`, then segue `PageHeader` + caixa e dívida + Fonte no formato único.

## Implementation Notes

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm test` e `pnpm typecheck` -- expected: verdes
- `pnpm --filter web llms:generate` -- expected: sem diferença além do esperado

**Manual checks:**
- Prints antes/depois de `/orcamento` em Porciúncula e numa cidade sem provedor (390px e desktop), ano fechado, em andamento e `?entidades=`.
