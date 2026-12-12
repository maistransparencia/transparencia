---
title: 'Pessoal (Folha de Pagamento): a pergunta do limite de gasto primeiro'
type: 'feature'
created: '2026-12-11'
status: 'in-review'
baseline_commit: 'bf1a5ce1f8dcedcf44be33bdf6be6048f9356a00'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/DESIGN.md'
  - '{project-root}/EXPERIENCE.md'
  - '{project-root}/docs/glossario-cidadao.md'
  - '{project-root}/_bmad-output/implementation-artifacts/spec-29-3-licitacoes-lista-de-linhas-na-resposta-tabela-em-para-fiscalizar.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `/pessoal` abre com "Folha de Pagamento" (Title Case), um bloco de gasto com pessoal ao lado de um painel de total pago, e deixa a lista nominal de vínculos reclassificados e o histograma de proventos no meio da leitura. O cidadão não vê logo "a Prefeitura respeita o limite de gasto com pessoal?".

**Approach:** Aplicar a anatomia da Epic 29: `PageHeader` com `h1` curto, Resposta igual ao card da home, Explicação em 3 blocos com título em pergunta e Fonte no formato único, e "Para fiscalizar" recolhido no fim. A cidade sem provedor municipal segue a mesma anatomia, só com a Resposta.

## Boundaries & Constraints

**Always:**
- Manchete de pessoal com 2 casas (`fmtPercent(valor, 2)`), na home e em `/pessoal`: exceção do limite legal, decisão do Julio em 2026-12-11; mantém a paridade e a régua do limite (ex.: 53,87% × 54%).
- Resposta = card da home: mesmo RGF (`getRgfPessoalPorAno`, mesmo ano e portal), mesmo texto de manchete, de "período a conferir" e de "período oculto". O texto da manchete sai de um helper único usado pela home (`lib/situacao-cidade.ts`) e pela página; teste de paridade compara os dois.
- Título da Resposta: `pickTense` ("A Prefeitura respeita o limite de gasto com pessoal?" / "A Prefeitura respeitou o limite de gasto com pessoal em {ano}?"). Sem RGF: o número é estimativa, rotulada, sem veredito e sem marcadores (regra 27). Com `?entidades=`: pergunta do órgão ("Quanto a folha deste órgão pesa na receita do município?"), sem barra de limites (comportamento atual).
- Explicação, nesta ordem, cada bloco no formato dos sete passos e com `CardRodape`/`sourceLineProps`: (1) "Quanto a Prefeitura pagou em folha em {ano}?" (total pago, variação, nota de que a conta difere da do limite, com `LeiLink` do art. 18); (2) "Quantos servidores a Prefeitura tem e de que tipo?" (indicadores de servidores e chefias + `PessoalRegimeSection` sem o alerta e o modal de vínculos); (3) "A Prefeitura já pagou o 13º salário de {ano}?" (`DecimoTerceiroCard`, sem mudança de conteúdo).
- "Para fiscalizar" (`ParaFiscalizarSection`, só renderiza com conteúdo), itens recolhidos com título em pergunta e resumo com número: "Quanto ganham os servidores, por faixa?" (histograma de proventos); "Quais servidores têm o vínculo reclassificado?" (alerta + `DenseTable` nominal hoje em modal, com `defaultOpen` por `#`). Nenhuma informação sai da página.
- Fonte: RGF → Siconfi (já migrada na 29.2); folha e regime → `sourceLineProps(buildSourceSeal(...))`; `AvisoFonte` no topo só com fonte atrasada.
- `h1` "Folha de pagamento" (com provedor) e "Gasto com pessoal" (sem provedor, que não tem folha); a pergunta fica no `h2` da Resposta.
- Sem literal de município, UF ou ano (regra 23); leis com `LeiLink` (regra 20); textos pelo `editor-cidadao`; termos novos em `docs/glossario-cidadao.md`.

**Never:** mudar rota, menu ou queries de `@transparencia/db`; recalcular o percentual do RGF; remover o tratamento de "período a conferir"/"oculto"; editar `apps/web/public/llms*.txt` à mão; rodar `db/test/build`, `elt/extract` ou qualquer coisa que apague o banco local 5544.

## I/O & Edge-Case Matrix

| Cenário | Estado | Esperado |
|---|---|---|
| Normal | RGF do ano, sem aviso | Resposta com pergunta, percentual, barra, fonte; 3 blocos; zona recolhida |
| Ano em andamento | RGF parcial | `pickTense` presente; nota de período em andamento |
| Sem RGF | só folha do portal | percentual rotulado "estimativa", sem barra de limites nem veredito |
| Dado a conferir / oculto | flags do RGF | textos atuais; sem veredito; paridade com a home |
| Órgão filtrado | `?entidades=` | pergunta do órgão; sem barra; Fonte da folha |
| Sem vínculos reclassificados | `totalDivergencias = 0` | item da zona não aparece |
| Sem provedor municipal | RGF sem folha | `PageHeader` + Resposta + Fonte; sem blocos de folha; sem RGF: `SecaoIndisponivel` |

