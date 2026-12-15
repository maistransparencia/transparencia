---
title: 'Farmácia SUS e Radar Cívico: abrir como as outras páginas, sem prometer estoque e sem acusar'
type: 'feature'
created: '2026-12-14'
status: 'ready-for-dev'
baseline_commit: ''
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/DESIGN.md'
  - '{project-root}/EXPERIENCE.md'
  - '{project-root}/docs/glossario-cidadao.md'
  - '{project-root}/_bmad-output/implementation-artifacts/spec-29-16-topo-e-resposta.md'
  - '{project-root}/_bmad-output/implementation-artifacts/spec-29-12-saude-e-home-ajustes-finais.md'
  - '{project-root}/_bmad-output/implementation-artifacts/spec-29-9-previdencia.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:**

- **`/farmacia`** (`page.tsx`, 166 l.) abre com `FarmaciaCabecalho`: `h1` e frase soltos, selo de atualização (`FarmaciaSeloTransparencia`), campo de busca (`FarmaciaBuscaDestaque`) e, sem busca, três indicadores (`FarmaciaIndicadores`). Não há `PageHeader`, `AnswerBlock`, `AvisoFonte` nem `ParaFiscalizarSection`; a fonte fica no fim, num formato próprio (`FarmaciaFonteDados`, `SectionHeader "Fonte dos dados"`). Os títulos de bloco não são perguntas ("Remédios essenciais", "Procurar por letra", "Fonte dos dados"). O texto da fonte diz que "cada unidade envia ao Ministério da Saúde" a lista do **Hórus**, que o Ministério encerra por volta de **15/12/2026** (memória `horus-substituido-por-esus-af`): amanhã. `FONTES_OFICIAIS.bnafar.nome = "BNAFAR/Hórus"` é compartilhado com a home e a Saúde.
- **`/radar`** (`page.tsx`, 143 l.) abre com `h1` "Radar Cívico Municipal" e lead, depois **uma seção por exercício**, de todos os anos, cada uma com a grade completa de `RadarAnomaliaCard`. Não há Resposta, `PageHeader`, Fonte nem "Para fiscalizar"; a página responde "o que existe", não "o que merece atenção agora". A linguagem tem resíduos que o dado não sustenta (levantamento abaixo): "Plena Conformidade Histórica", "Retenção de Contribuição Patronal", "Desidratação do Patrimônio", "Extrapolação do Limite", "queima", "rombos de caixa", CTAs "Auditar…" e o texto de WhatsApp "audite as contas". Sem alerta, a página diz que as contas estão "em plena conformidade", o que o Radar não prova.

**Approach:** Anatomia da Epic 29 nas duas páginas, sem SQL, dbt nem `packages/db`.

- **Farmácia:** `PageHeader`; Resposta = `AnswerBlock` com a pergunta da home ("Tem remédio no posto de saúde?", constante única em `lib/situacao-cidade.ts`), a **busca como elemento principal** e, como número, as **unidades que informaram estoque** (D1); Explicação em blocos com título em pergunta; "Para fiscalizar" recolhido com o índice A–Z, os lotes a vencer e a planilha de estoque. A tela só diz o que a lista mostra; nunca promete que o remédio está na prateleira, nem que a falta na lista prova falta de remédio.
- **Radar:** `PageHeader`; Resposta = contagem de avisos do exercício por gravidade, com a régua do ano anterior (D2); Explicação = os avisos do ano em linhas (mesmo padrão da home); "Para fiscalizar" = avisos dos anos anteriores e "Como o Radar decide avisar". A linguagem passa por um **vocabulário único e não acusatório**, fixado por teste de varredura (D4). Resposta e home leem o mesmo helper em `lib/situacao-cidade.ts`.

## Boundaries & Constraints

**Always:**

- **Um `stat-value-lg` por página, dono único `AnswerBlock`** (`components/answer-block-unico.spec.ts`; só `hero-dois-valores.tsx` é exceção, a 29.10 remove). Nenhuma das duas páginas escreve `stat-value-lg`. Se faltar um encaixe para a busca, muda-se `packages/ui/src/components/answer-block.tsx` (slot novo, D1), nunca se cria um segundo dono.
- **Farmácia, pergunta e número:** h2 da Resposta = constante da home (hoje `PERGUNTA_SAUDE = "Tem remédio no posto de saúde?"`), exportada de `lib/situacao-cidade.ts` e usada pela página e por `montarCardRemedios`, com teste de igualdade (um vocabulário por conceito). **Sem "hoje"** na pergunta: a lista pode ter dias; o eyebrow da Resposta mostra a data da lista ("Lista de estoque de {data}", `fmtDate(dataAtualizacao)`).
- **Farmácia, estados da Resposta** (função `respostaFarmacia` em `lib/situacao-cidade.ts`, com teste):
  (a) `conforme`, sem busca: número = unidades que informaram (`totalUnidadesAtivas`), medida "unidades informaram a lista de estoque mais recente"; o campo de busca é o centro do bloco.
  (b) `conforme`, com busca de 2+ letras: número = unidades em que “{q}” aparece na lista; medida "aparecem com “{q}” na lista de estoque"; se zero, o valor é a **palavra** "Nenhuma", medida "unidade trouxe “{q}” na lista de estoque. Isso não prova que falta: a unidade pode não ter informado". Nunca "0" como fato (padrão da 29.9).
  (c) `conforme`, busca com 1 letra: mantém o aviso "Digite pelo menos 2 letras" dentro do bloco, sem resultado.
  (d) `apagao` (cidade com farmácia SUS, sem estoque divulgado recentemente): valor "—", medida "A lista de estoque desta cidade não foi atualizada desde {data}", sem busca (nada a buscar) e com a explicação do bloco "Por que não vemos o estoque?" (ver abaixo).
  (e) `indisponivel` por `foraDaBaseNacional`: valor "—", causa dita (`TEXTO_FARMACIA_FORA_DA_BASE`), sem busca; sem nada que insinue falta.
  (f) `indisponivel` por falha passageira: valor "—", "As informações sobre o estoque não estão disponíveis no momento", sem busca.
  (g) `sem_unidade_municipal`: valor "—", "A Prefeitura não informa o estoque das unidades por esta fonte" (texto atual, revisado), sem busca.
