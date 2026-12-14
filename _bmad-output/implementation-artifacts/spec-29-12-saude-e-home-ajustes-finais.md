---
title: 'Saúde e Home: ajustes finais (hero da Saúde 7/5, títulos, OG, Radar, Fonte da home)'
type: 'feature'
created: '2026-12-13'
status: 'ready-for-dev'
route: 'dispatch'
context:
  - '{project-root}/DESIGN.md'
  - '{project-root}/EXPERIENCE.md'
  - '{project-root}/docs/glossario-cidadao.md'
  - '{project-root}/_bmad-output/implementation-artifacts/spec-29-16-topo-e-resposta.md'
  - '{project-root}/_bmad-output/implementation-artifacts/spec-29-2-um-formato-de-fonte-em-todo-o-portal.md'
---

# Spec 29.12: Saúde e Home, ajustes finais (planning, não implementar)

Decisões fixas do Julio (2026-12-13) e do orquestrador entram como estão. O que está marcado **[DECIDIR]** depende do Julio, com recomendação.

## 1. Fatos confirmados no código (o que mudou a spec)

| Pergunta | Resposta | Onde |
|---|---|---|
| Qual a fonte real da "origem do dinheiro"? | **Não é o SIOPS.** `getSaudeFontesReceitaMetrics` lê `fct_historia_saude_metricas`, que soma as **receitas do Fundo Municipal de Saúde no portal da Prefeitura** (`fct_receitas`, órgãos de saúde), separa União x Estado pela natureza da receita (`fct_saude_origem_recursos_metricas`) e mede o repasse da Prefeitura em `fct_transferencias`. A seção irmã "Quanto entrou no Fundo" (`saude/page.tsx` ~l.206) já cita "Portal da Transparência da Prefeitura" com `verifiedOn`. | `packages/db/src/queries/historia-saude-metrics.ts:263`; `elt/transform/models/marts/metrics/fct_historia_saude_metricas.sql:70-135` |
| Rodapé da origem | `CardRodape source={<LeiLink label="Portal da Transparência da Prefeitura" url={portalUrl}/>} verifiedOn={dataColeta}` e ação "Ver de onde veio cada parte" (`#o-que-entrou`). Sem `portalUrl` (cidade sem portal próprio), a origem nem aparece (`semPortalMunicipal` troca por `SaudeDestaqueRede`). | `saude-hero-section.tsx`, `saude/page.tsx:206` |
| `AnswerBlock` e o mínimo hoje | `SaudeMinimoDestaque` já usa `AnswerBlock` (29.16) com `CardRodape` próprio (SIOPS + LC 141). `SaudeDestaqueOrigem` ainda é `<section class="space-y-3">` com `<h2>`, `stat-value` azul "R$ 39" e `ThresholdMeter`, sem eyebrow, sem rodapé. | `saude-minimo-destaque.tsx:119`, `saude-destaques.tsx:56` |
| Radar: o texto nasce onde? | **Só em `apps/web`.** O dbt (`fct_anomalias_fiscais_metricas.sql:273-284`) entrega `tipo_anomalia='inadimplencia_aporte_rpps'`, `valor_observado=aporte_quitado`, `valor_esperado=aporte_exigido`; nenhuma frase ou rótulo vem de `packages/db`/dbt. **Mudar o texto não mexe em dbt.** O nome `aporte_exigido` (coluna) e `totalAporteExigido` (DTO, regra 9) ficam para limpeza própria (já em `deferred-work.md`). | `lib/radar-civico-narrative.ts:203-208`; `app/[portalSlug]/view-model.tsx:877,943,987,1098-1100` |
| OG de /obras | Rótulos `"Em Execução"` (l.52) e `"Paralisadas"` (l.58) em `obras/opengraph-image.tsx`; a página usa "Em andamento"/"Paradas" (`obras-interactive-section.tsx:107,113`). | |
| `textoDadosAte` "código morto" | **Não é morto**: usado em `lib/frescor-fontes.ts:198` (`dadosAteTexto`). A nota do `deferred-work.md` (29.2) está desatualizada; só falta conferir se o texto "Coletado em" ainda aparece na tela. | |

