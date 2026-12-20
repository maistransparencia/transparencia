---
title: 'Emendas: quanto dinheiro de emendas federais chegou à cidade?, na anatomia nova'
type: 'feature'
created: '2026-12-17'
status: 'ready-for-dev'
baseline_commit: ''
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/DESIGN.md'
  - '{project-root}/EXPERIENCE.md'
  - '{project-root}/docs/glossario-cidadao.md'
  - '{project-root}/_bmad-output/implementation-artifacts/spec-29-8-obras.md'
  - '{project-root}/_bmad-output/implementation-artifacts/spec-29-9-previdencia.md'
  - '{project-root}/_bmad-output/implementation-artifacts/spec-29-16-topo-e-resposta.md'
---

## Intent

**Problem:** `/emendas` ainda é a página antiga: `h1` "Emendas federais" com `PageEyebrow` solto, um `SectionWithHeader` com título de 13 palavras e intervalo de anos fixo no título (`intervaloDoPeriodo`), e um hero de **dois valores lado a lado** (`HeroDoisValores`, dois `stat-value-lg` fora do `AnswerBlock`). O segundo valor, "pago segundo a União", usa outro critério e outra janela (soma todos os anos de cada emenda), então o cidadão lê dois números grandes que não se comparam. Tudo (tabela longa, "quem recebeu", notas) fica no corpo, sem "Para fiscalizar". `HeroDoisValores` é a **única exceção nomeada** do teste `answer-block-unico.spec.ts`, com prazo nesta story.

**Approach:** Topo via `PageHeader`; **uma** Resposta via `AnswerBlock` ("Quanto dinheiro de emendas federais chegou à cidade?" = o recebido pela Prefeitura e pelos fundos, mesma pergunta e mesmo número do card da home); Explicação com as emendas que mais pesaram (autor visível) e quem recebeu na Prefeitura; o "pago pela União" vira explicação, nunca número grande; lista completa, busca e quem recebeu (empresas) vão para "Para fiscalizar" recolhido no fim. `HeroDoisValores` e a exceção do teste saem.

**Fora desta story:** emendas estaduais e municipais (vivem em Receitas, Saúde e Educação; ver D8); bloco compartilhado `emendas-section.tsx` (983 linhas, usado por Saúde/Educação/Receitas; a 29.12 já pôs o título em pergunta com ano); card "Emendas federais" da home (só ganha a mesma função de Resposta, sem mudança visual); ranking de parlamentares; dbt/seed/`packages/db` (ver D12).

## Boundaries & Constraints

**Always:**
- Nome do parlamentar **continua visível** (decisão da Epic 28, memória "Exibir nome do parlamentar"): autor da emenda aparece nas linhas das emendas federais. Não reintroduzir guarda. **Indício, não acusação**: emenda é recurso legal; a tela mostra de onde veio e para onde foi, não julga. Sem ranking nem destaque de nome na Resposta.
- Regra 23: sem município, UF ou ano fixo (título, texto, teste); o intervalo `(anoMin–anoMax)` sai do título (o exercício vem do eyebrow). Teste de contra-exemplo: outro estado, histórico de 2017 a 2027.
- Regra 27: toda pergunta em linguagem comum, a régua vem junto do número; dado derivado diz que é derivado (variação sobre o ano anterior é cálculo do portal; o "pago" da União é outro critério).
- Regras 9 e 10 (nomes por extenso, códigos em snake_case); código técnico novo e testes em inglês, domínio fiscal e UI em português.
- Regras 12, 20, 25 (`.claude/rules/`): toda lei citada com `LeiLink` e link oficial, texto oficial conferido; sem `slate-*`/`gray-*`; elemento nu primeiro.
- Fronteira cliente/servidor: `emendas-federais-table.tsx` e `quem-recebeu-emendas-table.tsx` são `"use client"`. Os módulos cliente só importam **tipos** do view-model (`import type`); a Resposta e a variação sobre o ano anterior são calculadas no loader (servidor) e só repassadas. `fronteira-cliente-servidor.spec.ts` cobre.
- Anatomia: Topo, Resposta (`AnswerBlock`), Explicação (blocos em pergunta, sete passos, Fonte em formato único `CardRodape`/`sourceLineProps`), "Para fiscalizar" recolhido no fim. Tudo aberto, sem paywall.
- Segurança: banco local 5544 só leitura, efêmero (5545) para testes. **Nunca** `make db/test/build`, `elt/extract`, produção. Sem push, sem PR.
- Skills de verdade na implementação: `editor-cidadao` (todo texto novo e as frases do rascunho abaixo, que **não** passaram por skill nesta rodada), `contador-publico` (régua, "recebido" x "pago", janela por ano de pagamento), `jurista-fiscal` (LeiLink/STF). Sem advogado/contador humano: risco aceito em `deferred-work.md`.