- **Farmácia, nunca prometer estoque:** nenhum texto, rótulo, `aria-label` ou llms diz "tem", "disponível" ou "em estoque" sem "na lista de estoque" ou "segundo a lista enviada". Cartão de resultado traz "Confirme com a unidade antes de ir" e telefone. O campo "quantidade" é rotulado "quantidade informada".
- **Farmácia, fonte e o fim do Hórus:** a Resposta e o `AvisoFonte` citam "BNAFAR (estoque enviado ao Ministério da Saúde)" e **não** nomeiam o Hórus nem afirmam por qual sistema a unidade envia. `FONTES_OFICIAIS.bnafar.nome` passa a "BNAFAR (Ministério da Saúde)" (muda também a home e a Saúde: ajustar os specs que fixam "BNAFAR/Hórus"). Se vários municípios sumirem de vez, quem decide é a leitura de dados, não a tela: a tela não acusa a cidade de "não divulgar" quando a causa pode ser a troca de sistema (D3).
- **Farmácia, banner de "apagão"** (`FarmaciaSusSentinelaBanner`, `requerimento`, `textoWhatsApp`): vira o bloco "Por que não vemos o estoque?" com texto neutro ("A última lista é de {data}. Pode ser que a unidade não tenha enviado ou que a fonte tenha mudado"), **sem "descumprimento"**. O requerimento e o texto de WhatsApp (Lei 14.654/2023) ficam como ação cidadã **opcional**, redigidos pelo `jurista-fiscal`, sem afirmar infração. Âncora do requerimento preservada.
- **Radar, pergunta única da Resposta (D2):** "O que merece um olhar mais atento nas contas da Prefeitura em {ano}?" (`tituloDoExercicio`/`pickTense`, sem ano fixo). Número = total de avisos do exercício ("3 avisos"); medida "valores que fugiram do padrão da própria cidade ao longo dos anos"; barra segmentada por gravidade (`BarraSegmentada`, legenda numérica e `aria-label` em português: "Atenção especial", "Atenção", "Acompanhamento"); régua = "Em {ano-1}, foram {n}" **só quando** há análise do ano anterior (sem dado, sem régua). `valueTone="ink"`: **sem selo e sem veredito**; mais avisos não significa gestão pior (o Radar compara a cidade com o próprio histórico), e a nota de leitura diz isso.
- **Radar, estados da Resposta** (`respostaRadar` em `lib/situacao-cidade.ts`, com teste): (a) com avisos; (b) **sem avisos no ano**: valor "Nenhum aviso", medida "O Radar não encontrou valor fora do padrão da cidade em {ano}", nota "Isso não garante que as contas estão corretas: o Radar só compara com o histórico em {n} temas" (n = quantidade de tipos monitorados, vinda do loader, nunca literal); **proibido** "conformidade", "em ordem", "sem irregularidades"; (c) cidade **sem portal municipal**: valor "—", causa dita (texto atual do `AlertBox`, que é preservado e com links), sem "nenhum aviso"; (d) exercício em andamento: eyebrow `formatExercisePeriod` com "parcial, até {período}", mesma Resposta; (e) ano sem análise (sem linha no ano): "—", "O Radar ainda não analisou {ano}".
- **Radar, `?ano`:** a página passa a respeitar `?ano` como as outras (default = exercício corrente; seletor do sidebar/header, **sem seletor duplicado**, memória `feedback-seletor-de-ano-fora-do-conteudo`). Os anos anteriores deixam de ocupar o corpo e vão a "Para fiscalizar". `/radar` sem parâmetro continua válido (links da home, newsletter e social).
- **Radar, vocabulário único e não acusatório (D4):** um conceito, uma palavra. Na tela: **"aviso"** (não "alerta", "anomalia", "ocorrência", "desvio"); "indício a conferir"; "fora do padrão da própria cidade". `alerta` e `tipoAnomalia` seguem como nome **técnico** em código, API (`/api/[portalSlug]/radar/count`) e llms, que não chegam à tela. Proibido na tela, no WhatsApp, no OG, na newsletter e no social (varredura em teste novo, `radar-linguagem-nao-acusatoria.spec.ts`): fraude, irregular(idade), desvio, rombo, explosão, queima, desidratação, inadimplência, retenção (de contribuição), extrapolação, descumprimento, "plena conformidade", "audite", "auditar", "exigido" e "deveria". Lista final fixada pelo `jurista-fiscal` e pelo `editor-cidadao`; a varredura cobre `lib/radar-civico-narrative.ts`, `getCardTitulo`/`getCardCtaLabel`/`getBadgeMetodologia`/`buildWhatsAppShareUrl` em `app/[portalSlug]/view-model.tsx`, `radar/view-model.ts`, `radar-civico-feed.tsx`, `radar-anomalia-card.tsx`, `lib/radar-digest.ts`, `lib/social-publisher.ts` e o OG.
- **Radar, levantamento das afirmações que o dado não prova** (texto atual, no código; cada item vai ao `jurista-fiscal`/`contador-publico` na implementação e a decisão fica em Implementation Notes):

