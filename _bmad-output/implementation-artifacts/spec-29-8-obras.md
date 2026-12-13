---
title: 'Obras: as obras estão andando?, primeiro, na gramática da Saúde'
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
  - '{project-root}/_bmad-output/implementation-artifacts/spec-29-6-execucao-orcamentaria.md'
  - '{project-root}/_bmad-output/implementation-artifacts/spec-29-7-educacao.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `/obras` abre com `h1` em pergunta ("As obras da cidade estão andando?") e um `IndicatorPanel` de quatro números (em execução, paralisadas, concluídas, avanço físico médio), mas **sem a barra segmentada** que a home mostra na mesma pergunta. A barra da home (`BarraSituacaoObras`) é função privada de `components/situacao-cidade-section.tsx:169`; a manchete ("N em andamento", "nenhuma parada") sai de `mancheteObras` em `lib/situacao-cidade.ts:410`. A página recalcula a leitura por conta própria em `ObrasHeroSection` (`leadText`, KPIs) e não usa nada disso. Não há `PageHeader`, nem Fonte no formato único (a fonte é um link solto no `leadText` e no disclaimer), nem `ParaFiscalizarSection`. O aviso "Dados de {ano} (parcial…)" é um `<p class="eyebrow">` à mão. Além disso, `components/obras-resumo-card.tsx` (448 l.) é um **terceiro** cartão de obras, com barra distribuída **por valor** (`pctEmExecucao`…), hoje sem uso fora do próprio spec.

**Approach:** Anatomia da Epic 29: `PageHeader`; Resposta = manchete + a mesma barra segmentada do card da home (helper único `respostaObras` em `lib/situacao-cidade.ts`, componente da barra compartilhado, teste de paridade); Explicação em blocos com título em pergunta e Fonte no formato único; "Para fiscalizar" recolhido no fim. Os dois caminhos já leem a mesma query (`getResumoObrasPorPortal`); a história é compartilhar a **apresentação** e provar a paridade, sem mexer em SQL.

## Boundaries & Constraints

**Always:**
- Resposta = card da home: pergunta "As obras da cidade estão andando?", manchete, complemento, selo (veredito do tema "obras") e a barra "Obras por situação" (concluídas, em andamento, paradas, não iniciadas, canceladas só se houver) saem de `respostaObras` (padrão `respostaEducacao`), usada por `montarCardObras` (home) e pela página. A barra vira componente exportado único (sai de `situacao-cidade-section.tsx`), usado pelos dois. Teste de paridade home x página para os três casos: ano fechado, ano em andamento e sem `?ano`. Confirmar de onde vem o `vereditos` do tema "obras" na home e dar o mesmo selo à página (o loader da página hoje não o carrega).
- A barra é por **quantidade de obras** (como na home). A distribuição por valor do cartão sem uso é descartada; valor aparece só no bloco 3, dito "previsto".
- A barra não pode depender só de cor: cada segmento tem rótulo e número na legenda; `aria-label` em português (padrão `BarraSegmentada`).
- `PageHeader`: `h1` "Obras", frase-guia curta, eyebrow `formatExercisePeriod` (ver D3), `AvisoFonte` como filho (o aviso de ano em andamento sai do `<p>` solto). O loader passa a carregar o frescor como em `receitas/loader.ts` (`loadSourceFreshnessOrEmpty`).
- Explicação, nesta ordem, cada bloco nos sete passos com `CardRodape`/`sourceLineProps` (ObrasGov.br, `FONTES_OFICIAIS.obrasgov`) e `LeiLink` onde há lei:
  1. "Alguma obra está parada?" — contagem de paradas com link para o mapa filtrado (`?status=paralisada#secao-mapa-obras`, já existe). Texto de **indício, não acusação**: "obra parada é motivo para perguntar, não prova de erro" (frase atual do hero, mantida). Sem parada: "Nenhuma obra parada no cadastro".
  2. "Onde estão as obras?" — `ObrasInteractiveSection` (mapa e lista), `id="secao-mapa-obras"`, filtros `?status=`/`?busca=` e modal `?idProjeto=` preservados; título passa a pergunta.
  3. "Quanto as obras devem custar e quanto já foi feito?" — valor total **previsto** e por situação (`valorTotalInvestimento`, `valorEmExecucao`, `valorParalisadas`, `valorConcluidas`), mais o avanço físico médio com o rótulo corrigido (ver D2). Valor previsto e avanço são **declarados pela Prefeitura no ObrasGov.br**, não medidos: a tela diz isso (regra 27).
