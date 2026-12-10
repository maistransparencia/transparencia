---
title: 'Um formato de Fonte em todo o portal'
type: 'refactor'
created: '2026-12-10'
status: 'ready-for-dev'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/DESIGN.md'
  - '{project-root}/EXPERIENCE.md'
  - '{project-root}/docs/glossario-cidadao.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** O portal mostra a fonte de três jeitos (`CardRodape`, `SeloFonte`, `LinhaLeiEFonte`) e mais quatro linhas "Fonte:" escritas à mão. Em `/despesas` o selo se repete em seis seções. O cidadão não sabe onde procurar a origem do número.

**Approach:** Um componente de linha de fonte em `packages/ui`, derivado do `CardRodape`, usado uma vez no fim de cada bloco e nos rodapés de modal. O aviso de verificação sai das seções e aparece uma vez no topo da página, como filho do `PageHeader`. O formato fica registrado em `DESIGN.md` e fecha o `[DECISÃO PENDENTE]` de `EXPERIENCE.md`.

**Decisões (Julio, 2026-12-10):**
1. Lei na mesma linha, depois da fonte, sem negrito, com `LeiLink`. Ordem: fonte · lei · data. Sem rótulo "Lei:"; o nome da lei é o próprio link. Ex.: "Fonte: SIOPS · Lei Complementar 141/2012 ↗ · verificado em 29/11/2026", com "Ver detalhes" à direita quando houver ação (várias leis separadas por " · ").
2. "Como atualizamos" sai da linha; fica no aviso do topo (quando há aviso) e no rodapé global.
3. Data da linha: "dados até {período}"; sem período, "verificado em {data}"; sem nenhum, nada. O "Coletado em" de `/saude` vira "verificado em" (glossário).

## Boundaries & Constraints

**Always:** fonte no fim do bloco (passo 7), nunca no meio; uma linha por bloco; links de lei e de fonte com `LeiLink` (regra 20: nova aba, ícone, texto para leitor de tela); textos da linha e do aviso revisados com `editor-cidadao` e com o glossário ("verificado em", "não conseguimos verificar"); sem literal de município, UF ou ano (regra 23).

**Never:** mudar dado, query ou `@transparencia/db`; mudar menu, rotas ou ordem de seções (isso é das 29.4+); tirar informação da página (o "Como atualizamos" continua acessível); mexer nas páginas de texto (`/sobre`, `/metodologia`, `/como-atualizamos`).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Bloco com fonte e ação | fonte + href | linha com fonte à esquerda e ação à direita, filete acima | N/A |
| Bloco só com fonte | fonte, sem ação | só a linha da fonte, sem filete nem espaço vazio | N/A |
| Fonte com lei | fonte + leis | leis na mesma linha, sem negrito, deduplicadas por URL | N/A |
| Fonte com período | `dadosAte` conhecido | "dados até {período}" na linha | sem período, mostra "verificado em {data}"; sem nenhum, nada |
| Página com fonte atrasada | `selo.aviso` não nulo | um `AlertBox` `info` no topo; seções sem aviso | `selo` nulo: nada no topo |
| Sem fonte e sem ação | nada | componente não renderiza | N/A |

</frozen-after-approval>

## Code Map

