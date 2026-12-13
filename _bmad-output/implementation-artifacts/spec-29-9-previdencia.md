---
title: 'Previdência: o instituto recebe o que a Prefeitura deve?, primeiro, na gramática da Saúde'
type: 'feature'
created: '2026-12-13'
status: 'ready-for-dev'
baseline_commit: ''
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/DESIGN.md'
  - '{project-root}/EXPERIENCE.md'
  - '{project-root}/docs/glossario-cidadao.md'
  - '{project-root}/_bmad-output/implementation-artifacts/spec-29-7-educacao.md'
  - '{project-root}/_bmad-output/implementation-artifacts/spec-29-8-obras.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `/previdencia` (`page.tsx`, 217 l.) abre com `PrevidenciaHeroSection` (`components/previdencia-hero-section.tsx`): `h1` com **duas** perguntas ("guardado e repassado em dia?"), `<p class="eyebrow">` e fonte à mão, lead "a Prefeitura já pagou X% do que reservou" (percentual de execução orçamentária, que **não responde** à pergunta do `h1`) e um painel de quatro números com jargão ("elemento 71", "elemento 97", "empenhado"). Não há `PageHeader`, `AvisoFonte`, Fonte no formato único nem `ParaFiscalizarSection`. Seis blocos seguem em ordem de dado (execução, órgãos, caixa, patrimônio, CADPREV, tabela paginada), alguns com título que não é pergunta e texto técnico ("queima de poupança", "Diagnóstico de Sustentabilidade e Riscos Estruturais"). A cidade sem portal municipal tem uma segunda página (`previdencia-sem-provedor.tsx`) com outro `h1`. A home **não tem card de previdência** (só um link em "Mais detalhes"), então não há Resposta a espelhar.

**Approach:** Anatomia da Epic 29: `PageHeader`; Resposta com **uma** pergunta (D1); Explicação em blocos com título em pergunta e Fonte no formato único; "Para fiscalizar" recolhido no fim (tabela de lançamentos, série atuarial, diagnóstico). A leitura da Resposta sai de helper único em `lib/situacao-cidade.ts` (`respostaPrevidencia`), usado pela página e pela variante sem portal, com teste. Sem SQL, dbt nem `packages/db`.

## Boundaries & Constraints