- "Para fiscalizar" (`ParaFiscalizarSection`), recolhido, no fim: um item "Notou obra sem contrato ou licitação vinculados?" com o conteúdo de `ObrasCivicDisclaimer` encurtado (`SectionHeader` próprio sai; o link da LAI passa a `LeiLink`, hoje é `<a>` com `urlLegislacao`). Contratos vinculados e empenhos federais (Transferegov/SIAFI) continuam **dentro do modal da obra** (`obras-contratos-vinculados.tsx`, `obras-empenhos-federais.tsx`): a página não tem emendas ou convênios próprios, então não há tabela de emendas a reaproveitar nem nome de parlamentar a exibir; se algum campo de autor aparecer no modal, fica visível (decisão da Epic 28).
- Número que aparece na home e na página (contagens por situação, manchete, selo) vem de função única; a página não recalcula (regra 2). `ObrasKpisViewModel` continua só para o que é exclusivo da página (valores, avanço); contagens vêm do mesmo `ResumoObrasDTO` da Resposta.
- Textos enxutos, sem repetir o que a barra já diz; texto de apoio em sequência agrupado em `space-y-1`; título de bloco em pergunta; revisados pelo `editor-cidadao` **invocado de verdade** na implementação (a "Creuza"); termos novos em `docs/glossario-cidadao.md` ("cadastrada" como "não iniciada", "paralisada" como "parada", "avanço físico").
- Nomes por extenso (regra 9) no código novo (`percentualEmExecucao`, não `pctEmExecucao`); códigos de situação já em snake_case (`em_execucao`, `paralisada`); labels só na UI (regra 10). Identificadores novos em inglês só onde a regra de código técnico pedir; domínio fiscal e UI em português.
- Regra 23: nenhum município, UF ou ano fixo em título, rótulo ou fallback; `municipioNome`/`municipioUf` vêm do tenant; intervalo de anos do seletor vem dos dados.

**Never:** mudar rota, menu, queries SQL ou dbt; mexer na imagem OG (`obras/opengraph-image.tsx`, já em deferred-work); editar `public/llms*.txt` à mão (só `pnpm --filter web llms:generate`, e só se rota ou métrica mudar; esperado: não); rodar `db/test/build`, `elt/extract` ou algo que apague o banco local 5544; trocar o critério de filtro por ano ou a conta do avanço médio na query (deferred-work, ver D2 e D4).

## I/O & Edge-Case Matrix

| Cenário | Estado | Esperado |
|---|---|---|
| Ano fechado, com obras | totais por situação | pergunta, manchete e barra idênticas ao card da home (mesmo ano e portal) |
| Ano em andamento | cadastro parcial | aviso no `PageHeader`; barra e manchete iguais à home; "parcial, até {período}" no eyebrow |
| Sem `?ano` | ano corrente | mesmo ano que a home usa; paridade testada |
| Com obra parada | `paralisadas > 0` | segmento "Paradas" visível, bloco 1 com contagem e link ao mapa; texto de indício, nunca "irregular" |
| Sem obra parada | `paralisadas = 0` | bloco 1 diz "Nenhuma obra parada no cadastro" (não some) |
| Só não iniciadas / só concluídas | `emExecucao = 0` e `paralisadas = 0` | manchete segue `mancheteObras` (sem "0 em andamento" vazio) |
| Com canceladas | `canceladas > 0` | segmento "Canceladas" na barra, como na home |
| Sem nenhuma obra no ano | `totalObras = 0` | Resposta com a causa ("nenhuma obra registrada no ObrasGov.br para {ano}") e link para outros anos e para a base; blocos 1 a 3 não aparecem; Fonte mantida |
| Sem medição de avanço | `percentualMedioExecucaoFisica = null` | "—" com a causa, nunca "0,00%" (hoje o view-model devolve `"0,00%"`) |
| Valor previsto zerado | todos os valores 0 | bloco 3 diz que o ObrasGov não informou valores; não mostra R$ 0 como fato |
| Obra sem coordenada | `hasCoordinates` falso | segue só na lista; mapa avisa quantas ficaram de fora (comportamento atual) |
| Deep link `?idProjeto=` | obra existente / inexistente | modal abre / segue o comportamento atual (deferred-work) |
| Outro estado, histórico 2017–2027 | qualquer tenant | nada de UF, município ou ano chumbado (checklist da regra 23) |