## 2. I/O matrix

### Item 1: hero da Saúde (desktop; proposta B da Sally)

| Cenário | Entrada | Saída esperada |
|---|---|---|
| Desktop, cidade com portal, ano fechado | `ano`, `minimoSaude`, `fontesReceita.totalEntrada > 0`, `portalUrl`, `dataColeta` | Grade 12 col, linha 1: Resposta (7) e origem (5). Cabeçalhos iguais: eyebrow do exercício, h2 pergunta; número; medida; régua; notas; rodapé. Linhas alinhadas por subgrid (`grid-template-rows: subgrid`, `row-span` fixo). Divisor largo "Hoje, não muda com o ano escolhido · verificado em {data}" ocupa as 12 col. Linha 2 no mesmo eixo 7/5: leitos/profissionais (7) e farmácia (5). Linha de Fonte final (só "hoje") sob a faixa. |
| Origem sem dados (`totalEntrada = 0`) | | Coluna 5 mostra o h2 e a frase "O portal não tem entradas…" (já existe); as linhas de régua e rodapé ficam vazias sem quebrar a grade. |
| Ano em andamento | `isCurrentYear` | Eyebrow "Exercício {ano} (parcial, …)" nas duas colunas; h2 em tempo presente (`vem`). |
| Cidade sem portal municipal (`semPortalMunicipal`) | | Sem origem nem faixa "hoje": Resposta em largura total (ou 7 com `SaudeDestaqueRede` à direita, como hoje). **Não muda o comportamento atual**; só a grade. |
| Celular (< `md`) | | Uma coluna, mesma ordem do DOM: Resposta, origem, divisor, leitos, farmácia, Fonte. Eyebrow da origem some (`hidden md:block`); sem subgrid; alvos 44 px. |
| Sem suporte a subgrid | | Cai em blocos empilhados sem quebrar (a ordem é a do DOM). |

### Item 2: títulos do "Para fiscalizar" da Saúde

| Hoje | Passa a | Usado por |
|---|---|---|
| `tituloDoExercicio(pickTense("Como o Fundo contrata","Como o Fundo contratou"), ano)` em `saude-contratacao-section.tsx:97` (renderiza "Como o Fundo contrata em 2026") | pergunta no padrão `?` com `pickTense`, ex.: "Como o Fundo contrata em {ano}?" / "Como o Fundo contratou em {ano}?" | **só /saude** (`SaudeContratacaoSection` aparece em `saude/page.tsx`; os specs `saude-contratacao-caminhos.spec.tsx` cobrem) |
| `TITULO_PADRAO = "Emendas parlamentares destinadas à Saúde"` em `emendas-section.tsx:91` | "Que emendas parlamentares foram destinadas à Saúde em {ano}?" (pickTense; `titulo` já é prop, o padrão é que muda) | `EmendasSection` é usado por `/saude`, `/educacao` e `/receitas` (`grep <EmendasSection`): **Educação e Receitas passam `titulo` próprio?** Conferir antes de mexer no padrão; se passam, só /saude muda; se não, as três mudam e os specs `emendas-*.spec.tsx` ajustam. |

### Item 3: OG de /obras e rótulos das outras OG

| Imagem | Hoje | Passa a |
|---|---|---|
| `/obras` | "Em Execução" / "Paralisadas" | "Em andamento" / "Paradas" (detalhe "Canteiros ativos" e "Requer fiscalização" ficam; "Nenhuma paralisação" -> "Nenhuma parada" para o mesmo vocabulário) |
| Outras OG da epic | despesas ("Total Pago", "Opacidade .99", "Combustíveis & Frotas"), educação ("Evolução Bienal", "Ranking Estadual"), licitações ("Total Homologado"), orçamento ("Dotação Atualizada", "Empenhado", "Liquidado", "Pago"), pessoal ("Limite LRF Pessoal"), previdência ("Aportes Quitados", "Patronal Pago"), receitas, saúde | **Divergem da página** (a página não usa mais "dotação", "empenhado", "quitado"; ver glossário). Ver [DECIDIR D3]: inventário feito, correção em lote fica registrada. |