**Never:** dois `stat-value-lg` na página; somar ou subtrair recebido e pago; mostrar "R$ 0" onde falta dado (usar "—" com a causa); ranking de parlamentares; novo mockup/artifact sem pedido do orquestrador.

## Inventário de `/emendas` hoje (só leitura)

- **Rota:** `app/[portalSlug]/emendas/{page,loader,view-model,fixtures}.ts(x)`; `generateMetadata` ("Emendas federais"); **sem `opengraph-image`** (usa o padrão do portal). `?ano` = ano do **pagamento** (padrão: ano corrente, via `parseLicitacoesContext`). Sem emendas no ano mas com em outros: renderiza "—"; sem nenhuma: `redirect` para a cidade; consulta falhou: `SecaoIndisponivel`.
- **Só federais.** Estaduais e municipais **não** existem em `/emendas`: o bloco estadual (`emendas-estaduais-bloco.tsx`) e o cadastro municipal (`emendas-section.tsx`, `emendas-card.tsx`, `fontes-emendas.tsx`) aparecem em Receitas, Saúde (`#emendas`, "Emendas parlamentares destinadas à Saúde em {ano}") e Educação. A 29.12 já converteu o título compartilhado em pergunta; nada a fazer neles aqui.
- **Blocos atuais:** (1) `HeroDoisValores` (recebido; pago da União); nota "critérios diferentes"; (2) `AlertBox` de conferência com a Prefeitura; (3) "Quem recebeu na Prefeitura" (`DenseTable` de entes); (4) "Emendas" (`EmendasFederaisTable`, client, busca, linha expansível com convênios e quem recebeu); (5) `DetalhesRecolhiveis` (por que não batem; pago a empresas); (6) `CardRodape` com fonte CGU e `dataArquivo`.
- **Queries (`@transparencia/db`):** `getEmendasFederais({portalSlug, ano?, codigoFuncao?})` (totais `recebidoFavorecido`, `pagoEmenda`, `recebidoOutrosFavorecidos`, `quantidadeChegou`, `quantidadeEmendas`; `periodo`, `dataArquivo`, `avisoConferencia`, `notaConciliacao`, `rotulos`; ordem `ano_emenda desc, codigo_emenda`) e `getEmendasFederaisFavorecidos`. Marts `fct_emendas_federais`, `_favorecido`, `_instrumento` (sem alteração).
- **Consumidores do mesmo dado:** card "Emendas federais" da home (`lib/situacao-cidade.ts` `montarCardEmendas`, pergunta `PERGUNTA_EMENDAS`, `emendasResumo`); `lib/resumo-cidade.ts` (âncora `#emendas-federais`); sidebar (item "Emendas" só em cidade sem portal municipal, `packages/ui/src/components/sidebar.tsx:469`; nas demais, a entrada é o card da home).
- **llms:** `apps/web/llms/llms.template.txt` l. 42 (rota) e `llms-full.template.txt` §1.7.1.2 (l. 367-381; "Recebido e pago da União", "Autor e finalidade só aparecem com a execução"); l. 457 (OG da Saúde, não muda). Regerar com `pnpm --filter web llms:generate`; nunca editar `public/llms*.txt`.
- **`HeroDoisValores`:** só `emendas-federais-section.tsx` o usa. Só o `answer-block-unico.spec.ts` o cita (constante `EXCECOES_JUSTIFICADAS`).