| Onde | Texto atual | Problema | Direção |
|---|---|---|---|
| `retencao_patronal_rpps` (narrativa e título "Retenção de Contribuição Patronal") | "liquidadas e **não repassadas tempestivamente**" | afirma atraso; "retenção" sugere apropriação | "Repasse patronal a conferir"; "R$ X liquidados que ainda não aparecem como pagos ao instituto: indício a conferir (o pagamento pode ocorrer depois)", como já foi feito no aporte |
| `desidratacao_patrimonio_rpps` (título, narrativa) | "Desidratação", "retração", "**ritmo de queima**", "horizonte de sustentabilidade" | projeção sem avaliação atuarial; 29.9 já decidiu que queda "não prova erro" | "Patrimônio do instituto caiu {x}% em três anos"; sem projeção em anos; nota: queda é normal em instituto maduro |
| `despesa_pessoal_limite_lrf` (título "Extrapolação do Limite", badge "Teto LRF (54%)") | "Extrapolação" | afirma descumprimento; o texto interno já diz "pode ter sido ultrapassado" | "Gasto com pessoal acima do limite da LRF: a conferir"; badge sem número fixo, derivado do dado; `LeiLink` |
| `opacidade_gastos_genericos` (título, narrativa, badge "Quota de Alerta (30%)") | "Elevada Opacidade", "superando o **limite prudencial de 30% estabelecido para a transparência pública**" | o 30% é critério do Radar, não de lei (**a confirmar**); "opacidade" acusa | "Muitas despesas em itens genéricos"; dizer que 30% é o parâmetro do Radar, não lei |
| `dependencia_transferencias` (narrativa, badge "Art. 11 da LRF") | "inferior ao parâmetro referencial de 10% **preconizado pelo Art. 11**" | não conheço parâmetro de 10% no art. 11 da LRF (trata de instituir e arrecadar tributos); **a confirmar** | "Pouca receita própria"; parâmetro do Radar, sem atribuir à lei; citar o art. 11 só se o jurista confirmar |
| `inconsistencia_vinculo_pessoal` ("Inconsistência", "exigindo harmonização com base no Art. 37") | "Inconsistência", "exigindo" | afirma erro e obrigação | "Vínculos cadastrados de forma diferente da função" (glossário: "Vínculo reclassificado"); sem "exigindo" |
| `rombo_caixa` (narrativa; empty state "rombos de caixa") | "rombos" no texto vazio | afirma rombo | "Pouco dinheiro livre em caixa" |
| `explosao_comissionados` (empty state "explosões") | idem | idem | "Mais cargos comissionados que o habitual" |
| `getCardCtaLabel` | "Auditar…", "Fiscalizar…", "Examinar…", "Explorar…" | linguagem de auditor | "Ver os cargos", "Ver o saldo em caixa", "Ver as despesas de {função}" |
| `buildWhatsAppShareUrl` | "Confira os dados oficiais e **audite as contas**" | idem | "Veja os dados oficiais:" |
| empty states (`radar/view-model.ts`, home `view-model.tsx:600`, `radar-civico-feed.tsx`) | "Plena Conformidade Histórica", "dentro dos parâmetros", "Nenhuma anomalia fiscal" | **ausência de aviso não prova conformidade** | "Nenhum aviso em {ano}", nota de limite do método |
| `radarCivicoFeed.description` e `SectionHeader` da home | "Detecção estatística de **desvios**" | desvio | "Valores que fugiram do padrão da própria cidade" |
| OG (`radar/opengraph-image.tsx`) | badge "🚨 Alerta Crítico" | selo de alarme; **a página já tem OG**, então só os rótulos acompanham a página | "Atenção especial" sem emoji de sirene |
| `DIMENSAO_NOMES` | "Gastos Genéricos (.99)", "Aporte Atuarial (RPPS)" | jargão contábil sem explicação | glossário; sigla com explicação ao lado |

  Todos esses textos são **compartilhados** com a home (feed), a newsletter (`radar-digest.ts`), o social publisher e o WhatsApp: mudá-los muda os quatro, por isso cada troca tem teste de paridade (abaixo).
- **Radar, estrutura:**
  - **Topo:** `PageHeader` (`h1` "Radar Cívico"; frase-guia "O que merece um olhar mais atento nas contas de {cidade}? Cada aviso é um indício para você conferir, não uma acusação"; eyebrow `formatExercisePeriod`; `AvisoFonte` com `loadSourceFreshnessOrEmpty`, como `receitas/loader.ts:147`).
  - **Resposta:** `AnswerBlock` (acima). Fonte na linha do bloco (`CardRodape`): "Radar Cívico: comparação com o histórico da cidade" mais as fontes dos temas (`FONTES_OFICIAIS` dos temas com aviso no ano; sem literal).
  - **Explicação:** "Quais avisos apareceram em {ano}?": linhas por aviso (nível, título, uma frase, valor observado x esperado, "Ver nos dados" como **link**), mesmo componente de linha da home (`RadarLinha`, hoje privado em `radar-civico-feed.tsx`: extrair para componente compartilhado, **a mesma linha nas duas telas**). Compartilhar no WhatsApp fica por aviso. "Ver detalhes" recolhido por aviso abre o painel Observado x Esperado x Variação e a base legal (o conteúdo de `RadarAnomaliaCard`; o cartão deixa de ser a visão principal).
  - **Para fiscalizar** (`ParaFiscalizarSection`, recolhido, no fim): (i) "Quais avisos apareceram em anos anteriores?" um item por exercício (`id="ano-{ano}"`, preservado), com resumo numérico ("{n} avisos: {x} de atenção especial"); (ii) "Como o Radar decide o que avisar?" (compara o valor do ano com a média histórica da própria cidade; quais temas monitora; o que não faz: não audita, não prova irregularidade); `LeiLink` onde há lei (regra 20), sem número de limite que o jurista não confirmar.
- **Radar, âncoras e links que chegam ou saem:**
  - **Chegam em `/radar`:** home ("Ver todos os anos →" vira "Ver todos os avisos"), sidebar (`radarAlertCount`: hoje conta só críticos, ver D5), newsletter (`lib/radar-digest.ts`, `bin/dispatch-digest.ts`), social (`lib/social-publisher.ts`), webhook de ingestão, llms, OG. Todos usam `/radar` sem parâmetro obrigatório: **a rota e os caminhos não mudam**.
  - **Saem de `/radar`** (`lib/radar-url.ts`, `buildAlertaUrl`): `/despesas#gastos-genericos`, `/pessoal#comissionados`, `/pessoal#regime`, `/receitas#saldo-caixa`, `/previdencia#atuarial`, `#patronal`, `#patrimonio`. As páginas 29.4 a 29.9 foram reorganizadas depois que o `radar-url.ts` foi escrito. **Teste novo** (`radar-url-ancoras.spec.ts`): para cada âncora de `buildAlertaUrl`, o arquivo da página de destino (ou componente que ela monta) contém o `id` correspondente, e o item está em `ParaFiscalizarSection`/`CollapsibleSection` que abre por hash (comportamento já coberto na 29.9). Se algum `id` sumiu, corrigir **em `radar-url.ts`** e avisar o orquestrador (toca página já mesclada).
  - `buildAlertaUrl` já passa `?ano=`; manter. Não existe `?entidade=` na página de destino de todos os tipos: não mudar nesta story.