- `packages/ui/src/components/card-rodape.tsx` -- base do formato; hoje "Fonte: X" + ação obrigatória com filete. Vira o componente único (ação opcional, leis, data) ou é envolvido por ele.
- `apps/web/components/lei-e-fonte.tsx` -- `LeiLink` (manter, regra 20) e `LinhaLeiEFonte` (substituir; dedupe por URL a reaproveitar).
- `apps/web/components/selo-fonte.tsx` + `apps/web/lib/frescor-fontes.ts:146` (`buildSourceSeal`, `warningForStatus`, `warningForDataStatus`) -- view-model do selo; o aviso passa ao topo.
- `apps/web/components/fontes-links.tsx` -- links da fonte nos cards da home; reaproveitar.
- `apps/web/components/page-header.tsx` -- avisos de topo entram como filhos.
- Usos de `SeloFonte`: `app/[portalSlug]/despesas/page.tsx` (6×, linhas 161–369), `app/[portalSlug]/receitas/page.tsx` (2×).
- Usos de `LinhaLeiEFonte` (18; listar com `grep -rlw LinhaLeiEFonte apps/web`): `/saude` (página, hero e `components/saude/*`), `/educacao` (`components/educacao/*`, 4 modais), `fiscalizacao-federal-area.tsx` (saude e educacao), `emendas-federais-section.tsx`, `farmacia-direito-remedios.tsx`.
- Usos de `CardRodape`: home (`tema-card.tsx`, `remedios-card.tsx`) -- já no formato; só conferir.
- "Fonte:" à mão: `pessoal/page.tsx:217`, `pessoal/pessoal-sem-provedor.tsx:175`, `orcamento/orcamento-sem-provedor.tsx:103`, `components/destaque-linha.tsx:83` (frase dentro do card da farmácia).
- Fora: `global-footer.tsx` (fonte do portal); `fontes-emendas.tsx` (lista de fontes, não linha); rótulos de `/licitacoes` e entradas novas do glossário ("Sem licitação própria", "Adesão a ata (carona)") -- não reverter.

**Páginas que mudam:** home (conferência), `/despesas`, `/receitas`, `/saude`, `/educacao`, `/emendas`, `/farmacia`, `/pessoal`, `/orcamento`. Sem mudança: `/licitacoes`, `/contratos`, `/obras`, `/previdencia`, `/caprem`, `/radar` (não usam nenhum dos formatos).

## Tasks & Acceptance

**Execution:**
- [ ] `packages/ui/src/components/card-rodape.tsx` -- ação opcional; aceitar leis e data (decisões 1 e 3); filete só com ação -- um componente para card, bloco e modal.
- [ ] `apps/web/components/lei-e-fonte.tsx` -- remover `LinhaLeiEFonte`, manter `LeiLink`; migrar os 18 usos -- formato único.
- [ ] `apps/web/components/selo-fonte.tsx` -- dividir em linha (via componente único) e `AvisoFonte` de topo; migrar despesas e receitas, aviso uma vez como filho do `PageHeader`, com o link "Como atualizamos" (decisão 2) -- aviso único.
- [ ] `pessoal/page.tsx`, `pessoal-sem-provedor.tsx`, `orcamento-sem-provedor.tsx`, `destaque-linha.tsx` -- trocar "Fonte:" à mão pelo componente -- sem formato paralelo.
- [ ] specs (`*.spec.tsx`) dos componentes e páginas afetados -- cobrir a matriz de I/O e "aviso uma vez por página".
- [ ] `DESIGN.md` (`card-rodape` → formato de Fonte) e `EXPERIENCE.md` (passo 7 + remover o `[DECISÃO PENDENTE]`) -- registrar o contrato.

**Acceptance Criteria:**
- Given qualquer página de tema, when renderizada, then não há `SeloFonte` nem `LinhaLeiEFonte` no código e cada bloco tem no máximo uma linha de fonte, no fim.
- Given `/despesas` com fonte atrasada, when renderizada, then o texto "Não conseguimos verificar" aparece uma única vez, no topo.
- Given qualquer lei na linha de fonte, then o link abre em nova aba com ícone e texto para leitor de tela.

## Verification

**Commands:**
- `pnpm test` -- suíte web e `packages/ui` verdes.
- `pnpm typecheck` -- sem erros.
- `grep -rn "LinhaLeiEFonte\|SeloFonte" apps/web packages/ui --include='*.tsx'` -- vazio (fora de specs removidas).

**Manual checks:**
- Prints antes/depois de `/despesas`, `/saude` e `/educacao` em Porciúncula e numa cidade sem provedor municipal.