## I/O & Edge-Case Matrix

| Cenário | Estado | Esperado |
|---|---|---|
| Ano fechado, com recebido | `recebidoFavorecido > 0` | Resposta com o valor, "em N emendas", régua do ano anterior se houver |
| Ano em andamento | `isCurrentYear` | eyebrow "(parcial, {período})"; régua diz que o ano anterior é inteiro |
| Sem `?ano` | ano corrente (parser) | mesmo ano do seletor; teste cobre fechado, andamento, sem `?ano` |
| Emenda paga, nada recebido pela Prefeitura | `quantidadeChegou = 0`, `quantidadeEmendas > 0` | valor "—", medida "Nenhuma emenda aparece como recebida pela Prefeitura ou por um fundo municipal."; pago da União só em texto |
| Nenhuma emenda paga no ano, há em outros | `quantidadeEmendas = 0` | valor "—" e "Nenhuma emenda federal foi paga à cidade em {ano}"; sem blocos vazios, sem "Para fiscalizar" |
| Nenhuma emenda em nenhum ano | — | `redirect` para a cidade (comportamento atual preservado) |
| Consulta falhou | `emendas = null` | `SecaoIndisponivel` (preservado) |
| Ano anterior sem emenda ou consulta falhou | — | só o valor; sem régua, sem "R$ 0" |
| `avisoConferencia` presente | portal não comparou com a Prefeitura | nota da Resposta (afeta a leitura do número) |
| Sem favorecidos (consulta falhou) | `favorecidos = null` | bloco "quem recebeu" some; lista sem expansão de empresas, com aviso curto |
| Cidade sem portal municipal | `semProvedor` | mesma anatomia; lede diz que os dados vêm da União |

## Code Map

- `lib/situacao-cidade.ts` (+ spec): `respostaEmendas(...)` (pergunta, manchete, medida, régua do ano anterior) como `respostaObras`; `montarCardEmendas` passa a usar a mesma função (um cálculo, home e página). Teste de paridade home x página no mesmo ano e portal.
- `emendas/loader.ts`: ano anterior (`loadEmendasCached({ano: ano-1})`, falha vira `null`), `seloFonte`/frescor, `resposta` calculada no servidor, `isCurrentYear`/`partialPeriod` (como `obras/loader.ts`).
- `emendas/view-model.ts`: repassa `resposta`; as 5 maiores por `recebidoFavorecido` (ordenação de exibição sobre a lista já carregada; sem conta nova); `quantidadeEmendas` por extenso.
- `emendas/page.tsx`: `PageHeader` (título "Emendas federais", lede, `AvisoFonte`) + `EmendasResposta` + blocos da Explicação + `ParaFiscalizarSection`.
- Componentes novos em `apps/web/components/emendas/`: `emendas-resposta.tsx`, `emendas-maiores-section.tsx` (5 maiores, `row-list`), reuso de `quem-recebeu` (entes) e `EmendasFederaisTable` (agora dentro de "Para fiscalizar"). `emendas-federais-section.tsx` é desmembrado e removido ou reduzido ao que sobra.
- **Remoções:** `components/hero-dois-valores.tsx`; em `answer-block-unico.spec.ts`, a constante `EXCECOES_JUSTIFICADAS`, o comentário e o terceiro teste ("lista de exceções só tem arquivos que ainda usam"), que passa a afirmar `EXCECOES = []` ou some; ajustar o 1º teste.
- `docs/glossario-cidadao.md`: "recebido", "pago pela União", "emenda de repasse direto".
- `llms.template.txt` l. 42; `llms-full.template.txt` §1.7.1.2; `pnpm --filter web llms:generate`.

## Tasks & Acceptance

