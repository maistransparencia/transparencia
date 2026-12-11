---
title: 'Home: Card de Licitações e Contratos'
type: 'feature'
created: '2026-12-11'
status: 'in-review'
baseline_commit: '661172e6649bb49deb2e18d0c30ec767a90f36d1'
route: 'dispatch'
context:
  - '{project-root}/DESIGN.md'
  - '{project-root}/EXPERIENCE.md'
  - '{project-root}/_bmad-output/implementation-artifacts/spec-29-3-licitacoes-lista-de-linhas-na-resposta-tabela-em-para-fiscalizar.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** /licitacoes é a página mais visitada depois da home, mas a home só tem um atalho para ela em "Mais detalhes". O cidadão não vê, na home, o que a Prefeitura está comprando.

**Approach:** Um `TemaCard` na home responde "O que a Prefeitura está comprando agora?" (`pickTense`: "O que a Prefeitura comprou em {ano}?" no ano fechado) com o número de licitações em aberto, as 3 maiores pelo valor estimado em lista de linhas e, abaixo, o `ShareMeter` de "sem licitação própria" (mesmo texto e nota de /licitacoes). Os números saem das mesmas queries e das mesmas funções de `@transparencia/db` que /licitacoes usa.

## Boundaries & Constraints

**Always:**
- Regra 2: o cálculo da taxa de "sem licitação própria" (hoje em `licitacoes/view-model.ts:54`) e a escolha das maiores licitações (hoje no componente de cliente, `licitacoes-em-andamento-section.tsx:297`) passam para funções puras em `@transparencia/db` (junto de `contarLicitacoesAtivas`), usadas pela home e por /licitacoes. Mesmo ano, mesmo portal, mesmas `empresaIds`.
- Linha: `objeto` como veio da fonte (clamp de 2 linhas), situação em `Badge`, valor à direita (`valorEstimado ?? valor`, "Não divulgado" sem valor). Sem "Ver detalhes" por linha: o rodapé leva a /licitacoes.
- Tom neutro: sem `VereditoBadge`, sem "Merece atenção" (dispensa e carona são lícitas; o valor não tem régua legal). No resumo da cidade (celular, `md:hidden`) entra uma linha no grupo "Para acompanhar" (tom `neutro`), com o mesmo valor do card.
- Rodapé no formato único de Fonte (`CardRodape` via `sourceLineProps`, fonte `portal_municipal` como em `licitacoes/view-model.ts`) com a ação "Ver licitações e contratos". O texto da fonte **não afirma PNCP** como fonte geral: a API do PNCP está desligada (`usar_api_pncp=false`) e o repositório do ComprasGov não traz Licitanet, BLL nem Portal de Compras Públicas.
- Sem licitações e sem compras no ano, ou cidade sem provedor municipal (`somenteFederalEstadual`): o card e a linha do resumo não existem e não reservam espaço. Cidade sem portal próprio entra só se a 29.13 estiver pronta, com a mesma lista.
- Textos revisados com `editor-cidadao`; sem literal de município, UF ou ano; nome do portal e período vêm dos dados.
- `llms` só pelos modelos `apps/web/llms/*.template.txt` (`pnpm --filter web llms:generate`); nunca editar `public/llms*.txt`.

**Never:** mudar o grão ou o filtro das queries de /licitacoes; mudar o desempate de `TEMAS_VEREDITO` dos temas existentes; veredito de cor no card; commit com número de story (regra 19).

## I/O & Edge-Case Matrix

| Cenário | Estado | Esperado |
|---|---|---|
| Normal | 12 em aberto, 40 compras | card com "12 licitações em aberto", 3 maiores, ShareMeter |
| Ano fechado | `?ano=` passado | pergunta no passado; "em aberto" vira "licitações do ano" se `isCurrentYear` for falso |
| Poucas | 2 licitações | 2 linhas; sem preencher |
| Sem licitação, com compras | 0 licitações, modalidades > 0 | card só com ShareMeter e rodapé |
| Vazio | 0 licitações e 0 compras | sem card, sem linha no resumo |
| Paridade | mesmo ano e portal | taxa, contagem e 3 maiores iguais aos de /licitacoes |

**Decisões (Julio, 2026-12-11):**
1. Posição: no fim de `SituacaoCidadeSection` (depois de Emendas), logo antes de "Dinheiro da Prefeitura". No desempate de `TEMAS_VEREDITO`, `licitacoes` fica por último.
2. O atalho "Licitações e Contratos" de "Mais detalhes" fica só em cidades sem card (sem dado no ano ou sem portal próprio); com card, sai.
3. Aprovadas as suposições: taxa e 3 maiores em `@transparencia/db` servindo home e /licitacoes; linha do resumo em "Para acompanhar" com tom neutro; fonte "portal da Prefeitura" sem PNCP; 29.13 fora.
4. `licitacoesCardData` é código morto (só o spec o lê): remover com o spec. 
5. Paridade do fallback da taxa: /licitacoes lê o alerta `concentracao_dispensa` sem `limite`; a home usa `limite: 6`. A home faz uma chamada própria sem `limite` para esse alerta (mesmo ano), para a taxa nunca divergir.

