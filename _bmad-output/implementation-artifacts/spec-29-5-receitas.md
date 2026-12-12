---
title: 'Receitas: quanto dinheiro entrou e de onde, primeiro'
type: 'feature'
created: '2026-12-11'
status: 'in-review'
baseline_commit: 'a29f5f61b088a0f90757f40742fe11f6845d0da3'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/DESIGN.md'
  - '{project-root}/EXPERIENCE.md'
  - '{project-root}/docs/glossario-cidadao.md'
  - '{project-root}/_bmad-output/implementation-artifacts/spec-29-4-pessoal-folha-de-pagamento.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `/receitas` abre com "Fontes de Receita" (Title Case), eyebrow e `h1` feitos à mão, e o destaque "Total arrecadado" sem pergunta. O cidadão não vê logo "quanto dinheiro entrou e de onde?". A home mostra o mesmo número com 0 casas, a página com o padrão de `fmtPercent`: não há paridade garantida.

**Approach:** Aplicar a anatomia da Epic 29: `PageHeader` com `h1` "Receitas", Resposta igual ao card "Quanto dinheiro entrou?" da home (helper único + teste de paridade), Explicação em blocos com título em pergunta e Fonte no formato único, e "Para fiscalizar" recolhido no fim.

## Boundaries & Constraints

**Always:**
- Resposta = card da home: mesma query (`getFontesReceitaMetrics`), mesmo ano e portal; texto do período, total, percentual do previsto e frase de contexto saem de um helper único (em `lib/situacao-cidade.ts`) usado por `DinheiroPublicoSection` e pela página; teste de paridade compara os dois. Percentual com 1 casa (`fmtPercent(valor, 1)`) nos dois lugares e no resumo mobile (`lib/resumo-cidade.ts`): não é limite legal. Hoje a home arredonda para inteiro (`view-model.tsx:330`); passa a manter 1 casa.
- Título da Resposta com `pickTense`: "Quanto dinheiro entrou?" (ano em andamento) / "Quanto dinheiro entrou em {ano}?" (fechado). Sem previsão: só o total e "Previsão do ano não informada" (comportamento atual). Mantém a comparação com o ano anterior (ano em andamento: "ainda não dá para comparar").
- `PageHeader`: `h1` "Receitas", frase-guia atual encurtada, eyebrow do exercício (página administrativa, com "parcial" no ano em andamento), `AvisoFonte` como filho (só fonte atrasada; manter o teste do aviso).
- Explicação, nesta ordem, cada bloco nos sete passos e com `CardRodape`/`sourceLineProps(seloFonte)` no fim: (1) "De onde veio o dinheiro?" (`PrevistoVsArrecadadoOrigem` só com as 3 origens com previsão; "quanto falta do previsto" fica na frase de contexto; nota da receita própria, texto do `editor-cidadao`: "Receita própria é estimativa do portal: o total arrecadado menos os repasses da União e do Estado. Não é um número informado pela Prefeitura." Conta do mart `fct_fontes_receita_metricas`; "repasses" no lugar de "transferências" na tela); (2) "Quais são as 3 maiores fontes de dinheiro?" (`CarrosChefeArrecadacao`); (3) "Quanto veio de emendas parlamentares?" (`EmendasCard`, conteúdo igual; "Pix" explicado ao lado); (4) o `RadarAnomaliaCard` de dependência de transferências, só se existir, sem mudar o texto não acusatório.
- "Para fiscalizar" (`ParaFiscalizarSection`, só com conteúdo), item recolhido com título em pergunta e resumo com número: "Que dinheiro passou pelo caixa sem ser da Prefeitura?" (hoje a linha "Entradas fora do orçamento" com a origem, que sai do bloco 1). Nenhuma informação sai da página.
- Cidade sem provedor municipal segue `secaoIndisponivelSemProvedor` (`h1` "Receitas", página neutra, aviso de e-mail): não muda; é componente compartilhado com Despesas.
- Dedupe de receitas por fonte STN e carga manual de CSV intocados. Sem literal de município, UF ou ano (regra 23); leis com `LeiLink` (regra 20); textos pelo `editor-cidadao`; termos novos em `docs/glossario-cidadao.md`.

**Never:** mudar rota, menu, queries ou dbt; tocar `apps/web/public/llms*.txt` à mão; rodar `db/test/build`, `elt/extract` ou qualquer coisa que apague o banco local 5544.

## I/O & Edge-Case Matrix

| Cenário | Estado | Esperado |
|---|---|---|
| Ano fechado | previsão e arrecadado | pergunta no passado, total, "X,Y% da receita prevista", barra, variação vs. ano anterior |
| Ano em andamento | parcial | pergunta no presente, "até {período}", nota de que não compara com o ano inteiro |
| Sem previsão | `totalPrevisto = 0` | só o total e "Previsão do ano não informada"; sem barra |
| Arrecadou acima do previsto | total > previsto | barra cheia, texto "acima dos"; percentual com 1 casa (ex.: 103,4%) |
| Sem entradas fora do orçamento | extra = 0 | item de "Para fiscalizar" não aparece |
| Sem alerta de dependência | sem anomalia | bloco 4 não aparece |
| Sem fonte de receita | loader retorna `undefined` | página não quebra; Resposta zerada como hoje |
| Sem provedor municipal | portal sem entidades | página neutra "Receitas" inalterada |