**Execution:**
- [ ] `lib/situacao-cidade.ts` -- `respostaEmendas` com os estados da matriz; `montarCardEmendas` consome; spec de ano fechado, andamento, sem `?ano`, sem recebido, ano anterior ausente; paridade home x página
- [ ] `emendas/loader.ts`, `view-model.ts` -- ano anterior, frescor, `resposta` no servidor; teste de fronteira (nenhum módulo `"use client"` importa o view-model por valor)
- [ ] `EmendasResposta` (`AnswerBlock`, sem selo, `valueTone="brand"`, `gauge` ausente) + `PageHeader` + `AvisoFonte`; eyebrow `formatExercisePeriod`
- [ ] Explicação: "Quais emendas pesaram mais?" (5 maiores, autor visível, link "Ver todas" para o "Para fiscalizar" aberto por hash) e "Quem recebeu na Prefeitura?"; "O que a União registra como pago?" em texto
- [ ] `ParaFiscalizarSection`: tabela completa com busca, expansão, empresas e entidades, nota de critérios; `DetalhesRecolhiveis` incorporado
- [ ] Remover `HeroDoisValores` e a exceção do teste; `grep` sem sobra
- [ ] Textos pelo `editor-cidadao` (invocado), régua pelo `contador-publico` (invocado), STF/lei pelo `jurista-fiscal` (invocado) e glossário
- [ ] `llms` pelos modelos + `llms:generate`; CHANGELOG pelo skill `changelog-transparencia`
- [ ] Specs: `page.spec.tsx` (ordem dos blocos, um único `stat-value-lg`, `h1` único, "Para fiscalizar" no fim e recolhido), `view-model.spec.ts`, specs dos componentes novos, estados vazios

**Acceptance Criteria:**
- **Given** uma cidade com emendas federais no ano, **When** abro `/emendas`, **Then** vejo `PageHeader`, **uma** Resposta com a pergunta "Quanto dinheiro de emendas federais chegou à cidade?", o valor recebido, "em N emendas", a régua do ano anterior (quando existe) e a Fonte (CGU, com "dados de {data}"), nessa ordem.
- **And** o "pago pela União" nunca aparece como número grande nem somado ao recebido; a explicação diz que é outro critério e que pode ser R$ 0,00 mesmo com dinheiro recebido.
- **And** o nome do autor da emenda continua visível nas linhas das emendas federais, com texto neutro quando a fonte não o traz (tipo da emenda), sem verbo de acusação e sem ranking.
- **And** lista completa, busca, convênios e favorecidos ficam em "Para fiscalizar" recolhido no fim, com `h2` próprio em pergunta; `?ano` e âncoras antigas (`#emendas-federais`) continuam levando ao bloco certo.
- **And** o título não carrega intervalo de anos; outro estado e histórico 2017-2027 funcionam (teste).
- **And** `HeroDoisValores` não existe mais, a exceção sai de `answer-block-unico.spec.ts` e o teste passa com **um** `stat-value-lg` por página, dentro do `AnswerBlock`.
- **And** home e página mostram o mesmo número no mesmo ano e portal.
- **And** estados vazios da matriz sem "R$ 0", sem bloco vazio, sem espaço reservado.
- **And** `llms` regerado só nas linhas de `/emendas`; `pnpm test`, `pnpm typecheck` e `pnpm --filter @transparencia/db test` (banco 5545) verdes.

## Decisões para o Julio (com recomendação)