</frozen-after-approval>

## Code Map

- `apps/web/app/[portalSlug]/loader.ts:205-330` -- já chama `getLicitacoesEmAndamentoMetrics`, `getLicitacaoGapsMetrics`, `getContratosServicosVigentes` e `getDistribucaoModalidadesMetrics` (hoje só soma `totalContratacoes`); falta guardar as modalidades, a lista de licitações (hoje só `licitacoesEmAndamentoCount`), o alerta `concentracao_dispensa` (chamada própria sem `limite`, como em /licitacoes) e `loadSourceFreshnessOrEmpty` (`lib/frescor-fontes`).
- `apps/web/app/[portalSlug]/licitacoes/view-model.ts:54-68` -- origem da `taxaContratacaoDireta` (modalidades; fallback `alertaDispensa.valorObservado`); mover para `@transparencia/db` e chamar daqui.
- `apps/web/components/licitacoes-em-andamento-section.tsx:297` -- ordenação por `valorEstimado ?? valor`, depois `dataAbertura`; extrair a regra.
- `packages/db/src/queries/licitacoes-metrics.ts` -- `contarLicitacoesAtivas`; casa das novas funções; testes em `queries/__tests__/licitacoes-destaques.spec.ts`.
- `apps/web/app/[portalSlug]/view-model.tsx:453` (`licitacoesCardData`, só usado pelo próprio spec; avaliar remoção), `:530-580` (atalhos), `:672` (`buildResumoCidade`).
- `apps/web/components/tema-card.tsx` -- hoje `fontes: FonteOficial[]`; precisa aceitar a linha de fonte do portal (`source`, `dataUntil`, `verifiedOn`). `apps/web/components/situacao-cidade-section.tsx:258` (renderização) e `lib/situacao-cidade.ts:197` (ordem fixa).
- `packages/db/src/queries/veredito-cidade.ts:9` (`TEMAS_VEREDITO`) e `apps/web/lib/resumo-cidade.ts:200` (`montarLinha`) -- novo tema `licitacoes` sempre `neutro`.
- `packages/ui/src/components/share-meter.tsx`, `card-rodape.tsx`; `apps/web/app/[portalSlug]/licitacoes/page.tsx:223` (texto e nota do `ShareMeter`).
- `apps/web/llms/llms.template.txt`, `llms-full.template.txt` -- descrever o card se a home for listada.

## Tasks & Acceptance

**Execution:**
- [x] `packages/db/src/queries/licitacoes-metrics.ts` -- funções puras `calcularTaxaContratacaoDireta` e `maioresLicitacoesPorValor(lista, n)`; testes.
- [x] `apps/web/app/[portalSlug]/licitacoes/view-model.ts` e `licitacoes-em-andamento-section.tsx` -- passam a usar as funções; sem mudança de saída.
- [x] `apps/web/app/[portalSlug]/loader.ts` e `view-model.tsx` -- dados, alerta sem `limite` (decisão 5), `licitacoesHome` (null sem dado) e remoção de `licitacoesCardData`; atalho só sem card.
- [x] `tema-card.tsx`, novo bloco do card, `lib/resumo-cidade.ts`, `veredito-cidade.ts` -- card no fim da situação e linha "Para acompanhar" (`licitacoes` por último em `TEMAS_VEREDITO`).
- [x] `page.spec.tsx`/`view-model.spec.ts` da home e teste de paridade home x /licitacoes (mesmo ano e portal), cobrindo a matriz.
- [x] `docs`/`EXPERIENCE.md` -- registrar o card e a posição; rodar `pnpm --filter web llms:generate` se o template mudar.

**Acceptance Criteria:**
- Given um portal com licitações em aberto, when a home carrega, then o card mostra a contagem, as 3 maiores e a taxa iguais às de /licitacoes no mesmo ano.
- Given 0 licitações e 0 compras, when a home carrega, then não há card nem linha no resumo.
- Given o rodapé, when lido, then traz "Fonte: portal da Prefeitura" sem citar PNCP e a ação "Ver licitações e contratos".
- Given `pnpm test` e `pnpm typecheck`, then verdes.

## Spec Change Log

- As funções puras ficaram em `packages/db/src/queries/licitacoes-destaques.ts` (e não junto de `contarLicitacoesAtivas`): `licitacoes-metrics.ts` importa o cliente do banco e a lista de /licitacoes é um componente de cliente que também ordena por valor.
- Linha do resumo: valor curto como as demais (a quantidade, ex.: "12" com "licitações em aberto"; só compras: "10,4%" com "do valor, sem licitação própria"), porque o texto longo estourava a coluna no celular.

## Review Triage Log

- Revisão (Julio aprovou): taxa vinda só do alerta de dispensa vira "estimativa" com nota (card e /licitacoes); lista do card = 3 maiores entre as em aberto, ou as do ano ("licitações do ano") quando não há em aberto ou o ano está fechado; taxa limitada a 0–100; chave de linha única; valor 0 não vira "Não divulgado"; `fonteLinha` do `TemaCard` não vaza datas sobre fonte oficial; sem busca de frescor em cidade sem provedor; `gaps` e `contratosServicos` removidos do loader da home (órfãos).