- **Cidade sem alertas e sem espaço reservado (Epic 27):** o estado vazio não ocupa altura nem desenha caixa vazia: a Resposta já diz "Nenhum aviso"; a Explicação e o "Para fiscalizar" só aparecem se houver conteúdo próprio (o "Como o Radar decide" aparece sempre, é o texto de limite do método).
- **Inventário do que é compartilhado e precisa de teste de paridade com a home:**
  - **Home e Farmácia:** `montarCardRemedios` já existe (`lib/situacao-cidade.ts`): card "Tem remédio no posto de saúde?" **sem selo e sem valor**, com `detailUrl` para `/farmacia`. Paridade: pergunta igual à da Resposta; legenda ("Estoque atualizado em {data}") calculada pela mesma função que o eyebrow da Resposta; mesmas fontes; ambos mudam juntos com o rótulo `bnafar`. A home usa `farmaciaIndiceUrl` (`/farmacia#indice`) e `farmaciaExemplos` (links `?q=`): `#indice` precisa **abrir** o item recolhido do A–Z.
  - **Home e Radar:** `buildRadarCivicoCards` e `RadarLinha` (feed da home) são os mesmos que a página usa; `radarCivicoFeed` (home) filtra pelo `selectedYear`. Novo helper `resumoRadar(cards, ano)` em `lib/situacao-cidade.ts` (total, por gravidade, ano anterior) usado pela Resposta da página **e** por um contador opcional no feed da home; teste: o número da Resposta é o número de linhas do feed para o mesmo ano e os mesmos alertas.
  - `app/[portalSlug]/loader.ts`/`view-model.tsx` (home) e `lib/radar-digest.ts`/`social-publisher.ts` leem `RadarCivicoAlertaDTO` e `formatFactualNarrative`: mesma narrativa nos quatro destinos, teste de paridade por tipo de aviso.
  - llms: `apps/web/llms/llms.template.txt` (linhas das rotas `/farmacia` e `/radar`) e `llms-full.template.txt`.
- **Fronteira servidor/cliente:** `farmacia/view-model.ts` e `radar/view-model.ts` são importados por componentes de cliente (`FarmaciaBuscaDestaque`, `RadarAnomaliaCard`, `RadarLinha`): **a Resposta de cada página é calculada no loader** (servidor) e só repassada; nenhum valor de `@transparencia/db`, `lib/frescor-fontes` ou `lib/situacao-cidade` entra num módulo `"use client"`. Teste de fronteira novo nos moldes de `components/obras/fronteira-cliente-servidor.spec.ts`, cobrindo `components/farmacia/*` e `components/radar-*`.
- **Mobile (390px):** resultado da busca da Farmácia em **cartão por unidade** (padrão `renderMobileRow` da 29.7, `components/emendas-section.tsx`/`contratos-tce-table.tsx`; **verificar** se `FarmaciaResultados` já tem a visão em cartão e reaproveitar), campo de busca sem rolagem lateral, botão só com lupa; linhas do Radar em coluna; `AnswerBlock` com o slot novo sem estourar. Rótulos de ação sem quebra (29.12), `stackOnMobile`. Teste de classes e **checagem em navegador** (prints a 390px e desktop).
- **Link, não botão, para navegação** (decisão do Julio na Saúde): "Ver nos dados", "Ver detalhes", "Ver a unidade no mapa" são links; botão só no envio da busca e no WhatsApp.
- Textos enxutos; apoio em sequência agrupado em `space-y-1`; **`editor-cidadao` invocado de verdade** (a "Creuza"); `jurista-fiscal` para toda linguagem de aviso, lei e o requerimento da Farmácia; `contador-publico` para as afirmações de RPPS, LRF e caixa. Nomes por extenso (regra 9). Códigos em `lowercase_snake_case` (regra 10: `tipo_anomalia` já é). Sem literal de município, UF ou ano (regra 23); `?ano` e intervalos vêm do contexto e da série.
- `llms.txt`/`llms-full.txt` **só** por `apps/web/llms/*.template.txt` + `pnpm --filter web llms:generate`.

**Never:** mudar rota, menu, `packages/db`, dbt, SQL ou seed; mexer em `modal-dialog`; criar OG novo (o Radar já tem; só rótulos); criar um segundo dono de `stat-value-lg`; usar selo de veredito no Radar ou na Farmácia (D2); prometer estoque; chamar a cidade de inadimplente, irregular ou descumpridora; afirmar "conformidade" a partir de ausência de aviso; chumbar município, UF, ano ou nome de instituto; criar seletor de ano dentro do conteúdo; rodar `db/test/build` ou `elt/extract`; push, PR ou worktree.

## I/O & Edge-Case Matrix

| Cenário | Estado | Esperado |
|---|---|---|
| Farmácia, lista em dia, sem busca | `conforme` | Resposta: pergunta, "N unidades informaram a lista mais recente", campo de busca, "Remédios comuns"; eyebrow com a data da lista |
| Farmácia, busca com resultado | `?q=` 2+ letras | número = unidades com “{q}”; resultados em cartão (celular) / tabela com mapa (desktop) no bloco 1 |
| Farmácia, busca sem resultado | zero unidades | valor "Nenhuma"; "isso não prova que falta"; sem "0"; o índice A–Z e os comuns continuam |
| Farmácia, busca curta | 1 letra | aviso "pelo menos 2 letras"; sem resultado nem número de busca |
| Farmácia, remédio só com lote vencido | `medicamentosSemLoteValido` | "Sem lote dentro da validade na lista" (rótulo atual) no bloco de resultados |
| Farmácia, lista parada | `apagao` | valor "—", data da última lista, sem busca; bloco "Por que não vemos o estoque?" neutro; pedido à Prefeitura opcional |
| Farmácia, fora da base nacional | `indisponivel` + cobertura | valor "—", causa dita; sem busca; sem afirmar falta |
| Farmácia, falha passageira | `indisponivel` | "indisponível no momento", sem busca |
| Farmácia, sem unidade municipal | `sem_unidade_municipal` | valor "—"; "estoque na base é do Estado, não da Prefeitura"; sem busca |
| Farmácia, troca Hórus→e-SUS AF | muitas cidades somem | tela cai em `apagao`/`indisponivel` com texto neutro (não acusa); nada nomeia o Hórus |
| Farmácia, âncora `#indice` (home) | link da home | item "Para fiscalizar" abre e rola |
| Radar, ano com avisos | N ≥ 1 | "N avisos", barra por gravidade, régua do ano anterior se houver |
| Radar, ano sem avisos | N = 0, ano analisado | "Nenhum aviso" + nota de limite; **sem** "conformidade"; sem seção vazia |
| Radar, ano sem análise | sem linha no ano | "—", "O Radar ainda não analisou {ano}" |
| Radar, ano em andamento | corrente | eyebrow "parcial, até {período}"; mesma Resposta |
| Radar, sem `?ano` | `/radar` | exercício corrente; mesmo ano do seletor |
| Radar, cidade sem portal municipal | `semProvedorMunicipal` | "—", `AlertBox` preservado com links; nunca "nenhum aviso" |
| Radar, ano anterior sem dado | primeiro ano da série | sem régua do ano anterior |
| Radar, só avisos "acompanhamento" | só moderados | barra com um segmento; nenhuma cor de alarme |
| Radar, avisos em vários anos | N anos | corpo só o ano; anos anteriores recolhidos com resumo numérico |
| Radar, link da newsletter/social | `/radar`, `/radar?ano=…` | abre direto na Resposta do ano |
| Radar, link para `/previdencia#atuarial` etc. | `buildAlertaUrl` | todas as âncoras de destino existem e abrem (teste) |
| Outro estado, histórico 2017 a 2027 | qualquer tenant | nada de UF, município ou ano chumbado; passa o checklist da regra 23 |