### Item 4: Radar, "aporte atuarial exigido"

| Local | Hoje | Passa a (sujeito ao `editor-cidadao`) |
|---|---|---|
| `radar-civico-narrative.ts:208` | "o município quitou {obs} do aporte atuarial exigido de {esp}, registrando déficit de recolhimento de {desvio}% …" | "a Prefeitura repassou {obs} ao instituto dos {esp} que reservou no orçamento para o aporte atuarial; ficou {desvio}% abaixo do reservado." (sem "quitou", "exigido", "déficit", "plano de amortização"; glossário l.147 e l.152 proíbem "exigido", "quitado", "devido") |
| `view-model.tsx:1099` rótulo do esperado | "Aporte Exigido" | "Reservado no orçamento" |
| mesmo arquivo, irmãos do mesmo alerta | l.877 "Meta Atuarial" (rótulo do observado?), l.944 "Inadimplência no Aporte Atuarial (RPPS)", l.987 "Auditar Aporte Atuarial" | **Estes também dizem "inadimplência" para um valor reservado pelo orçamento.** Revisar junto: título sugerido "Aporte ao instituto abaixo do reservado" (**[DECIDIR D4]**, tom: indício, nunca "inadimplência"). |
| Fora do `apps/web/app` | `lib/social-publisher.ts`, `lib/radar-url.ts`, `lib/situacao-cidade.ts`, `llms.template*.txt`, specs de previdência/radar | `grep -i "aporte atuarial\|inadimpl.*aporte\|Aporte Exigido"` listou 14 arquivos: o implementador confere cada um (social, newsletter, llms) e alinha onde o texto afirma "exigido/inadimplente". `llms` só pelos templates, depois `llms:generate`. |
| `packages/db` / dbt | `tipo_anomalia`, `aporte_exigido`, `totalAporteExigido` | **Sem mudança nesta story** (nomes e severidade ficam; limpeza em story de dados). |

### Item 5: home x formato de Fonte da 29.2

Inventário (somente leitura de código; **falta olhar renderizado**, ver riscos):

| Card da home | Fonte hoje | Destoa do formato "Fonte: X · lei · data"? |
|---|---|---|
| Saúde, Obras, Educação, LRF, Dívida, Emendas (`fontes: FONTES_*`, `FontesLinks`) | só nomes das fontes oficiais, **sem data e sem lei** (`fonteLinha` é ignorada quando há `fontes`, `tema-card.tsx:48-58`) | **Sim**: falta "dados até/verificado em" quando o dado vem do portal (ex.: Obras, Emendas) e a lei quando o card cita limite legal (Saúde, Educação, LRF). |
| Licitações (`fontes: []`, `fonteLinha` = portal da Prefeitura) | segue o formato, com "Ver licitações e contratos" (29.14) | Não. |
| Cards sem fonte (`fontes: null`: Arrecadação, Despesa) | sem linha | Aceito pela 29.2 (decisão registrada). |
| `destaque-linha.tsx:82` | `CardRodape source={LeiLink}` | Não. |
| `stackOnMobile` | usado em `/orcamento`, `/pessoal`, caixa da Previdência; **não** nos cards da home | Ver item 6. |

Proposta: `TemaCard` passa a aceitar `fontes` **e** `fonteLinha` juntos (fonte oficial primeiro, depois a lei e a data da coleta/portal). Teste de paridade: cada card montado em `situacao-cidade.ts` tem `source` ou `laws` ou `verifiedOn`/`dataUntil` conforme a regra abaixo. Regra proposta (**[DECIDIR D5]**).

## 3. Item 1 em detalhe (arquivos e passos)