</frozen-after-approval>

## Code Map

- `apps/web/app/[portalSlug]/obras/page.tsx` (64 l.) -- hoje: `ObrasHeroSection`, `ObrasInteractiveSection`, `ObrasCivicDisclaimer` em sequência, sem `PageHeader`. Reescrever na anatomia.
- `.../obras/view-model.ts` (821 l.) -- `kpis` l. 540 (`percentualMedioExecucaoFormatado` cai em `"0,00%"`, corrigir), `partialPeriod`; acrescentar Resposta do helper e `seloFonte`.
- `.../obras/loader.ts` (132 l.) -- `fetchRawObrasCoreData` usa `getResumoObrasPorPortal`/`getObrasPorPortal`; adicionar frescor e `vereditos` do tema "obras".
- `apps/web/lib/situacao-cidade.ts:309,398-470` -- `PERGUNTA_OBRAS`, `contagemObras`, `mancheteObras`, `montarCardObras`; criar `respostaObras` ao lado e fazer `montarCardObras` usá-lo.
- `apps/web/components/situacao-cidade-section.tsx:160-195,351-362` -- `BarraSituacaoObras` e `CLASSE_COR_SITUACAO_OBRA` (privados); extrair para componente compartilhado (ex.: `components/obras/barra-situacao-obras.tsx`) e importar nos dois lados. O mini-mapa da home não vai para a página (a página tem o mapa completo).
- `apps/web/app/[portalSlug]/loader.ts:280` e `view-model.tsx:646-652` -- home chama `getResumoObrasPorPortal(tenantSlug, { ano: selectedYear })`; página chama o mesmo com `ano: selectedYear`. Confirmar que `selectedYear` default é o mesmo (`parseObrasContext` vs. `loader.ts:73`).
- `packages/db/src/queries/obras.ts` (`getResumoObrasPorPortal`, ~l.780-900) -- fonte única das contagens; **não alterar**. O filtro por ano considera início, fim, última medição e intervalo previsto.
- `apps/web/components/obras/obras-hero-section.tsx` (110 l.) -- desmembrar: some o `leadText` com fonte solta e o `IndicatorPanel` de contagens (viram a barra); o que sobra (valor, avanço) vai para o bloco 3.
- `obras-interactive-section.tsx` (881 l.) -- só trocar título/descrição do `SectionHeader` (l. 412) por pergunta e manter `id`, filtros e modal; não refatorar o resto (é grande: ler por janelas).
- `obras-civic-disclaimer.tsx` (163 l.) -- vira o conteúdo do item de "Para fiscalizar"; `LeiLink` no lugar do `<a>` da LAI.
- `components/obras-resumo-card.tsx` (448 l.) + spec -- sem uso fora do spec; remover (ver D1).
- `components/para-fiscalizar-section.tsx`, `components/page-header.tsx` (`formatExercisePeriod`), `components/aviso-fonte.tsx` (`AvisoFonte`, `sourceLineProps`), `components/lei-e-fonte.tsx` (`LeiLink`) -- padrão de `receitas/page.tsx`.
- Modelo: `educacao/page.tsx` pós-29.7 e `respostaEducacao` em `lib/situacao-cidade.ts`.
- `apps/web/llms/llms.template.txt` e `llms-full.template.txt` -- só se rota ou métrica mudar (esperado: não).
- Specs: `obras/page.spec.tsx` (373 l.), `obras/view-model.spec.ts`, `obras/loader.spec.ts`, `components/obras/*.spec.tsx`, `obras-previdencia-radar-divisorias.spec.ts`, `lib/situacao-cidade.spec.ts`, `situacao-cidade-section.spec.tsx`, `app/[portalSlug]/view-model.spec.ts`, `app/[portalSlug]/loader.spec.ts`.

## Tasks & Acceptance