- **D1: O que a Resposta responde.** Recomendação: "Quanto dinheiro de emendas federais chegou à cidade?", valor = recebido pela Prefeitura e pelos fundos (`recebidoFavorecido`, por data de pagamento, no ano do seletor), medida "em N emendas". É a mesma pergunta e o mesmo número do card da home (um cálculo, `respostaEmendas`). Alternativa: "A União já pagou as emendas?" (valor `pagoEmenda`), rejeitada: soma todos os anos de cada emenda e pode ser R$ 0,00 com dinheiro recebido.
- **D2: Régua que vem junto.** Recomendação: o ano anterior ("Em {ano anterior} chegaram R$ Y", ano em andamento diz que o ano anterior é inteiro), sem limite legal, sem meta, sem selo. Não há régua legal para emenda; a comparação diz se foi mais ou menos, sem julgar. Alternativa rejeitada: parte da receita total (mistura bases e vira dado derivado entre fontes). Ano anterior ausente: só o valor.
- **D3: Destino do "pago pela União".** Recomendação: sai do hero e vira texto na Explicação ("o que a União registra como pago", outro critério, não se soma), com o valor em `fmtCurrency` normal, não em destaque. Quando zero: "A União ainda não registrou pagamento nas emendas da lista." Alternativa: segundo `AnswerBlock` (rejeitada: dois `stat-value-lg` e a regra de um por página).
- **D4: Explicação e "Para fiscalizar".** Recomendação: Explicação = "Quais emendas pesaram mais?" (5 maiores recebidas, autor visível, finalidade, tipo, valor) e "Quem recebeu na Prefeitura?" (poucos entes, tabela pequena). "Para fiscalizar" = tabela completa com busca, expansão (convênios, empresas e entidades, sem nome de pessoa física), nota de critérios e aviso de conferência detalhado. O aviso "o portal não conseguiu comparar" vira nota da Resposta (afeta a leitura do número). Alternativa: tudo em "Para fiscalizar" menos a Resposta (o cidadão perde "quais emendas" sem clicar).
- **D5: Parlamentar visível e linguagem.** Recomendação: autor aparece nas linhas (5 maiores e tabela), rotulado "Autor da emenda", sem destaque tipográfico, sem ranking "quem mais mandou", sem adjetivo; ausência explicada pelo tipo (individual sem execução, comissão, bancada, relator com o link do STF, como hoje). Nota: "Emenda é recurso previsto em lei. O portal mostra para onde o dinheiro foi; quem quiser conferir, pode perguntar à Prefeitura." Texto final pelo `editor-cidadao`; a nota sobre relator pelo `jurista-fiscal` (hoje cita julgamento de 2022 com notícia do STF; conferir texto oficial e se vale `LeiLink` ou link de notícia).
- **D6: Remover `HeroDoisValores`.** Recomendação: sim, apagar o arquivo, a exceção e o terceiro teste de `answer-block-unico.spec.ts` (viraria teste sobre lista vazia). É o prazo nomeado.
- **D7: Blocos compartilhados de Saúde/Educação/Receitas.** Recomendação: **nenhuma mudança** em `emendas-section.tsx`, `emendas-card.tsx`, `emendas-estaduais-bloco.tsx`; a 29.12 já fechou o título. Só rodar a suíte para garantir que nada importa o hero removido.
- **D8: Escopo: só federais?** Recomendação: sim. `/emendas` hoje só tem federais; estaduais e municipais já têm casa nas páginas de tema. O `h1` segue "Emendas federais". Alternativa: reunir federais, estaduais e municipais numa página única "Emendas" (story própria; exige query e mart novos e decisão de Resposta somada, que mistura régua).
- **D9: Título, eyebrow e metadata.** Recomendação: `h1` "Emendas federais", eyebrow `formatExercisePeriod` dentro da Resposta (como Obras), lede "Quanto dinheiro de emendas federais chegou à cidade, e de quem foi a emenda, segundo o Portal da Transparência da União." Sem intervalo de anos no título.
- **D10: Seletor de ano.** Recomendação: usa o do sidebar/header (memória "seletor de ano fora do conteúdo"); nada novo no corpo. O ano é o do pagamento, dito na medida ("pagas em {ano}").
- **D11: OG.** Recomendação: **sem `opengraph-image` novo** (a página não tem hoje, o padrão do portal serve); não é critério da Epic. `llms` pelos modelos (rota l. 42 e §1.7.1.2). Alternativa: criar OG de Emendas (story própria; precisa de mockup).
- **D12: Escopo técnico (dbt/seed/`packages/db`).** Recomendação: **não toca dbt, seed nem `packages/db`.** Reuso de `getEmendasFederais` chamado também para o ano anterior (cache existente); ordenação das 5 maiores é de exibição. Verificação: `pnpm test` (web, ui), `pnpm typecheck`, specs do db (`pnpm --filter @transparencia/db test`, banco 5545) e `llms:generate`; **sem `make test`**. Se alguém empurrar a ordenação ou a variação para o db, vira mudança de query (sem dbt) e o orquestrador decide.
- **D13: Mockup da Sally.** Recomendação: **não precisa.** A Resposta usa o `AnswerBlock` existente (valor, medida, achado, notas, Fonte) e o resto são `row-list`, tabela e `ParaFiscalizarSection`. Se o Julio quiser ver o topo antes, o orquestrador pede.