1. `packages/ui/src/components/answer-block.tsx`: **só** `className?: string` aplicado ao `<section>` (hoje `className="space-y-4"` fixo; vira `cn("space-y-4", className)`). Sem variante, sem prop nova de layout.
2. `saude-hero-section.tsx`: troca os dois `grid grid-cols-1 gap-8 md:grid-cols-2` por `grid grid-cols-1 gap-x-8 md:grid-cols-12`; blocos com `md:col-span-7` e `md:col-span-5`; `md:row-span-N md:grid md:grid-rows-subgrid` (N = linhas de cabeçalho, número, medida, régua, notas, rodapé, igual ao mockup `.blk { grid-row: span 4; subgrid }`; **o mockup usa 4 faixas por bloco: copiar os números dele**). Divisor "hoje" = `col-span-12`.
3. `SaudeDestaqueOrigem` ganha a anatomia do `AnswerBlock`: **recomendação: usar o próprio `AnswerBlock` com `className`** para a origem (mesma ordem de leitura, mesmo ritmo), com o número em `stat-value-lg`? **Não**: o D1 da 29.16 diz "um `stat-value-lg` por página, só no `AnswerBlock`" e o Julio fixou "R$ 39 em tinta". Conflito a resolver: **[DECIDIR D1]**.
4. "R$ 39": `text-ink` (sai `text-brand-text`); azul só no número da Resposta.
5. `SaudeDestaqueOrigem`: eyebrow `formatExercisePeriod(ano, isCurrentYear, partialPeriod)` com `hidden md:block`; h2 e régua alinham com a Resposta; rodapé `CardRodape` com `source` = "Portal da Transparência da Prefeitura" (`portalUrl`, `LeiLink`), `verifiedOn={dataColeta}`, ação `href="#o-que-entrou"` `actionLabel="Ver de onde veio cada parte"` (hoje o link está solto num `caption`).
6. `SaudeHeroSection`: o `CardRodape` final (SIOPS, dados abertos da Saúde e LC 141) passa a ser **só** da faixa "hoje": `source` = Ministério da Saúde (dados abertos / CNES), `verifiedOn={dataColeta}`, sem `laws`; SIOPS e LC 141 já estão no rodapé do mínimo (regra 20 atendida lá). Posicionar no mesmo eixo 7/5 (`col-span` das duas colunas, mockup `.fonte23`).
7. `semPortalMunicipal`: sem faixa "hoje", o rodapé final some; **a LC 141 continua no rodapé da Resposta**, então nada perde a fonte legal.
8. DESIGN.md: registrar "hero em grade 7/5 com subgrid" (a Saúde é a primeira página com duas respostas lado a lado) e confirmar que "azul só no número da Resposta" cobre este caso; EXPERIENCE.md: ordem de leitura do hero da Saúde.
9. Specs a ajustar/criar: `saude-destaques.spec.tsx` (origem: eyebrow só no desktop, número em `text-ink`, rodapé com portal + data + ação), `saude-minimo-destaque.spec.tsx` (className chega ao bloco), `page.spec.tsx` de /saude (ordem: Resposta, origem, divisor, rede, farmácia, Fonte; um só `stat-value-lg`), spec de varredura `answer-block-unico` (Saúde passa a ter exatamente um `lg`; sai da lista de exceções, ver item 6), spec do `AnswerBlock` (`className`).
10. Verificar 390 px e 1280 px, claro e escuro; ano fechado, em andamento, sem dados da origem.

## 4. Decisões que dependem do Julio