**Always:**
- **Pergunta única da Resposta (D1):** "A Prefeitura está repassando ao instituto de aposentadoria o que o cálculo atuarial exige?" A régua é o aporte atuarial: `totalAporteExigido` x `totalAporteQuitado` (já no loader; `taxaAdimplenciaAporte`). O aporte exigido é **estimativa** (segue o cálculo atuarial do instituto, não é medido): a Resposta diz isso e como foi calculado (regra 27). O nome do instituto vem de `portalConfig.previdencia.nome/sigla` via view-model; nunca literal (regra 23). Os dados **não respondem** "o instituto consegue pagar as aposentadorias?" (não há avaliação atuarial nem folha de benefícios no portal); a spec não promete isso e a tela não insinua.
- Resposta (componente novo, ex.: `components/previdencia/previdencia-resposta.tsx`): pergunta, frase com o que a Prefeitura devia e o que repassou ("do aporte que o cálculo atuarial pede, a Prefeitura repassou X"), barra devido x repassado com legenda numérica (não só cor; `aria-label` em português, padrão `BarraSegmentada`), nota "estimativa" com `LeiLink`. **Sem selo de veredito** (D3).
- Estados da Resposta (todos em `respostaPrevidencia`, com teste): (a) aporte exigido > 0; (b) aporte exigido = 0 mas há repasse patronal: Resposta cai para "Quanto a Prefeitura repassou ao instituto em {ano}?" com `totalPago`; (c) nenhum dado do ano: causa dita ("o portal não tem repasses para o {sigla} em {ano}"), sem "0%" nem R$ 0 como fato; (d) sem portal municipal: Resposta própria de caixa (D7), pergunta "Quanto dinheiro o instituto de aposentadoria tem em caixa?", com o saldo SICONFI e sem afirmar que faltam aportes.
- `PageHeader`: `h1` "Previdência", frase-guia curta com o nome do instituto, eyebrow `formatExercisePeriod`, `AvisoFonte` como filho. O loader passa a carregar frescor (`loadSourceFreshnessOrEmpty`, como `receitas/loader.ts:147`). A variante sem portal usa o mesmo `PageHeader`.
- Explicação, nesta ordem, cada bloco nos sete passos com `CardRodape`/`sourceLineProps` e `LeiLink` onde há lei (regra 20):
  1. "O instituto tem dinheiro guardado?" — `PrevidenciaSaldoCaixaCard` (saldo SICONFI, mês de referência, variação sobre o ano anterior). Ao fim do bloco, o CSV vira **link** (`ShowYourWorkButton variante="link"`, `tipo="saldo_caixa_siconfi"`, `entidades="previdencia"`), como em `/orcamento` (`saldo-caixa-entidades-section.tsx:553`). "Recursos livres x vinculados" em RPPS é estranho (o dinheiro é todo vinculado aos benefícios): `contador-publico` decide se a barra fica (D5).
  2. "O dinheiro guardado está crescendo ou diminuindo?" — gráfico de trajetória do patrimônio (`PrevidenciaPatrimonioHistoricoSection`, sem o diagnóstico, que vai para "Para fiscalizar"); intervalo do título computado da série (regra 23). Texto sem "queima de poupança"; redução do patrimônio **não é acusação** (instituto maduro usa reserva para pagar benefícios): dizer isso, com a régua do próprio histórico.
  3. "Quanto a Prefeitura repassou ao instituto em {ano}?" — valores pago e liquidado (o que hoje é o hero, sem "empenhado" e sem "elemento 71/97"; termos novos no glossário), "de quais órgãos veio o dinheiro" (`PrevidenciaEntidadesDonut`) e a distribuição por destino (`BarChartH`), sem a tabela paginada.
  4. "A Prefeitura tem dívidas parceladas com o instituto?" — acordos do CADPREV (`PrevidenciaActuarialRiskSection`, só a tabela de acordos; a série atuarial vai para "Para fiscalizar"), `id="cadprev"` preservado.
- "Para fiscalizar" (`ParaFiscalizarSection`, recolhido, no fim): (i) "Onde foi cada lançamento do dinheiro repassado?" — a `DenseTable` de lançamentos contábeis (hoje no fim da página, com CSV próprio); (ii) série "aporte exigido x pago por ano" (hoje em `PrevidenciaActuarialRiskSection`, `id="atuarial"`); (iii) "Diagnóstico das três causas" do patrimônio (déficit de aporte, repasse patronal em atraso, base de servidores efetivos), `id="patronal"` e demais âncoras preservadas. **Âncoras públicas `#patrimonio`, `#atuarial`, `#patronal`, `#cadprev` não mudam** (o Radar Cívico e o llms apontam para elas): `ParaFiscalizarSection` precisa abrir ao chegar por âncora (verificar o comportamento atual; se não abrir, tratar na própria `ParaFiscalizarSection`, avisando as outras páginas da Epic).
- Município sem regime próprio (`portalConfig.previdencia.habilitado === false`; só RGPS): `PageHeader` + painel neutro (o texto atual, revisado: "Os servidores contribuem, em regra, para o INSS (Regime Geral), que é federal"), sem Resposta de dados, sem blocos, sem Fonte de valores. Não afirmar para cidade **sem portal municipal** que "não tem fundo próprio" (comportamento atual do llms: só diz o que o SICONFI sustenta).
- Cidade sem portal municipal (`previdencia-sem-provedor.tsx`): mesma anatomia, só com os blocos 1 e 2 (caixa e trajetória do patrimônio), `h1` e `PageHeader` iguais, e a frase "Os dados atuariais do instituto vêm do portal da cidade e ainda não estão aqui" como nota da Resposta (não `<p class="caption">` solto).
- Textos enxutos; apoio em sequência agrupado em `space-y-1`; título de bloco em pergunta; **`editor-cidadao` invocado de verdade** na implementação (a "Creuza"); `contador-publico` e `jurista-fiscal` revisam toda afirmação sobre equilíbrio atuarial, aporte, limite ou lei, com `LeiLink` em cada artigo (CF art. 40, Lei 9.717/1998, LC 101/2000 art. 50 IV e art. 69, o que o jurista confirmar).
- Nomes por extenso (regra 9); sem literal de município, UF ou ano em título, rótulo ou fallback (regra 23); intervalo de anos vem da série. `previdenciaSigla` com default neutro ("RPPS") continua aceito.
- `llms.txt`: só por `apps/web/llms/*.template.txt` + `pnpm --filter web llms:generate`. **Achado:** o template (linha da rota `/[portalSlug]/previdencia`) cita "CAPREM, NATPREVI" no título, nomes de institutos de tenants (regra 23 e 12): trocar por texto neutro e documentar a nova Resposta.