</frozen-after-approval>

## Code Map

- `apps/web/app/[portalSlug]/pessoal/page.tsx` -- monta tudo hoje: eyebrow/`h1` à mão (l. 99-130), bloco LRF + painel de total (l. 133-290), `IndicatorPanel`, regime, histograma e 13º. Reescrever na anatomia.
- `apps/web/app/[portalSlug]/pessoal/pessoal-sem-provedor.tsx` -- mesma anatomia só com a Resposta (hoje `h1` em pergunta, l. 105).
- `apps/web/app/[portalSlug]/pessoal/view-model.ts` -- `folhaKpi`, `notaFonteLrf`, `barraLimitesLrf`; adicionar `seloFonte` (via `buildSourceSeal`, como `licitacoes/view-model.ts:89`); `loader.ts` precisa de `loadSourceFreshnessOrEmpty`.
- `apps/web/lib/situacao-cidade.ts:305,585-600` -- `PERGUNTA_LRF` e manchete da home: extrair o helper de manchete compartilhado.
- `apps/web/components/pessoal-regime-section.tsx:468-560` -- alerta "Vínculos reclassificados" e modal com `DenseTable`: sair do corpo e virar item de "Para fiscalizar"; `h2` "Quadro e Folha por Regime Jurídico" vira pergunta.
- `apps/web/components/proventos-distribution-chart.tsx` -- `h2` em Title Case; vai para "Para fiscalizar".
- `apps/web/components/decimo-terceiro-card.tsx:148` -- já em pergunta; só ganha `CardRodape`.
- Modelo: `licitacoes/page.tsx:148-160,372-463` (`PageHeader`, `AvisoFonte`, `ParaFiscalizarSection`, `SectionWithHeader`); `lib/escopo-bloco.ts` (`pickTense`); `components/aviso-fonte.tsx`.
- `apps/web/llms/llms.template.txt:38` e `llms-full.template.txt` -- descrevem a página; `pnpm --filter web llms:generate`.
- Specs a atualizar: `pessoal/page.spec.tsx`, `pessoal-sem-provedor.spec.tsx`, `pessoal-regime-section.spec.tsx`, `lib/situacao-cidade.spec.ts`.

## Tasks & Acceptance

**Execution:**
- [x] `apps/web/lib/situacao-cidade.ts` (+ spec) -- helper único de manchete do RGF, usado pela home e pela página -- paridade (regra 2)
- [x] `pessoal/loader.ts`, `pessoal/view-model.ts` -- frescor da fonte e `seloFonte`; títulos em pergunta com `pickTense`
- [x] `pessoal/page.tsx` -- `PageHeader`, Resposta, 3 blocos com Fonte, `ParaFiscalizarSection`
- [x] `pessoal/pessoal-sem-provedor.tsx` -- mesma anatomia, `h1` "Gasto com pessoal"
- [x] `pessoal-regime-section.tsx`, `proventos-distribution-chart.tsx` -- títulos em pergunta; vínculos reclassificados como item recolhido com deep link
- [x] `docs/glossario-cidadao.md`, `apps/web/llms/*.template.txt`, `DESIGN.md`/`EXPERIENCE.md` se mudar papel -- termos novos e `llms:generate`
- [x] Specs (page, sem-provedor, regime, paridade home x página) -- cobrir a matriz
- [x] `_bmad-output/implementation-artifacts/deferred-work.md` -- registrar o que ficar fora (ex.: imagem OG de `/pessoal`)

**Acceptance Criteria:**
- Given `/pessoal` com RGF, when a página carrega, then o primeiro `h2` é a pergunta do limite, o percentual é idêntico ao do card da home e nada de tabela longa aparece fora de "Para fiscalizar".
- Given servidores com vínculo reclassificado, when o cidadão abre `#...` do item, then a tabela nominal abre com busca e CSV como hoje.
- Given cidade sem provedor municipal, when abre `/pessoal`, then segue `PageHeader` + Resposta + Fonte, sem bloco de folha.

## Verification

**Commands:**
- `pnpm test` e `pnpm typecheck` -- expected: verdes
- `pnpm --filter web llms:generate` -- expected: sem diferença além do esperado

**Manual checks:**
- Prints antes/depois de `/pessoal` em Porciúncula e numa cidade sem provedor (390px e desktop), com `?ano=` fechado e `?entidades=`.