**Execution:**
- [ ] `lib/situacao-cidade.ts` (+ spec) -- `respostaObras` (pergunta, manchete, complemento, selo, segmentos da barra); `montarCardObras` passa a usá-lo -- paridade home x página
- [ ] componente único da barra (extraído de `situacao-cidade-section.tsx`) usado pela home e pela página; spec do componente
- [ ] `obras/loader.ts`, `obras/view-model.ts` -- frescor, `seloFonte`, `vereditos` do tema, Resposta do helper; corrigir `"0,00%"` para "—" com causa
- [ ] `obras/page.tsx` -- `PageHeader`, Resposta, 3 blocos com Fonte no formato único, `ParaFiscalizarSection`
- [ ] `components/obras/*` -- desmembrar o hero; título de bloco em pergunta; disclaimer vira item de "Para fiscalizar" com `LeiLink`; textos pelo `editor-cidadao`
- [ ] remover `components/obras-resumo-card.tsx` e seu spec (se D1 aprovada)
- [ ] `docs/glossario-cidadao.md`; `DESIGN.md`/`EXPERIENCE.md` só se mudar papel; `llms:generate` só se necessário; CHANGELOG
- [ ] Specs -- cobrir a matriz e a paridade (ano fechado, em andamento, sem `?ano`); reescrever `page.spec.tsx` por bloco, não por snapshot
- [ ] `deferred-work.md` -- registrar o que ficar fora (imagem OG; filtro por ano de obra plurianual; avanço médio que inclui concluídas; prints manuais)

**Acceptance Criteria:**
- Given `/obras` com obras, when carrega, then o primeiro `h2` é a pergunta da Resposta e manchete, selo e barra são idênticos aos do card da home (mesmo ano e portal), nos três casos de ano.
- Given obra parada, when o cidadão abre a página, then vê a contagem, o link ao mapa filtrado e o texto de indício, sem palavra de acusação.
- Given qualquer bloco, then tem pergunta no título, a Fonte no formato único (`CardRodape` + `sourceLineProps`) e, onde há lei, `LeiLink`.
- Given "Para fiscalizar", then está recolhido no fim e o link da LAI usa `LeiLink`.
- Given cidade sem nenhuma obra no ano, then a Resposta diz a causa e oferece outros anos; nada de R$ 0 ou 0,00% como fato.
- Given `?idProjeto=`, `?status=` ou `?busca=`, then modal, filtros e `#secao-mapa-obras` seguem funcionando.
- Given qualquer cidade e qualquer intervalo de anos, then nenhum título, rótulo ou aviso traz município, UF ou ano fixo.

## Decisões do Julio (2026-12-13)

D1 a D6 aprovadas como recomendadas.


- **D1 — Apagar `ObrasResumoCard` (cartão sem uso)?** Tem barra por **valor**, diferente da barra por quantidade da home; deixá-lo convida a dois sentidos para "a barra de obras". Recomendação: apagar o componente e o spec nesta story (verificado: só o próprio spec o referencia).
- **D2 — "Avanço físico médio" no bloco 3: rótulo e escopo.** Hoje o texto diz "das obras em andamento", mas a query faz a média sobre em execução, paralisadas **e concluídas** (item aberto no deferred-work), e o valor vem do cadastro, não de medição própria. Recomendação: manter o número fora da Resposta, no bloco 3, com rótulo honesto ("média do avanço informado pela Prefeitura, em obras em andamento, paradas e concluídas") e "—" quando não há medição; não mexer na query nesta story, deixar registrado. Alternativa: corrigir a média na query (fora da regra "nunca mudar queries"; exige OK explícito).
- **D3 — Eyebrow do `PageHeader`.** O cadastro do ObrasGov é uma foto da situação, não um exercício contábil; o filtro por ano pega obras cujo prazo ou medição toca aquele ano. Recomendação: `formatExercisePeriod` como nas outras páginas (consistência, mesmo seletor de ano), com a frase da Resposta dizendo "no cadastro do ObrasGov.br". Alternativa: eyebrow "Situação das obras em {ano}".
- **D4 — Obras plurianuais fora do ano.** O filtro por ano pode esconder obra parada há anos num ano sem medição (deferred-work). Recomendação: manter como está (a Resposta precisa bater com a home) e registrar o risco; revisitar numa story de dados.
- **D5 — Valor na Resposta?** Recomendação: não; a Resposta é só a barra por quantidade e a manchete. Valor previsto fica no bloco 3, dito "previsto".
- **D6 — CSV das obras.** Não existe hoje. Recomendação: não criar nesta story (nova superfície de dados); se quiser, vira story à parte com `ShowYourWorkButton variante="link"` no fim do bloco 2.

## Riscos a confirmar na implementação