**Never:** mudar rota, menu, SQL, dbt ou `packages/db`; mexer em `modal-dialog`; mexer em `previdencia/opengraph-image.tsx`; criar card de previdência na home (D2); inventar selo ou veredito sem regra objetiva documentada (D3); rodar `db/test/build`, `elt/extract` ou algo que apague o banco 5544; chamar a estimativa atuarial de fato medido.

## I/O & Edge-Case Matrix

| Cenário | Estado | Esperado |
|---|---|---|
| Ano fechado, com aporte | exigido > 0 | pergunta, frase e barra devido x repassado; nota "estimativa" |
| Ano em andamento | cadastro parcial | aviso no `PageHeader`; "parcial, até {período}" no eyebrow; mesma Resposta |
| Sem `?ano` | ano corrente (loader) | mesmo ano do seletor; teste cobre fechado, em andamento e sem `?ano` |
| Aporte pago acima do exigido | quitado > exigido | barra limitada a 100%; frase "repassou mais do que o cálculo pede" |
| Exigido = 0, repasse > 0 | sem aporte no ano | estado (b): Resposta de repasse total; sem "0%" |
| Nada no ano | tudo 0 | estado (c): causa dita; blocos 2 a 4 só se houver dado próprio; Fonte mantida |
| Cidade sem portal municipal | só SICONFI | estado (d): caixa e trajetória; sem aporte, adimplência, repasse nem CADPREV; nunca "0" |
| Sem RPPS (`habilitado=false`) | só RGPS | painel neutro, sem blocos |
| Sem saldo SICONFI no ano | `previdencia=[]` | bloco 1 diz "aguardando homologação do Tesouro" (texto atual), sem R$ 0 |
| Saldo a descoberto | `saldoDescobertoFlag` | aviso mantido, linguagem de indício, não acusação |
| Sem CADPREV no ano | lista vazia | "nenhum acordo registrado no {ano}" (não some) |
| Patrimônio em queda | variação negativa | texto neutro; nenhuma palavra de acusação |
| Âncora `#patronal`/`#atuarial` | link do Radar | "Para fiscalizar" abre e rola até o item |
| Outro estado, histórico 2017 a 2027 | qualquer tenant | nada de UF, município ou ano chumbado |

</frozen-after-approval>

## Code Map