</frozen-after-approval>

## Code Map

**Farmácia** (`apps/web/app/[portalSlug]/farmacia/`, `apps/web/components/farmacia/`)

- `page.tsx` (166 l.) -- reescrever na anatomia: `PageHeader`, Resposta, blocos, `ParaFiscalizarSection`. Manter `generateMetadata` (já usa `createPortalMetadata`; a descrição fala "divulgação do estoque prevista na Lei 14.654/2023": rever para não afirmar descumprimento).
- `loader.ts` (169 l.) -- acrescentar frescor (`loadSourceFreshnessOrEmpty`); calcular `resposta` no servidor (chama `respostaFarmacia`).
- `view-model.ts` (728 l.) -- ler por janelas (`buildFarmaciaViewModel` l. 593-728; `buildIndicadores` l. 184-290). `indicadores`: "unidades que informaram" vai para a Resposta; "essenciais na lista" para o bloco 2; "lotes a vencer" para "Para fiscalizar". Teste: `view-model.spec.ts` (895 l.).
- `components/farmacia/farmacia-cabecalho.tsx` (49 l.), `farmacia-selo-transparencia.tsx` (23 l.), `farmacia-busca-destaque.tsx` (82 l., `"use client"`), `farmacia-indicadores.tsx` (23 l.) -- o cabeçalho deixa de existir (vira `PageHeader`); a busca vira o slot da Resposta; o selo vira o eyebrow.
- `farmacia-resultados.tsx` (350 l.), `farmacia-mapa.tsx` (182 l.), `farmacia-disponibilidade-unidades.tsx` (53 l.), `farmacia-resumo-card.tsx` (129 l.) -- bloco 1; título "Onde encontrar “{q}”" vira "Em quais unidades aparece “{q}”?" (ou a pergunta que o `editor-cidadao` aprovar); cartão no celular; mapa fica no bloco, link, não botão.
- `farmacia-sentinelas.tsx` (400 l.) -- bloco 2 ("Remédios essenciais" → pergunta). Ler por janelas.
- `farmacia-indice-az.tsx` (259 l.), `farmacia-indice-chips.tsx` (178 l.) -- vão para "Para fiscalizar", `id="indice"` preservado (usado por `farmaciaIndiceUrl` da home).
- `farmacia-sus-sentinela-banner.tsx` (66 l.), `farmacia-acoes-civicas.tsx` (132 l.) -- texto neutro do bloco "Por que não vemos o estoque?"; requerimento e WhatsApp opcionais.
- `farmacia-direito-remedios.tsx` (46 l.) -- bloco 3, título já é pergunta.
- `farmacia-fonte-dados.tsx` (65 l.) -- some como seção: a Fonte vai na linha do bloco (`CardRodape` + `sourceLineProps`, formato único da 29.2) e o CSV (`tipo="estoque_farmacia"`) vira link na linha de Fonte da Resposta (`CardRodape.action`) e dentro de "Para fiscalizar".
- `apps/web/lib/constants/fontes-oficiais.ts:24` -- `bnafar.nome` neutro, sem "Hórus".

**Radar** (`apps/web/app/[portalSlug]/radar/`, `apps/web/components/`)

- `radar/page.tsx` (143 l.) -- reescrever; some a barra de âncoras por exercício (o seletor de ano do sidebar/header assume).
- `radar/loader.ts` (71 l.) -- aceitar `ano` (como `parseSaudeContext` em `saude/loader.ts:43`), frescor, `resposta` (servidor), anos anteriores em `secoes`. `fetchRawRadarCoreData` já carrega todos os alertas de uma vez.
- `radar/view-model.ts` (133 l.) -- separar "ano em foco" de "anos anteriores"; `emptyState` com texto sem "conformidade"; `buildResumoSeveridadeLabel` ("Normal") sai (usa "Normal" como veredito).
- `lib/situacao-cidade.ts` + spec -- `respostaRadar`, `resumoRadar`, `respostaFarmacia`, `PERGUNTA_REMEDIOS` exportada.
- `components/radar-civico-feed.tsx` (home) -- extrair `RadarLinha` para componente compartilhado; empty state e título conforme D4.
- `components/radar-anomalia-card.tsx` (`"use client"`) -- vira o conteúdo de "Ver detalhes" por aviso; badge "Atenção Especial/Atenção/Acompanhamento" mantidos; CTAs e "Base legal" revistos.
- `lib/radar-civico-narrative.ts` (276 l.) -- narrativas por tipo; linhas 130-260.
- `app/[portalSlug]/view-model.tsx` -- `getCardTitulo`, `getCardCtaLabel`, `getBadgeMetodologia`, `getBadgeSeveridade`, `buildWhatsAppShareUrl` (l. ~814-1060) e `radarCivicoFeed` (l. ~596-605). Atenção: a **home** muda junto.
- `lib/radar-url.ts` (87 l.) -- só se um `id` de destino tiver sumido (teste de âncoras).
- `radar/opengraph-image.tsx` (129 l.) -- só rótulos ("🚨 Alerta Crítico").
- `lib/radar-digest.ts`, `lib/social-publisher.ts`, `bin/dispatch-digest.ts` -- só se citarem rótulos vedados (varredura).
- `apps/web/llms/llms.template.txt` (linhas das rotas `/farmacia` e `/radar`) e `llms-full.template.txt`; `docs/glossario-cidadao.md`.
- Specs a ajustar: `farmacia/page.spec.tsx` (310 l.), `farmacia/view-model.spec.ts`, `farmacia/loader.spec.ts`, `radar/page.spec.tsx` (168 l.), `radar/view-model.spec.ts`, `radar/loader.spec.ts`, `components/__tests__/radar-civico-feed.spec.tsx`, `obras-previdencia-radar-divisorias.spec.ts` (títulos e âncoras), specs de `FONTES_OFICIAIS`/home que fixam "BNAFAR/Hórus".