</frozen-after-approval>

## Code Map

- `apps/web/app/[portalSlug]/receitas/page.tsx` -- monta tudo à mão (eyebrow/`h1` l. 62-82, destaque l. 85-143, `SectionHeader` em Title Case "Previsto e arrecadado…"). Reescrever na anatomia.
- `apps/web/app/[portalSlug]/receitas/view-model.ts` -- `origensData` (inclui "Entradas fora do orçamento" com `semPrevisao`), `comparacaoArrecadacao`, `seloFonte`; separar as origens com previsão do item extra; expor o resultado do helper único.
- `apps/web/components/dinheiro-publico-section.tsx` + `app/[portalSlug]/view-model.tsx:328-331,570,620-624,667` -- card da home; hoje `Math.round` e `fmtPercent(…, 0)`. Passa a usar o helper (1 casa).
- `apps/web/lib/resumo-cidade.ts:56,286` -- "X% da previsão do ano" com 0 casas; alinhar a 1 casa pelo helper.
- `apps/web/lib/situacao-cidade.ts:553-603` -- modelo do helper (`mancheteLrfPessoal`); `lib/escopo-bloco.ts` (`pickTense`).
- `apps/web/components/previsto-vs-arrecadado.tsx:60-100,104-133` -- barra por origem e bloco `origem` do item extra: o item extra vira conteúdo de "Para fiscalizar" (reaproveitar a renderização, sem perder a lista de origens).
- `components/carros-chefe-arrecadacao.tsx:45`, `components/emendas-card.tsx`, `components/radar-anomalia-card.tsx` -- títulos hoje afirmativos; passam a pergunta, conteúdo igual.
- Modelo: `pessoal/page.tsx` e `licitacoes/page.tsx` (`PageHeader`, `AvisoFonte`, `ParaFiscalizarSection`, `SectionWithHeader`); `components/aviso-fonte.tsx`.
- `receitas/opengraph-image.tsx` -- fora do escopo (ver deferred-work).
- `apps/web/llms/llms.template.txt:35` e `llms-full.template.txt` -- descrevem a página e o card "Quanto dinheiro entrou?" (hoje "0 casas" implícito); `pnpm --filter web llms:generate`.
- Specs: `receitas/page.spec.tsx`, `view-model.spec.ts`, `previsto-vs-arrecadado` spec, `lib/situacao-cidade.spec.ts`, spec do card da home, `resumo-cidade` spec.

## Tasks & Acceptance

**Execution:**
- [x] `apps/web/lib/situacao-cidade.ts` (+ spec) -- helper único de arrecadação (período, total, percentual 1 casa, frase) -- paridade home x página
- [x] `app/[portalSlug]/view-model.tsx`, `dinheiro-publico-section.tsx`, `lib/resumo-cidade.ts` -- usar o helper; 1 casa -- card e resumo iguais à página
- [x] `receitas/view-model.ts` -- origens com previsão x entradas fora do orçamento; títulos com `pickTense`
- [x] `receitas/page.tsx` -- `PageHeader`, Resposta, 4 blocos com Fonte, `ParaFiscalizarSection`
- [x] `previsto-vs-arrecadado.tsx`, `carros-chefe-arrecadacao.tsx`, `emendas-card.tsx`, `radar-anomalia-card.tsx` -- títulos em pergunta; nota de estimativa da receita própria
- [x] `docs/glossario-cidadao.md`, `apps/web/llms/*.template.txt` + `llms:generate`, `DESIGN.md`/`EXPERIENCE.md` só se mudar papel
- [x] Specs -- cobrir a matriz e o teste do aviso de fonte
- [x] `_bmad-output/implementation-artifacts/deferred-work.md` -- registrar o que ficar fora (imagem OG de `/receitas`; prints manuais)

**Acceptance Criteria:**
- Given `/receitas` com fonte, when carrega, then o primeiro `h2` é a pergunta da Resposta e total e percentual são idênticos aos do card da home (mesmo ano e portal).
- Given entradas fora do orçamento, when o cidadão abre "Para fiscalizar", then o item recolhido mostra o valor e a origem como hoje.
- Given a receita própria exibida, then a tela diz que é estimativa e como foi calculada.
- Given cidade sem provedor municipal, when abre `/receitas`, then a página neutra segue igual.

## Verification

**Commands:**
- `pnpm test` e `pnpm typecheck` -- expected: verdes
- `pnpm --filter web llms:generate` -- expected: sem diferença além do esperado

**Manual checks:**
- Prints antes/depois de `/receitas` em Porciúncula e numa cidade sem provedor (390px e desktop), ano fechado e em andamento.