- A paridade das contagens deve passar sem ajuste (mesma query), mas o **selo** depende de `vereditos` que a página não carrega hoje; se a origem do veredito for pesada ou por outro loader, reaproveitar o loader existente, nunca recalcular.
- `ano` default da home e da página vêm de funções diferentes (`loader.ts:73` x `parseObrasContext`); o teste de paridade existe para pegar divergência na virada de ano.
- `obras-interactive-section.tsx` (881 l.) e o mapa Leaflet têm specs longos; mudar só título e descrição para não quebrar o deep link.
- `obras-previdencia-radar-divisorias.spec.ts` e `page.spec.tsx` fixam títulos atuais e vão quebrar; ajustar por bloco.
- Nenhuma alteração prevista em `elt/transform`, dbt ou SQL. Se aparecer, avisar o orquestrador para rodar `make test` completo antes do merge.

## Verification

**Commands:**
- `pnpm test` e `pnpm typecheck` -- expected: verdes
- `pnpm --filter web llms:generate` -- expected: sem diferença

**Manual checks:**
- Prints antes/depois de `/obras` em Porciúncula e numa cidade sem obras no ano (390px e desktop), ano fechado, em andamento, com `?status=paralisada` e com `?idProjeto=`.

## Implementation Notes (2026-12-13)

- **Resposta compartilhada:** `respostaObras` em `lib/situacao-cidade.ts` (pergunta, manchete, complemento, selo, segmentos da barra); `montarCardObras` e a página usam o mesmo. Barra extraída para `components/obras/barra-situacao-obras.tsx`. Selo da página: `seloDeObras` em `lib/resumo-cidade.ts`, que roda `buildResumoCidade` só com o resumo de obras e devolve a linha do tema. Paridade testada (ano fechado, em andamento, só não iniciadas, e mesmo ano sem `?ano`) em `lib/situacao-cidade.spec.ts`.
- **Cliente x servidor:** `resposta` e `seloFonte` são calculados no `loader.ts` (servidor). O `view-model.ts` só repassa, porque o modal de cliente o importa e `frescor-fontes`/`situacao-cidade` puxam `@transparencia/db` (pg). Um teste em `view-model.spec.ts` impede import de valor desses módulos.
- **`editor-cidadao` (invocado):** frase-guia "quanto devem custar" (e não "quanto custam", que afirmaria um custo); aviso "O portal não mede esses números" no lugar de "não são medidos por nós"; avanço rotulado "Avanço médio informado", com o escopo na nota (em andamento, paradas e concluídas) e "—" com a causa ("Nenhuma obra tem avanço informado"); obra parada segue como indício ("motivo para perguntar, não prova de erro"). Glossário: "não iniciada", "parada", "avanço físico" e "valor previsto".
- **Removidos:** `ObrasResumoCard` e o spec (D1), `ObrasHeroSection` e o spec. `ObraMiniMapMarker` passou para `situacao-cidade-section.tsx`.
- **Ordem da lista (pedido do Julio):** `ORDEM_SITUACAO_OBRA` em `view-model.ts` define a ordem dos filtros e da lista; dentro de cada situação, maior valor primeiro; empate mantém a ordem da query; situação desconhecida vai para o fim. "Não iniciada" é a situação `cadastrada` (rótulo do selo; o filtro diz "Cadastrada"), 4ª posição.
- **Não tocado:** `packages/db`, `packages/ui`, dbt/elt, modal-dialog. `llms:generate` sem diferença.
- **Vocabulário único (review):** um nome por situação em toda a página e na home, validado pelo `editor-cidadao`. Plural (filtros, barra, KPIs): "Em andamento", "Paradas", "Concluídas", "Não iniciadas", "Canceladas". Singular (selo da obra e modal): "Em andamento", "Parada", "Concluída", "Não iniciada", "Cancelada". O banner do modal passou de "Atenção Cívica: Obra Paralisada" para "Obra parada". Ids de filtro e ordem não mudaram. Teste compara os rótulos da barra com os filtros da lista. Glossário atualizado.
- **Fronteira servidor/cliente (review):** `components/obras/fronteira-cliente-servidor.spec.ts` segue os imports de valor (relativos e `@/`) a partir de cada módulo `"use client"` de obras e falha se alcançar `@transparencia/db` ou `pg`; também lista os únicos imports de valor permitidos em `view-model.ts`. Conferido por mutação (import de `frescor-fontes` no view-model faz o teste falhar).