- `apps/web/app/[portalSlug]/previdencia/page.tsx` (217 l.) -- reescrever na anatomia; manter `generateMetadata` (já usa `portalConfig`).
- `.../previdencia/loader.ts` (168 l.) -- acrescentar frescor; os totais de aporte/repasse já estão em `previdencia.actuarialRisk`. Default de ano = ano corrente (`parsePrevidenciaContext`).
- `.../previdencia/view-model.ts` (372 l.) -- `previdenciaSigla`/`previdenciaNome` (fallback neutro "Regime Próprio de Previdência"); acrescentar `resposta` (calculada no **loader/servidor**, como nas Obras: `view-model` é importado por componente cliente e não pode puxar `@transparencia/db`).
- `.../previdencia/previdencia-sem-provedor.tsx` (107 l.) -- mesma anatomia, estado (d).
- `apps/web/lib/situacao-cidade.ts` -- `respostaPrevidencia` (pergunta, frase, segmentos da barra, estado, nota de estimativa). **Não** entra em `montarCard*` (sem card na home). Teste em `lib/situacao-cidade.spec.ts`.
- `components/previdencia-hero-section.tsx` (162 l.) + spec -- desmembrar: o que sobra (pago, liquidado) vai para o bloco 3; indicadores com jargão saem. Sem outro uso (verificado).
- `components/previdencia-saldo-caixa-card.tsx` (243 l.) + spec -- usado só por `previdencia/page.tsx` e `previdencia-sem-provedor.tsx` (verificado). Troca o menu de três pontos (`SectionHeader action`) por link no fim; título vira pergunta do bloco 1; Fonte no formato único; `LeiLink` no lugar do `<a urlLegislacao>` da CF art. 167.
- `components/previdencia-patrimonio-historico-section.tsx` (733 l.) + spec -- ler por janelas; separar diagnóstico (l. ~505-700) para "Para fiscalizar" sem mudar `id="patrimonio"`.
- `components/previdencia-actuarial-risk-section.tsx` (144 l.) + spec -- dividir em acordos CADPREV (bloco 4) e série atuarial ("Para fiscalizar"); título vira pergunta do bloco.
- `components/previdencia-entidades-donut.tsx` (137 l.) -- só título e Fonte.
- `components/saldo-caixa-entidades-section.tsx` -- **sem uso do `scope="previdencia"`**: `/orcamento` (`page.tsx:166`) e `orcamento-sem-provedor.tsx:94` só usam o escopo executivo (prop `titulo` passa a pergunta). O ramo `isPrevidencia` (menu `ShowYourWorkButton` nas l. ~234-241) é código morto. **Não tocar** nesta story (D4); `/orcamento` fica intacto.
- `components/pessoal-regime-section.tsx` (355 l., menu em l. ~162) -- usada **só** por `pessoal/page.tsx:339`. Pendência da 29.6: menu de três pontos (`tipo="pessoal_regime"`) vira `ShowYourWorkButton variante="link"` no fim da seção. Mexe em `/pessoal` (já mesclada na 29.4): ajustar `pessoal-regime-section.spec.tsx` e `pessoal/page.spec.tsx`; avisar a Epic.
- `components/show-your-work-button.tsx` -- `variante="link"` já existe (`rotulo`, `legenda`); sem mudança.
- `components/para-fiscalizar-section.tsx`, `page-header.tsx` (`formatExercisePeriod`), `aviso-fonte.tsx`, `lei-e-fonte.tsx` (`LeiLink`) -- padrão de `receitas/page.tsx` e `obras/page.tsx`. Confirmar a chave de `FONTES_OFICIAIS` para SICONFI e CADPREV; se faltar a do CADPREV, acrescentar.
- `apps/web/llms/llms.template.txt` e `llms-full.template.txt` -- atualizar a rota `/previdencia` (neutra, sem CAPREM/NATPREVI) e `pnpm --filter web llms:generate`.
- Specs: `previdencia/page.spec.tsx` (577 l.), `view-model.spec.ts` (366 l.), `components/previdencia-*.spec.tsx`, `obras-previdencia-radar-divisorias.spec.ts` (fixa títulos e âncoras: vai quebrar, ajustar por bloco).

## Tasks & Acceptance

**Execution:**
- [ ] `lib/situacao-cidade.ts` (+ spec) -- `respostaPrevidencia` com os quatro estados (a a d); teste para ano fechado, em andamento e sem `?ano`
- [ ] `previdencia/loader.ts`, `view-model.ts` -- frescor, `seloFonte`, `resposta` no loader (servidor); teste de fronteira cliente x servidor como em `components/obras/fronteira-cliente-servidor.spec.ts` se algum módulo `"use client"` importar o view-model
- [ ] componente da Resposta + `PageHeader` + `AvisoFonte`; desmembrar o hero (o que sobra vai ao bloco 3)
- [ ] `page.tsx` -- 4 blocos com Fonte no formato único, `ParaFiscalizarSection` (lançamentos, série atuarial, diagnóstico), painel neutro para `habilitado=false`
- [ ] `previdencia-saldo-caixa-card.tsx` -- título em pergunta, link do CSV no fim do bloco, `LeiLink`
- [ ] `pessoal-regime-section.tsx` -- menu vira link no fim da seção (+ specs de `/pessoal`)
- [ ] `previdencia-sem-provedor.tsx` -- mesma anatomia, estado (d)
- [ ] textos pelo `editor-cidadao` (invocado); `contador-publico` e `jurista-fiscal` nas afirmações atuariais e nas leis; `docs/glossario-cidadao.md` ("aporte atuarial", "repasse patronal", "liquidado", "pago", "instituto de aposentadoria", "acordo de parcelamento")
- [ ] llms templates + `llms:generate`; CHANGELOG; `DESIGN.md`/`EXPERIENCE.md` só se mudar papel
- [ ] Specs por bloco, não por snapshot; `obras-previdencia-radar-divisorias.spec.ts` ajustado
- [ ] `deferred-work.md` -- ramo morto `scope="previdencia"` em `SaldoCaixaEntidadesSection`; ausência de card na home; ausência de avaliação atuarial no portal; barra livres x vinculados do RPPS (se mantida)