- **D1 (origem no `AnswerBlock`?)**: a origem do dinheiro é uma segunda "resposta" no mesmo hero. **Recomendação: não usar `AnswerBlock` na origem.** Manter `SaudeDestaqueOrigem` como bloco próprio com a **mesma anatomia e o mesmo ritmo** (SectionHeader com eyebrow, número em `stat-value` tinta, medida, régua, nota, `CardRodape`), alinhado por subgrid. Mantém a regra "um `stat-value-lg` por página" e o "só `className`" que o Julio fixou para o `AnswerBlock`.
- **D2 (rótulo da Fonte da origem)**: usar "Portal da Transparência da Prefeitura" (o mesmo da seção "Quanto entrou no Fundo") com `verifiedOn`. **Recomendação: sim**; é a fonte real e fica igual na seção de baixo.
- **D3 (OG das outras páginas)**: **Recomendação:** nesta story só `/obras`; as demais ficam registradas num único item do `deferred-work.md` "alinhar OG ao vocabulário do glossário" (despesas, educação, licitações, orçamento, pessoal, previdência, receitas, saúde), porque cada uma muda a imagem de compartilhamento e pede conferência visual própria. Se o Julio preferir fechar já, é uma tabela de trocas pequena e sem lógica.
- **D4 (títulos do alerta de aporte)**: além do corpo e do rótulo pedidos, os títulos "Inadimplência no Aporte Atuarial (RPPS)" e "Auditar Aporte Atuarial" também afirmam algo que o dado não prova. **Recomendação:** trocar junto, tom de indício, validar com `editor-cidadao` e `jurista-fiscal`.
- **D5 (Fonte da home)**: **Recomendação:** card com dado do portal mostra "Fonte: {oficial} · {lei se há limite legal} · verificado em {data}" e "Ver detalhes"; card só com dado oficial externo fica como está (sem data inventada). Só adicionar data onde ela existe no DTO.
- **D6 (títulos de `EmendasSection`)**: se Educação e Receitas usam o `TITULO_PADRAO`, a mudança alcança as duas. **Recomendação:** passar a pergunta com a área como parâmetro ("... destinadas à {área} em {ano}?") em vez de fixar "Saúde" no padrão.

## 5. Item 6: `deferred-work.md` da epic 29

Cabem aqui por serem pequenos (sem escopo novo):

| Entrada | Ação nesta story |
|---|---|
| 29.2: `textoDadosAte` "morto" | **Fechar como incorreta**: a função é usada; conferir só se "Coletado em" ainda aparece em tela e alinhar para "dados até". Remover a nota do ledger. |
| 29.2: título do `AvisoFonte` "Fonte: {descricao}" não diz o problema | **Fechar** (candidata declarada à 29.12): título passa pelo `editor-cidadao`, ex.: "Dados possivelmente desatualizados" (grave) e linha curta no leve; `nao_monitorado` sem banner fixo. Mexe só em `aviso-fonte`. |
| 29.8: link "Ver no mapa" descarta `?busca=` | **Fechar**: preservar os params ativos ao montar o href (1 helper + 1 teste). |
| 29.16: `answer-block-unico.spec.ts` ainda lista páginas não migradas | **Fechar** se as Ondas 2-4 da 29.16 já migraram tudo (confirmar com `git log`); senão deixar. |
| 29.8: rodapé repetido 4x em `obras/page.tsx` | **Não fechar**: precisa de decisão de anatomia (rodapé único por página). Fica. |
| 29.9/29.16: "fronteira cliente/servidor" | Verificar se `saude-hero-section.tsx` (servidor) importa `saude-minimo-destaque.tsx` (`"use client"`, usa `useState`) como hoje; o hero novo **não pode** passar função do servidor para o cliente. Teste de fronteira da Saúde (nos moldes de `obras/fronteira-cliente-servidor.spec.ts`): **adicionar** (pequeno, protege o item 1). |
| 29.16: `CardRodape stackOnMobile` diferente entre páginas | **Não mexer** sem decisão; a origem da Saúde usa sem `stackOnMobile` (ação curta). Registrar a regra: usar `stackOnMobile` só quando a ação é longa (CSV). |
| 29.3/29.4/29.5/29.6/29.7/29.9: OG, prints manuais, rateio, dbt, régua do aporte, `saldoRecursosLivres`, renomear `totalAporteExigido`, ramo morto de `SaldoCaixaEntidadesSection` | **Ficam**: ou são dados/dbt, ou limpeza própria, ou verificação manual. Itens de dbt dependem de `make test` completo. |
| 29.15: CGU sem linhas para 3 portais | **Fica** (precisa `elt/extract`, decisão do Julio). |

## 6. Riscos