## Tasks & Acceptance

**Execution:**
- [ ] `lib/situacao-cidade.ts` (+ spec) -- `PERGUNTA_REMEDIOS`, `respostaFarmacia` (estados a a g), `respostaRadar` (a a e), `resumoRadar`; paridade com `montarCardRemedios` e com o feed da home
- [ ] `packages/ui/src/components/answer-block.tsx` (+ spec) -- slot opcional `tool` (campo de busca) entre `finding` e `gauge`; nada mais muda; sem novo `stat-value-lg`
- [ ] Farmácia: `loader.ts` (frescor, `resposta`), `view-model.ts` (indicadores redistribuídos), `page.tsx` na anatomia, `PageHeader` + `AvisoFonte`, Resposta com a busca, blocos 1 a 3, `ParaFiscalizarSection` (A–Z, lotes a vencer, CSV)
- [ ] Farmácia: cartão por unidade no celular; banner de "apagão" neutro; `FONTES_OFICIAIS.bnafar` sem Hórus; remover `farmacia-cabecalho`/`farmacia-fonte-dados` se sem uso
- [ ] Radar: `loader.ts` (`?ano`, frescor, `resposta`), `view-model.ts`, `page.tsx` (Resposta, Explicação, "Para fiscalizar"), `RadarLinha` compartilhada, `RadarAnomaliaCard` em "Ver detalhes"
- [ ] Radar: reescrita de narrativas, títulos, CTAs, badges, WhatsApp, empty states, OG e home conforme o levantamento; varredura `radar-linguagem-nao-acusatoria.spec.ts`
- [ ] Teste de âncoras `radar-url-ancoras.spec.ts`; teste de fronteira cliente x servidor; testes de classes do celular
- [ ] Skills invocados de verdade: `editor-cidadao` (todos os textos), `jurista-fiscal` (aviso, lei, requerimento, art. 11 e 30%), `contador-publico` (RPPS, LRF, caixa); registrar em Implementation Notes
- [ ] llms templates + `pnpm --filter web llms:generate`; `docs/glossario-cidadao.md` ("aviso do Radar", "lista de estoque", "unidade que informou", "indício a conferir"); CHANGELOG; `DESIGN.md`/`EXPERIENCE.md` só se mudar papel (o slot `tool` entra em `DESIGN.md` se a 29.16 descreveu o `AnswerBlock` lá)
- [ ] `deferred-work.md` -- alarme de queda de municípios com estoque (Hórus→e-SUS AF); o contador do sidebar (só críticos) ainda diverge da página; temas fora do Radar; comparação com cidades de mesmo porte (fora da epic)

**Acceptance Criteria:**
- Given `/farmacia` com estoque em dia, when carrega, then o primeiro `h2` é a pergunta da home, o bloco traz o número de unidades que informaram, o campo de busca e a data da lista, e há **um** `stat-value-lg` (dentro do `AnswerBlock`).
- Given qualquer estado da Farmácia (a a g), then a Resposta diz o que sabe e a causa do que não sabe; nada de "0", "tem" ou "disponível" sem "na lista"; a busca só existe nos estados (a) a (c).
- Given uma busca sem resultado, then a tela diz que a unidade pode não ter informado e não diz que falta remédio.
- Given a home, then o card de remédios e a Resposta da Farmácia têm a mesma pergunta, a mesma data e as mesmas fontes (teste), e `#indice` abre o item recolhido.
- Given `/radar` com avisos, then o primeiro `h2` é a pergunta única, a Resposta mostra a contagem por gravidade com a régua do ano anterior (se houver), não há selo, e o número é o mesmo da home para o mesmo ano (teste).
- Given `/radar` sem avisos, then diz "Nenhum aviso" com a nota de limite e **não** diz "conformidade"; sem seção vazia nem espaço reservado.
- Given cidade sem portal municipal, then `/radar` mostra "—" e o `AlertBox` com links, nunca "nenhum aviso".
- Given qualquer texto do Radar (tela, WhatsApp, newsletter, social, OG), then nenhuma palavra da lista vedada aparece (varredura) e cada afirmação do levantamento foi revista pelo `jurista-fiscal`.
- Given os links do Radar para outras páginas, then toda âncora de `buildAlertaUrl` existe na página de destino e abre (teste); os links que chegam em `/radar` continuam válidos.
- Given "Para fiscalizar" em cada página, then está recolhido no fim e contém o que for técnico (A–Z, lotes, planilha na Farmácia; anos anteriores e método no Radar); nenhuma informação sai da página.
- Given 390px, then resultado da Farmácia e linhas do Radar não têm rolagem lateral (teste de classes + print).
- Given qualquer cidade, outro estado e histórico 2017 a 2027, then nenhum título ou rótulo traz município, UF, ano ou nome de instituto literal, nem nos llms.
- Given `pnpm test` e `pnpm typecheck`, then verdes; `llms:generate` só muda as rotas `/farmacia` e `/radar` (e eventuais menções ao Hórus).

## Decisões do Julio (2026-12-14)