**Acceptance Criteria:**
- Given `/previdencia` com aporte exigido no ano, when carrega, then o primeiro `h2` é a pergunta única, a Resposta mostra devido x repassado com a nota "estimativa" e não há selo.
- Given cada estado (a a d), then a Resposta diz o que sabe e a causa do que não sabe; nada de "0%" ou R$ 0 como fato.
- Given qualquer bloco, then tem pergunta no título, Fonte no formato único (`CardRodape` + `sourceLineProps`) e `LeiLink` onde há lei.
- Given o bloco 1, then o CSV é link no fim (não menu de três pontos) e, em `/pessoal`, o CSV do regime também.
- Given "Para fiscalizar", then está recolhido no fim, contém lançamentos, série atuarial e diagnóstico, e as âncoras `#patrimonio`, `#atuarial`, `#patronal`, `#cadprev` seguem funcionando (abrem e rolam).
- Given cidade sem portal municipal, then a página usa a mesma anatomia e não afirma "sem fundo próprio" nem mostra dado atuarial.
- Given município sem RPPS, then só o painel neutro.
- Given qualquer cidade e intervalo de anos, then nenhum título ou rótulo traz município, UF, ano fixo ou nome de instituto literal (inclusive nos llms).

## Decisões do Julio (2026-12-13)

D1 a D9 aprovadas como recomendadas.


- **D1 — Qual é a pergunta única?** Recomendação: "A Prefeitura está repassando ao instituto o que o cálculo atuarial exige?", com a régua aporte exigido x pago (estimativa dita). É o dado que o portal tem e que cobra a Prefeitura. Não existe dado para "o instituto consegue pagar as aposentadorias?" (sem avaliação atuarial nem folha de benefícios). Alternativas: "O dinheiro guardado está crescendo?" (patrimônio, existe em toda cidade, mas queda é normal em instituto maduro e induz a erro) ou "Quanto o instituto tem em caixa?" (existe em toda cidade, mas não cobra ninguém).
- **D2 — Card de previdência na home?** A home não tem. Recomendação: não nesta story; a Resposta da página não espelha card. Se quiser, vira story própria com `montarCardPrevidencia` e teste de paridade (e o card compartilharia `respostaPrevidencia`).
- **D3 — Selo de veredito?** Recomendação: sem selo. O exigido é estimativa e não há regra objetiva aprovada em "Metodologia e fontes"; o selo "Merece atenção" para adimplência baixa pediria regra, teste e revisão do `contador-publico`.
- **D4 — Ramo morto `scope="previdencia"` de `SaldoCaixaEntidadesSection`.** O orquestrador citou esse componente, mas a página usa `PrevidenciaSaldoCaixaCard`; o ramo não tem uso. Recomendação: não remover agora (protege `/orcamento`); registrar no deferred-work.
- **D5 — Barra "livres x vinculados" no caixa do RPPS.** Recomendação: deixar o `contador-publico` decidir na implementação; se o recurso é todo vinculado, trocar por uma frase e tirar a barra.
- **D6 — Diagnóstico das três causas para "Para fiscalizar".** Recomendação: sim; é técnico (déficit de aporte, cota patronal em atraso, diluição da base). Ficam as âncoras.
- **D7 — Sem portal municipal: pergunta própria de caixa.** Recomendação: sim, em vez de forçar a pergunta do aporte sem dado. Mesma anatomia e `h1`.
- **D8 — Eyebrow do `PageHeader`.** Recomendação: `formatExercisePeriod`, como nas outras páginas.
- **D9 — `/pessoal` entra nesta story (menu vira link em `pessoal-regime-section.tsx`).** Recomendação: sim, pequeno e pendente da 29.6; avisar a Epic porque toca página já mesclada.