1. **Subgrid + altura**: alinhar por linha exige que os dois blocos tenham o mesmo número de faixas. Origem sem régua (sem dados) deixa a faixa vazia; testar com `totalEntrada = 0`.
2. **Regra de `stat-value-lg`** (varredura da 29.16): qualquer escorregada na origem quebra o teste. Por isso D1.
3. **Fronteira servidor/cliente**: `SaudeMinimoDestaque` é cliente; o hero é servidor. `className` é string, serializável; não passar `ReactNode` com função.
4. **Linha de Fonte final**: remover SIOPS/LC 141 dela só é seguro se o rodapé do mínimo renderizar sempre (hoje renderiza). Cidade com `resultado = sem_dado`: o `AnswerBlock` ainda mostra o rodapé (conferir no spec).
5. **Texto do Radar** é vocabulário jurídico-fiscal sensível: `editor-cidadao` obrigatório e `jurista-fiscal` para o título; sem "inadimplência".
6. **Inventário da home** feito por código, não por renderização; o implementador confere nos testes de `situacao-cidade` e no browser (390 px).
7. **`EmendasSection`** compartilhado: mudar o padrão altera Educação e Receitas (D6).
8. Regra 23: nenhum município, UF ou ano fixo em título, rótulo ou teste; títulos novos usam `{ano}` e `pickTense`.
9. Regra 19: commits em Conventional Commits minúsculos, sem número de story.

## 7. Ordem de implementação e verificação

1. `className` no `AnswerBlock` + spec. 2. Hero da Saúde (grade, origem, divisor, rodapés) + specs + DESIGN/EXPERIENCE. 3. Títulos do "Para fiscalizar". 4. OG de /obras. 5. Radar (texto, rótulo, títulos; social/newsletter). 6. Fonte da home. 7. Itens pequenos do ledger. 8. `llms` pelos templates + `llms:generate`; glossário (`reservado no orçamento` já definido, acrescentar "parada/em andamento" se faltar).

Verificação: `pnpm test` e `pnpm typecheck` (apps/web e packages/db/ui). Sem dbt, sem mexer em banco. Prints 390 px e desktop, claro e escuro, ano fechado e em andamento, Porciúncula e cidade sem portal, são manuais.

## 8. Fora de escopo

dbt e `packages/db` (nomes `aporte_exigido`, severidade do alerta), OG de outras páginas (D3), rodapé único das Obras, régua histórica do aporte, `modal-dialog`.

## Implementation Notes

### Item 1: hero da Saúde (feito)
- Origem sem `AnswerBlock` (D1), `AnswerBlock` só ganhou `className`. Blocos do hero usam `BLOCO_EM_QUATRO_FAIXAS` (subgrid de 4 faixas; a última filha vai à faixa 4). Rede e Farmácia passaram a `SectionHeader` (h2, mesma régua); o "Ver detalhes" do mínimo e o alerta ficam na faixa 5 sob a Resposta.
- Fonte da origem: "Portal da Transparência da Prefeitura" + verificado em (D2). Fonte final só da faixa "hoje" (dados abertos da Saúde); SIOPS e LC 141 ficam no rodapé da Resposta; sem portal municipal o rodapé final some.
- Sem texto novo de cidadão neste item (títulos e rótulos já existiam).