D1: alternativa A (número + campo de busca no slot `tool` do AnswerBlock; mockup https://claude.ai/artifact/5TUPzoXumj3ooEE1Bzkexx, fonte /private/tmp/claude-501/-Volumes-Projects-transparencia/9dce6ab2-2571-43af-930d-6ea78de1dcbc/scratchpad/farmacia-resposta-busca.html). Pergunta da página: manter a da home. Com busca o número é "3 de 8"; sem resultado o número é "Nenhuma" em tom neutro; lista parada só com aviso (sem mostrar a última lista); CSV como ação da linha de Fonte; rótulo visível no campo, nome acessível no botão e no "×", resultado anunciado (região role=status ou foco no h2), alvos de 44px. D2 contagem de avisos sem selo, D3 a D8 aprovadas como recomendadas.


- **D1 — Como a Resposta da Farmácia acomoda a busca?** Recomendação: **número = unidades que informaram estoque + campo de busca num slot novo `tool` do `AnswerBlock`** (único acréscimo em `packages/ui`; dono único do `stat-value-lg` preservado). Com busca, o número vira "unidades em que o remédio aparece". Alternativas: (B) o campo como elemento principal e **sem número grande** (precisaria de um modo sem número no `AnswerBlock`, contrariando "a Resposta tem número"); (C) manchete textual ("Procure o seu remédio") no lugar do número (vira instrução, não resposta). A: o risco é o cidadão ler "12 unidades" como "tem remédio"; mitigação: medida "informaram a lista de estoque", nunca "com estoque".
- **D2 — Pergunta e régua do Radar.** Recomendação: "O que merece um olhar mais atento nas contas da Prefeitura em {ano}?", número = total de avisos, barra por gravidade, régua = ano anterior, **sem selo**. Alternativas: "Há algo fora do padrão?" (sim/não, perde a contagem); só o número de críticos (é o que o sidebar mostra, mas esconde o resto). Ressalva dita na tela: mais avisos não é gestão pior.
- **D3 — Hórus/e-SUS AF na tela e no banner de "apagão".** Recomendação: **não nomear o Hórus** (fonte "BNAFAR (Ministério da Saúde)"), texto de "lista parada" neutro (pode ser envio ou troca de sistema) e requerimento à Prefeitura **opcional**, sem "descumprimento". Alternativa: manter "BNAFAR/Hórus" e o tom atual até a transição acabar (mais fiel à fonte atual, mas errado a partir de amanhã e acusa a cidade se a causa for o Ministério).
- **D4 — Escopo da limpeza de linguagem do Radar.** Recomendação: reescrever **tudo** que o levantamento lista (página, home, WhatsApp, newsletter, social, OG), porque o texto é compartilhado e deixar um canal com "desidratação" desfaz o trabalho. Alternativa: só a página, e a home/newsletter em story própria (deixa o mesmo aviso com dois vocabulários).
- **D5 — Contador do sidebar (só críticos).** Recomendação: fora desta story; registrar no deferred-work. A Resposta conta **todos** os avisos; o sidebar conta os de atenção especial. Se o Julio quiser um só número, é trabalho em `getRadarCivicoAlertas`/sidebar.
- **D6 (SUBSTITUÍDA pelo Julio em 2026-12-14: o A–Z fica visível no corpo, logo depois da busca, com a pergunta "Não sei o nome do remédio. Como procuro?"; PostHog mostra uso recorrente; `#indice` leva ao bloco visível; lotes e planilha seguem em "Para fiscalizar") — Índice A–Z da Farmácia em "Para fiscalizar"?** Recomendação: sim (lista longa), com "Remédios comuns" ficando ao lado da busca para quem não sabe o nome; `#indice` da home abre o item. Alternativa: manter o A–Z visível no corpo (ajuda quem não sabe o nome, mas empurra o resto).
- **D7 — Anos anteriores do Radar.** Recomendação: em "Para fiscalizar", um item por ano; o corpo mostra só o exercício do seletor. Alternativa: manter a página como histórico completo no corpo (contra o formato da epic).
- **D8 — Uma ou duas stories?** Recomendação: **uma** (a 29.11 do épico), com Farmácia e Radar em tarefas separadas e commits separados; só vale dividir se o `jurista-fiscal` pedir muitas mudanças de lei no Radar.

## Riscos a confirmar na implementação

- **Compartilhado com a home, newsletter e social:** `formatFactualNarrative`, `getCardTitulo`, `getCardCtaLabel` e `buildWhatsAppShareUrl` alimentam os quatro destinos; specs da home e de `radar-digest`/`social-publisher` fixam texto e vão quebrar. Ajustar por tipo de aviso.
- **Âncoras:** se algum `id` de destino (`#gastos-genericos`, `#comissionados`, `#regime`, `#saldo-caixa`) tiver sido movido pelas 29.4 a 29.6, a correção é em `radar-url.ts` e toca página já mesclada: avisar a Epic.
- **Parâmetros que podem não ser lei:** o "30%" dos gastos genéricos e o "10%" da receita própria vêm do motor do Radar (dbt), não de lei, até o `jurista-fiscal` provar o contrário. Se forem do dbt, **só o rótulo muda** nesta story; se a regra precisar mudar, vira outra story e `make test` completo.
- **`RadarLinha` privado** em `radar-civico-feed.tsx` (home): extrair sem mudar o comportamento da home (`data-testid="radar-linha"`).
- **`FarmaciaResultados` (350 l.)** e **`FarmaciaSentinelas` (400 l.)**: ler por janelas; confirmar o que já é cartão no celular.
- **`FONTES_OFICIAIS.bnafar`** é usado também por Saúde e home: ajustar todos os specs que citam "Hórus".
- **Slot `tool` do `AnswerBlock`:** pode precisar de `DESIGN.md`; a 29.16 mexeu no mesmo componente (confirmar que a branch está atualizada).
- **Seletor de ano na Farmácia:** a lista de estoque é de hoje, não do exercício: a página **não** usa `?ano` e o seletor global não deve parecer filtrar o estoque (a home já avisa "Situação atual, não de {ano}": repetir o aviso na Resposta quando o seletor estiver em outro ano).
- **Banco/dbt:** nenhuma alteração prevista. Se aparecer, avisar o orquestrador: `make test` completo antes do merge. Nunca `make db/test/build` nem `elt/extract`.

## Verification

**Commands:**
- `pnpm test` e `pnpm typecheck` -- expected: verdes (inclui `answer-block-unico.spec.ts`, varredura de linguagem do Radar e teste de âncoras)
- `pnpm --filter web llms:generate` -- expected: diferença só nas rotas `/farmacia` e `/radar` e nas menções ao Hórus

**Manual checks:**
- Prints antes/depois de `/farmacia` (com busca, sem resultado, `apagao`, fora da base) e de `/radar` (com avisos, sem avisos, ano em andamento, cidade sem portal) em cidade com portal municipal e em cidade sem portal, a 390px e desktop.
- Abrir `/farmacia#indice` (link da home) e as sete âncoras de `buildAlertaUrl` por link direto.
- Conferir que o número da Resposta do Radar é igual ao de linhas do feed da home no mesmo ano.

## Implementation Notes: Radar (2026-12-15)

**Commits (branch `feature/epic29-story-29-11`):** linguagem e âncoras; página `/radar` com `?ano`; OG, push, social e newsletter. Sem `packages/db`, dbt ou seed.

**Pareceres dos skills (invocados de verdade; revisão, não decisão final):**
- `jurista-fiscal` (texto da LC 101/2000 baixado do Planalto em 15/12/2026): **o 30% (itens genéricos) e o 10% (receita própria) são critérios do dbt, sem base em lei** (`fct_anomalias_fiscais_metricas.sql`: `taxa_valor_opacidade_pct > 30.00` e `< 10.0`). O art. 11 da LRF trata de instituir e arrecadar tributos e **não traz parâmetro de 10%**; o art. 37 da CF só fundamentaria uma conclusão que o Radar não tira. Os dois links saíram dos cards e o badge diz "Critério do Radar (x%)". Limite de pessoal: art. 20, III, b (54%, Executivo municipal), verificação por quadrimestre (art. 22) e prazo de 2 quadrimestres para eliminar o excesso (art. 23); o link do art. 20 permanece. Nenhuma mudança de lei exige dividir a story. Risco aceito sem parecer de advogado.
- `contador-publico`: retenção patronal = `liquidado - pago` (texto "liquidadas e ainda não aparecem como pagas" confere). **A "RCL" do Radar é aproximação** (arrecadado de códigos 1, 7 e 9, não a RCL de 12 meses): o texto agora diz "receita corrente do ano (uma estimativa da receita corrente líquida)" e "pelo cálculo do Radar", com conferência no RGF. O valor de referência do caixa é a **mediana**, não a média ("valor típico dos anos anteriores"); com saldo negativo não se escreve "150% abaixo". A janela do patrimônio é de 2 a 3 anos (`ano - ano_esperado <= 3`), então o texto diz "alguns anos antes". "Resto veio de repasses" passou a "da União e do Estado" (receita própria = total menos transferências da União e do Estado).
- `editor-cidadao`: vocabulário "aviso" / "indício a conferir"; títulos sem jargão ("itens genéricos", "repasse ao instituto de previdência"); nível da linha do aviso igual ao da barra ("Atenção especial", "Atenção", "Acompanhamento"); régua gramatical ("Em 2024, foi 1 aviso"); subtítulo não repete a pergunta da Resposta.

**Âncoras de `buildAlertaUrl` (as 29.4 a 29.6 tinham movido três):** `#gastos-genericos` → `/despesas#gastos-em-outros`; `#comissionados` → `/pessoal#regime`; `#saldo-caixa` (em `/receitas`) → `/orcamento#disponibilidade-caixa`. `#regime`, `#atuarial`, `#patronal`, `#patrimonio` seguem válidos. `radar-url-ancoras.spec.ts` falha se um id sumir.

**Paridade com a home:** a Resposta usa os mesmos cards (`buildRadarCivicoCards`) do feed da home. A **lista** da home é limitada a 6 (`getRadarCivicoAlertas(..., { limite: 6 })`); a contagem da Resposta é a do ano inteiro. Se o ano tiver mais de 6 avisos, a home mostra 6 linhas e o link "Ver todos os avisos".

**Conferência no navegador** (servidor local, porciuncula-rj e itaperuna-rj): com avisos (2026 parcial, 2024), sem aviso (`?ano=2020`) e cidade sem portal; 1280, 390 e 360 px, sem rolagem lateral (`scrollWidth - clientWidth = 0`); as âncoras existem e o ano `#gastos-em-outros` abre.

**Limites aceitos:** (1) `?ano` anterior à série (ex.: 2020) diz "Nenhum aviso", pois o web não conhece o ano inicial do mart; o seletor não oferece esses anos. (2) A régua do ano anterior só aparece quando o ano anterior é igual ou posterior ao primeiro ano com aviso da cidade (zero aviso e "sem análise" não se distinguem no dado). (3) `dependencia_transferencias` usa o previsto quando o arrecadado é zero (dbt); o texto diz "arrecadado".

## Implementation Notes: correções da review (2026-12-15)

- **`?ano` antes do início dos dados:** a página usa `portalConfig.anoInicial` (primeiro ano do portal, o mesmo que limita o seletor). Antes dele: "—" e "O Radar não analisou {ano}: os dados desta cidade começam em {anoInicial}"; sem "Nenhum aviso" e sem régua. Sem `anoInicial`, mantém o comportamento anterior.
- **Push do webhook sem aviso crítico:** "Novos dados fiscais foram publicados no portal. Veja o que mudou nas contas da Prefeitura." Sem lei e sem afirmar conformidade (`jurista-fiscal`: certo; o art. 48-A da LRF não foi relido neste turno, NÃO VERIFICADO).
- **"prevê" x "obriga" na Farmácia (`jurista-fiscal`, texto da Lei 8.080 baixado do Planalto em 15/12/2026):** o art. 6º-A diz literalmente "ficam obrigadas a disponibilizar ... com atualização quinzenal". "Prevê que os gestores do SUS divulguem" é paráfrase fiel e mais branda; no pedido, a força vem da LAI (arts. 10 e 11: pedido por qualquer meio legítimo, resposta em até 20 dias), não do verbo. Decisão: um vocabulário só ("prevê"), na tela e nos dois pedidos; LAI com `LeiLink` no banner e com URL nos textos copiáveis.
- **Critério do Radar sem número inventado:** `?? 30` e `?? 10` saíram do selo e da narrativa; sem o critério no dado, o texto diz "O Radar usa um critério próprio para avisar: não é da lei." Hoje o DTO nunca traz nulo (vira 0); registrado no deferred-work.
- **Cobertura:** a varredura passa por 12 variantes de texto (aporte em andamento, pessoal sem limite, caixa negativo, desvio negativo, investimento social ou não, tipo desconhecido), pelo bloco `respostaRadar`, pela home e pelo webhook; "conformidade", "inconsisten" e "opacidade" entraram no vocabulário vedado. "Opacidade" só é vedada nos textos do Radar: o componente `termometro-opacidade-fiscal.tsx` guarda o nome técnico antigo e a página de Despesas já diz "Outros".
- **Âncoras:** `radar-url-tipos.spec.ts` compara os tipos do banco, os de `buildAlertaUrl` e as listas nomeadas (`TIPOS_ANOMALIA_MONITORADOS`, `TIPOS_ANOMALIA_NAO_MONITORADOS`); as páginas de destino têm teste de DOM com as âncoras (e abertura por hash em `#gastos-em-outros`, `#atuarial`, `#patronal`).
- **Farmácia:** botões do pedido neutros (como o card da home); links de remédios comuns com 44 px; o formulário não remonta mais a cada busca (foco no campo, `role="status"` anuncia o novo resultado); "Para fiscalizar" aparece sempre que a lista está em dia (a planilha vale mesmo sem lote a vencer).
- **`stat-value-lg`:** só o `AnswerBlock` e a exceção nomeada `hero-dois-valores.tsx` (usada só por `emendas-federais-section.tsx`; sai na 29.10); o teste agora também prova que ninguém mais importa o hero.