## Riscos a confirmar na implementação

- `PrevidenciaPatrimonioHistoricoSection` tem 733 linhas e spec de 196: ler por janelas e separar o diagnóstico sem quebrar `#patrimonio` nem o uso na variante sem portal (o diagnóstico já é opcional: "sem provedor ele fica ausente, nunca zerado").
- Âncoras do Radar (`#atuarial`, `#patronal`, `#patrimonio`) dentro de bloco recolhido: se `ParaFiscalizarSection` não abrir por hash, a alteração é nela (afeta outras páginas já mescladas).
- `obras-previdencia-radar-divisorias.spec.ts` e `page.spec.tsx` fixam títulos atuais e vão quebrar; ajustar por bloco.
- `view-model.ts` é importado por componente cliente: a Resposta é calculada no loader e só repassada, como nas Obras.
- Nenhuma alteração prevista em `elt/transform`, dbt ou SQL. Se aparecer, avisar o orquestrador para rodar `make test` completo antes do merge.

## Verification

**Commands:**
- `pnpm test` e `pnpm typecheck` -- expected: verdes
- `pnpm --filter web llms:generate` -- expected: diferença só na rota `/previdencia` (sem CAPREM/NATPREVI)

**Manual checks:**
- Prints antes/depois de `/previdencia` em cidade com portal municipal (ano fechado, em andamento, sem aporte) e em cidade sem portal (390px e desktop); abrir `#patronal` e `#atuarial` por link direto; `/pessoal` com o CSV em link; município sem RPPS.

## Implementation Notes (2026-12-13)

Skills invocados de verdade: `contador-publico`, `jurista-fiscal`, `editor-cidadao`. Citações legais conferidas no texto do Planalto (curl).

- **contador-publico:** barra livres x vinculados removida (D5): todo o recurso do instituto é vinculado aos benefícios; troca por frase com `LeiLink`. Aporte pedido dito como estimativa; "liquidado" explicado como "conferido, ainda não pago"; sem "empenhado", "elemento 71/97", "rombo", "queima". Queda de patrimônio: "uma queda não prova erro", "Variação média por ano" (estimativa) no lugar de "Queima média anual".
- **jurista-fiscal:** a citação antiga "CF art. 167, XI" para o caixa do RPPS estava errada (o inciso trata de contribuições do RGPS); trocada por Lei 9.717/1998, art. 1º, III (recursos só para benefícios). Verificados: Lei 9.717/1998 art. 1º caput e I, LRF art. 69, CF art. 40. Aporte atuarial: Lei 9.717 e LRF art. 69; cota patronal e base de servidores: CF art. 40. LRF art. 50, IV: NÃO VERIFICADO, não citado.
- **editor-cidadao:** "instituto de aposentadoria", "aporte que o cálculo atuarial pede", "conferido (liquidado)", "acordo de parcelamento"; títulos em pergunta; "Reservado" no lugar de "Empenhado" na tabela CADPREV. Cinco termos novos no glossário.
- Pergunta da Resposta usa `pickTense` (ano fechado: "repassou ... exigia em {ano}?"), como as outras páginas.
- Bloco 3 se chama "Quanto foi repassado ao instituto e de onde veio o dinheiro?" (não "Quanto a Prefeitura repassou...") para não repetir a pergunta da Resposta nos estados (b) e (c).
- Âncoras: `#atuarial` e `#patronal` viraram o `id` do item recolhido de "Para fiscalizar" (`CollapsibleSection` abre por hash; coberto em `page.spec.tsx`). `#patrimonio` e `#cadprev` seguem em blocos visíveis. Novo item `#base-servidores`; `#lancamentos`.
- Fonte: seal `portal_municipal` na Resposta/repasses/acordos/causas e `siconfi_msc` no caixa e no patrimônio. `/pessoal`: CSV de regimes virou link no fim da seção.
- Sem mudança em dbt, SQL ou `packages/db`.