## Riscos a confirmar na implementação

- `emendas-federais-table.tsx` e `quem-recebeu-emendas-table.tsx` são `"use client"`: mover a tabela para dentro de `ParaFiscalizarSection` não pode fazê-los importar o view-model por valor; teste de fronteira antes de mover.
- "Ver todas" precisa abrir o "Para fiscalizar" por hash; se `ParaFiscalizarSection` não abrir por hash, a correção é nela (afeta páginas já mescladas; ver risco igual na 29.9).
- Régua do ano anterior: `recebidoFavorecido` é por data de pagamento do favorecido; comparar anos é válido, mas o ano corrente é parcial e o arquivo da União tem `dataArquivo`; o `contador-publico` confirma o texto da comparação e o caso "nenhuma emenda paga no ano anterior".
- `page.spec.tsx` (262 linhas), `view-model.spec.ts` e `fixtures.ts` fixam o hero e o título antigos: vão quebrar; ajustar por bloco.
- A âncora `#emendas-federais` (home, `resumo-cidade.ts`) deve continuar existindo (o `id` passa à Resposta ou ao primeiro bloco); `emendas-federais-section.spec` e links do Radar a conferem.
- Nome do parlamentar: qualquer edição na tabela não pode reintroduzir a guarda removida na 28.8; o spec existente `emendas-federais-autor.spec.ts` (db) e o de componente cobrem o autor visível.
- Sem advogado/contador humano: registrar em `deferred-work.md` o risco aceito da régua do ano anterior e do texto sobre relator.

## Verification

**Commands:**
- `pnpm test` e `pnpm typecheck` -- expected: verdes
- `pnpm --filter @transparencia/db test` (banco 5545, nunca 5544) -- expected: verde, sem alteração
- `pnpm --filter web llms:generate` -- expected: diferença só na rota `/emendas`
- `grep -rn "HeroDoisValores\|hero-dois-valores" apps packages` -- expected: nenhuma ocorrência

**Manual checks:**
- Prints antes/depois de `/emendas` (ano fechado, em andamento, sem emenda no ano, sem recebido, cidade sem portal; 390px e desktop); abrir `#emendas-federais` pelo link da home; busca e expansão da tabela dentro de "Para fiscalizar".

## Desvios na implementação

- **Aviso de conferência só na Resposta:** o D4 pedia o aviso detalhado também em "Para fiscalizar"; ficou só como nota da Resposta (`emendas-resposta.tsx`), porque afeta a leitura do número e repeti-lo na mesma página diz a mesma coisa duas vezes. "Para fiscalizar" mantém "Por que os números não batem" e a nota de conciliação.
- **Link do relator:** aponta para o acórdão da ADPF 854 na base do Senado, com o rótulo "acórdão da ADPF 854" (a notícia do STF devolve 403 a leitores automáticos).
- **Contagem de emendas:** a Resposta conta as emendas com dinheiro recebido (M) e a lista, todas as pagas no ano (N). Quando M é diferente de N, os textos da lista dizem "M delas com dinheiro recebido em {ano}"; quando são iguais, o texto é simples.
- **Fonte em cada bloco:** igual ao padrão de Obras e Previdência (a linha de Fonte se repete em cada bloco, além da Resposta).
- **Loader:** o ano anterior e a frescura da fonte só são buscados quando a página passa o contexto (`isCurrentYear` vindo de `parseLicitacoesContext`); a home não paga a consulta extra.