### Itens 2 a 6 (feito)
- **Sem portal municipal (hero):** a rede de leitos vira bloco `standalone` ao lado da Resposta (5 col, sem herdar as 4 faixas), com o eyebrow "Hoje, não muda com o ano escolhido" e a Fonte do cadastro no rodapé; sem faixa "hoje" nem Farmácia. Com portal nada mudou. A Farmácia virou link no rodapé do bloco (`CardRodape href`), e o `CardRodape` ganhou `narrow` (respiro de 12 px, ação que quebra balanceada ao lado de Fonte, sem quebra quando não há Fonte, pilha de 44 px no celular).
- **Item 2:** `Como o Fundo contrata/contratou em {ano}?` e `Que emendas parlamentares estão/foram destinadas à saúde em {ano}?` (só /saude passa o título; Educação e Receitas já passavam o próprio, então o padrão de `EmendasSection` ficou como está). Textos pelo editor-cidadao.
- **Item 3 (OG):** só `/obras` ("Em andamento", "Paradas", "Nenhuma parada"). As outras ficam no ledger (D3).
- **Item 4 (Radar):** corpo "…repassou {obs} ao instituto de previdência. Tinha reservado {esp} no orçamento para o aporte atuarial, e o repasse ficou {desvio}% abaixo do reservado."; título "Aporte ao instituto abaixo do reservado"; rótulo do esperado "Reservado no orçamento"; selo "Reservado x repassado"; ação "Conferir o repasse do aporte". Todos pelo editor-cidadao (tom de indício; sem "inadimplência", "exigido", "quitou", "déficit"). Sem `packages/db`, dbt ou seed: nomes `aporte_exigido`/`totalAporteExigido` e `tipo_anomalia` ficam. `llms-full` pelo template e `llms:generate`. Social/newsletter usam o mesmo texto do Radar (não havia frase própria).
- **Item 5 (home):** `TemaCard` aceita `leis`; Saúde e Educação mostram a lei do limite na linha de Fonte, depois da fonte oficial. Data só onde o DTO tem (ver ledger).
- **Item 6 (ledger):** fechados: título do `AvisoFonte` ("Dados possivelmente desatualizados" + "Fonte: …" no corpo; `nao_monitorado` já era linha leve), `textoDadosAte` (não era código morto: agora "Verificado em …"), "Ver no mapa" preserva `?busca=`, OG de /obras, rótulos do Radar, lista do `answer-block-unico`. Teste de fronteira servidor/cliente da Saúde criado. Ficam: rodapé repetido nas Obras, itens de dbt/dados, CGU, OG das outras páginas.

### Correções da review
- **Texto do alerta de aporte:** consultado o jurista-fiscal (parecer de apoio, sem MCP: o seed de constantes não tem a Lei 9.717/1998). O texto afirma só o que o dado prova: "repassou" = pago no ano no elemento 97; "reservado" = valor empenhado, não a dotação; a ressalva "o pagamento pode ocorrer depois" fica em frase curta. O verbo de fechamento é "indício a conferir" (ano fechado) e "a acompanhar" (ano em andamento, com "até agora", escolhido por `mesFinal < 12`). Redação final pelo editor-cidadao. **Pendente (NÃO VERIFICADO):** que o art. 1º da Lei 9.717/1998 fundamenta o alerta; o link mostra as regras gerais dos RPPS, não fixa valor de aporte. Um advogado humano confirma.
- **Exemplo de texto final** (card e post usam o mesmo `textoFactual`): "Em 2024, a Prefeitura repassou R$ 650,0 mil ao instituto de previdência. Tinha reservado R$ 1,0 mi no orçamento (valor empenhado, não a dotação) para o aporte atuarial, e o repasse ficou 35% abaixo do reservado. É um indício a conferir: o pagamento pode ocorrer depois." O card mostra "Variação: -35%" à parte, e o post "• Variação: -35%": o "abaixo" aparece uma vez, no texto. Vocabulário "reservado" mantido (aprovado pelo Julio).
- **Decisões aceitas (registro):** o `whitespace-nowrap` da data no `CardRodape` vale para todo rodapé do portal (a data nunca parte no meio); `narrow` + `stackOnMobile` nos quatro rodapés do hero são intencionais (bloco estreito 7/5).
- **llms/glossário:** textos antigos de "inadimplência", "exigido por lei municipal" e "Coletado em" reescritos pelos templates; `llms:generate` rodado. Os "mínimo exigido" que restam são o limite legal de saúde e educação.
- **Ledger:** o post social ("ALERTA CRÍTICO", "audite as contas", "Valor Esperado (Referência)") é gabarito genérico de todos os alertas e não leva "indício, não conclusão" próprio; o `textoFactual` do alerta de aporte já traz. Revisar o gabarito do post numa story de social.
