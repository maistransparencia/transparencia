---
title: 'Licitações: lista de linhas na Resposta, tabela em "Para fiscalizar"'
type: 'feature'
created: '2026-12-10'
status: 'done'
baseline_commit: 'e9312590a28f2f7daf6a8c1069660573694a8b75'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/DESIGN.md'
  - '{project-root}/EXPERIENCE.md'
  - '{project-root}/docs/glossario-cidadao.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Em `/licitacoes`, "O que a Prefeitura está comprando por licitação?" e "Quais contratos de serviço estão valendo?" respondem com uma `DenseTable` (colunas, ordenação, CSV): o cidadão recebe uma planilha, não uma resposta.

**Approach:** Cada uma das duas seções mostra uma lista curta de linhas (nome da compra, situação, valor à direita, "Ver detalhes" no modal) e termina com "Ver todas…", que leva à `DenseTable` completa, agora recolhida em "Para fiscalizar". Nenhuma informação sai da página.

**Decisões (Julio, 2026-12-10):**
1. Lista de linhas no corpo; `DenseTable` com ordenação e CSV (sem busca própria) em "Para fiscalizar", recolhida, título em pergunta e resumo com número.
2. A lista mostra as **5 maiores** do exercício selecionado (`?ano=`), sem paginação: licitações por valor estimado (`valorEstimado ?? valor`); contratos pelo maior reservado do ano (`totalEmpenhado`; ver Change Log de 2026-12-11). Com 5 ou menos, mostra todas.
3. Abaixo de cada lista, **sempre** um link para a tabela completa ("Ver todas as {n} licitações"), por âncora: o `CollapsibleSection` abre e rola sozinho com `#id`. O link fica mesmo com 5 ou menos, por causa da ordenação e do CSV.
4. A lista de compras das cidades sem provedor municipal (`ContratosTcePage` / `filtered-list`) fica fora; vira story própria da Epic 29 (criada pelo orquestrador).
5. Spec mantida com ~2,6 mil tokens, sem enxugar.
6. A descrição de "O que a Prefeitura está comprando por licitação?" deixa de dizer que itens e descrição vêm do PNCP: a API do PNCP está desligada desde 2026-12-02 e as compras vêm só do repositório de arquivos do ComprasGov, que não traz compras feitas em Licitanet, BLL ou Portal de Compras Públicas (caso de Porciúncula: 0 compras com origem PNCP e 0 com itens no banco local).

## Boundaries & Constraints

**Always:**
- Linha da licitação: `objeto` como veio da fonte (CAIXA ALTA inclusive, sem reescrita) com `line-clamp-2` e `title` com o texto inteiro; `Badge` da situação + modalidade em `caption`; valor à direita (`valorEstimado ?? valor`, "Não divulgado" sem valor, "empenhado" em `caption` para `empenhos_do_portal`); botão "Ver detalhes" (estilo `link`, `min-h-11`) que abre o mesmo modal. Mesma linha no celular e no desktop.
- Linha do contrato: `objetoDescricao` (mesmo clamp), fornecedor em `caption`, `Badge` da situação, valor à direita com rótulo "Reservado em {ano}" (`totalEmpenhado`; "Reservado em anos anteriores" quando `origemReservado = restos_a_pagar`) e, abaixo, "entregue R$ X · pago R$ Y" na mesma base do reservado (`totalLiquidadoBaseEmpenhado`, `totalPagoBaseEmpenhado`); "Ver detalhes" abre `ContratoDetalhesModal`. A lista usa só contratos `em_execucao`, ordenados pelo reservado (maior primeiro). Sem "Falta pagar" (Change Log de 2026-12-11).
- Fim de cada lista: `CardRodape` só com ação ("Ver todas as {n} licitações" / "Ver todos os {n} contratos"), `href="#todas-licitacoes"` / `#todos-contratos`; aparece sempre que a lista tem ao menos um item (com 1 item: "Ver na tabela completa").
- O modal e a URL ficam com a instância do corpo (`observarUrl`): `?numero=`, `?contratoNumero=`, eventos `licitacao:selected`/`contrato:selected` da busca e o "Voltar ao Contrato" continuam funcionando para qualquer item, mesmo fora das linhas mostradas. A instância da tabela não observa a URL, mas seu "Ver detalhes" abre o modal e grava o parâmetro como hoje.
- Deep link abre também o item recolhido da tabela correspondente (`defaultOpen={Boolean(numero)}` / `Boolean(contratoNumero)`, como `/saude` e `/educacao`).
- Itens em "Para fiscalizar" (textos revisados pelo `editor-cidadao`): "Quais são todas as licitações em andamento?" — resumo "{n} licitações, com ordem por coluna e planilha para baixar"; "Quais são todos os contratos de serviço que estão valendo?" — resumo "{n} contratos, com filtro pela situação e planilha para baixar". Filtro de situação (pílulas) fica só na tabela.
- Descrição de `ParaFiscalizarSection`: "Para conferir caso a caso: as listas completas de licitações e contratos (com planilha para baixar), as compras grandes sem licitação e os processos que só aparecem nos pagamentos." A zona passa a renderizar sempre que houver licitações ou contratos.
- Nova descrição de "O que a Prefeitura está comprando por licitação?" (revisada pelo `editor-cidadao`; sai o link do Art. 174, porque o texto não cita mais a obrigação de publicar): "Compras que ainda não viraram contrato: dá para ver o que vai ser comprado antes da assinatura. Mostramos o que a Prefeitura publica no portal dela, completado pelo contrato ou pelo Portal Nacional de Contratações Públicas (PNCP) quando eles trazem mais detalhes. A lista de itens só aparece quando encontramos a compra nos dados abertos do PNCP." Os selos "PNCP" e "Contrato Local" continuam.
- Glossário: nova entrada "Sem processo informado" (contrato registrado sem o número do processo de licitação; entra em "sem licitação própria" porque não dá para ligá-lo a uma licitação; pode ser falha de registro, não prova compra sem licitação; não usar "sem licitação", "compra irregular"); "Sem licitação própria" passa a terminar com "…ou contrato sem processo informado".

**Never:** mudar `SaudeContratacaoSection` nem a instância "Que compras foram pagas sem aparecer na lista de licitações?" (default da nova prop = comportamento atual); paginação ou "mostrar mais" dentro da lista; mudar queries de `@transparencia/db`; ids duplicados na página; literal de município, UF ou ano; editar `apps/web/public/llms*.txt` à mão; mexer no texto das cidades sem provedor municipal no llms (story própria).

## I/O & Edge-Case Matrix

| Cenário | Estado | Esperado |
|---|---|---|
| Lista longa | 37 licitações | 5 linhas + "Ver todas as 37 licitações"; tabela recolhida com 37 |
| Lista curta | 3 licitações | 3 linhas + "Ver todas as 3 licitações"; tabela continua em "Para fiscalizar" |
| Vazia | 0 licitações | mensagem atual de lista vazia no corpo; sem item na zona |
| Deep link fora das linhas | `?numero=` do 30º item | modal abre; item da tabela vem aberto |
| Contratos só concluídos | 0 `em_execucao`, 3 no total | corpo diz que nenhum contrato está em execução + "Ver todos os 3 contratos" |

</frozen-after-approval>

## Code Map

- `apps/web/app/[portalSlug]/licitacoes/page.tsx:320-400` -- monta as duas seções e o `ParaFiscalizarSection` (hoje condicional a `acimaLimiteGaps`/derivadas). Precedente de `defaultOpen`: `saude/page.tsx:273`.
- `apps/web/components/licitacoes-em-andamento-section.tsx` -- props `sectionId`, `observarUrl`, `hideHeader` (l. 40-56); `handleOpenRowDetails` (l. 251, `pushState ?numero=`, hash `licitacoes-em-andamento`); deep link/eventos (l. 339-568, só com `observarUrl`); `renderLicitacaoMobileRow` (l. 878) é a base da linha; `<section aria-labelledby>` fixo (l. 949) — com `hideHeader`, não apontar para heading de outra instância; `DenseTable` l. 1014; modal l. 1074.
- `apps/web/components/contratos-servicos-vigentes-section.tsx` -- sem `observarUrl`/`hideHeader`/`sectionId` (criar); `id="contratos-servicos-vigentes"` fixo (l. 533; o "Voltar ao Contrato" da licitação usa esse hash); pílulas de situação l. 550-583; linha mobile l. 592-640 é a base; retorna `null` sem contratos.
- `apps/web/components/saude-contratacao-section.tsx:92` -- usa `LicitacoesEmAndamentoSection hideHeader`; não muda.
- `packages/ui/src/components/card-rodape.tsx` -- só `href` + `actionLabel` renderiza a ação sem linha de fonte.
- `packages/ui/src/components/collapsible-section.tsx` -- abre com `#id`/`hashchange`/`defaultOpen`; via `apps/web/components/section-with-header.tsx` (`summary`).
- `elt/transform/models/intermediate/int_licitacoes.sql:94-120` -- origem real do objeto (`fonte_objeto`): PNCP/ComprasGov (`stg_pncp__compras`) > contrato local > portal municipal (`municipal`); itens só de `stg_pncp__itens`. Não há prioridade TCE-RJ.
- `apps/web/llms/llms.template.txt:37` e `apps/web/llms/llms-full.template.txt:239-248` -- descrevem a seção como tabela com ordenação e a hierarquia "PNCP > Contrato Local > TCE-RJ > Sistema Municipal"; gerar com `pnpm --filter web llms:generate`.
- `elt/transform/models/marts/metrics/fct_licitacoes_metricas.sql:131-156` -- "sem processo informado" = `fct_contratos` sem `licitacao_numero` (`gap_licitacao`/`sem_licitacao`), contado em `taxaContratacaoDireta` (`licitacoes/view-model.ts:34`).

## Tasks & Acceptance

**Execution:**
- [x] `apps/web/components/licitacoes-em-andamento-section.tsx` -- prop `view: "lista" | "tabela"` (default `"tabela"`); `"lista"` renderiza as 5 primeiras de `tableData` (já ordenado por valor) como linhas + `CardRodape`; `"tabela"` mantém a `DenseTable` -- reusa ordenação, modal e deep link sem duplicar.
- [x] `apps/web/components/contratos-servicos-vigentes-section.tsx` -- mesmas props (`view`, `observarUrl` default `true`, `hideHeader`, `sectionId`); pílulas só em `"tabela"`; listeners de URL/eventos só com `observarUrl`.
- [x] `apps/web/app/[portalSlug]/licitacoes/page.tsx` -- corpo com `view="lista"`; em "Para fiscalizar", `SectionWithHeader` `id="todas-licitacoes"`/`"todos-contratos"` com `summary`, `defaultOpen` pelo deep link, instâncias `view="tabela" hideHeader observarUrl={false}` e `sectionId` próprio; nova descrição; zona renderiza com qualquer lista.
- [x] `apps/web/llms/llms.template.txt`, `apps/web/llms/llms-full.template.txt` -- descrever as 5 maiores no corpo e as tabelas completas em "Para fiscalizar"; corrigir a hierarquia (PNCP lido dos arquivos do ComprasGov, só compras feitas nessa plataforma; depois contrato; depois portal municipal; sem TCE-RJ); rodar `pnpm --filter web llms:generate` -- regra 12.
- [x] `docs/glossario-cidadao.md` -- entrada "Sem processo informado" e ajuste de "Sem licitação própria".
- [x] `EXPERIENCE.md` -- registrar a lista de linhas em Component Patterns; fechar o `[NOTE FOR UX]` da `expandable-row` (a lista não tem resumo inline: "Ver detalhes" vai direto ao modal; o accordion fica na tabela). `DESIGN.md`: papel da linha (sem token novo).
- [x] Specs (`licitacoes-em-andamento-section.spec.tsx`, `contratos-servicos-vigentes-section.spec.tsx`, `licitacoes/page.spec.tsx`) -- cobrir a matriz, CAIXA ALTA preservada com clamp, um modal só por clique, e `/saude` inalterado.

**Acceptance Criteria:**
- Given `/licitacoes` de cidade com provedor municipal, when a página carrega, then o corpo não tem `DenseTable` nem botão de CSV, e "Para fiscalizar" tem as duas tabelas recolhidas com ordenação e CSV, sem campo de busca.
- Given a busca do topo seleciona uma licitação ou um contrato, when o evento chega, then o modal abre uma única vez.
- Given o modal de licitação aberto a partir de um contrato, when "Voltar ao Contrato", then o modal do contrato reabre.
- Given `/saude` com `?numero=`, when a página carrega, then o comportamento é o de hoje.

## Implementation Notes

- As duas tabelas de "Para fiscalizar" passam `hideSearch`: a busca do topo já procura licitações e contratos. `ContratosServicosVigentesSection` ganhou a prop `hideSearch` (padrão `false`); `LicitacoesEmAndamentoSection` já tinha (padrão `true`).
- Com `hideHeader`, a `<section>` de licitações não leva `aria-labelledby`; com cabeçalho, o id do título passa a ser `${sectionId}-heading`.
- O link "Ver todos os {n} contratos" aparece sempre que há contratos (inclusive sem nenhum em execução, conforme a matriz); o de licitações só com ao menos uma licitação.
- Ids das instâncias da tabela: `todas-licitacoes-tabela` e `todos-contratos-tabela`; o corpo mantém `licitacoes-em-andamento` e `contratos-servicos-vigentes`.

## Spec Change Log

- 2026-12-11 (Julio, segunda review da janela do contrato): (1) A faixa vira "Desde o início do contrato até {ano}" (editor-cidadao: sem repetir o período no título; o início está na vigência, e "Os dados começam em {a}." segue quando cabe). `historicoDoContrato` recebe o ano do seletor e soma reservado e pago só até ele; o percentual sobre o contratado segue o mesmo corte (2893/24: `?ano=2026` → 2023–2026, R$ 5,40 mi / R$ 4,16 mi, 53%; `?ano=2024` → 2023–2024, R$ 1,93 mi / R$ 1,93 mi, 24,75%). (2) Mart ganhou `total_pago_restos_sem_processo` (NOT NULL, ≥ 0): parte do caixa que veio de restos a pagar do fornecedor sem número do processo, rateada; só existe quando o contrato casa pela licitação (2893/24: R$ 138 mil em 2024, R$ 592 mil em 2026). Com a marca em algum ano até o ano escolhido, a faixa mostra uma vez: "A tabela do processo soma só o que traz o número do processo. Aqui entram também as contas de anos anteriores (restos a pagar), que chegam sem esse número." Sem a marca, a nota não aparece. Seed de teste do db preenche a coluna (padrão 0).

- 2026-12-11 (Julio, janela do contrato; analista Mary, contador-publico e editor-cidadao): o `ContratoDetalhesModal` mostrava só o recorte do ano sem avisar. Agora, de cima para baixo: (1) "Valor contratado com aditivos" (`valorContrato + valorAditado`, com o original e os aditivos e a nota "Soma do valor original com os aditivos informados pela Prefeitura."; o campo "aditado" do portal não diz se é soma ou novo total, por isso a nota). (2) "Desde o início do contrato ({primeiro}–{último ano com dados})": reservado = soma do `total_empenhado` dos anos com `origem_reservado = exercicio` (sem os restos, que repetiriam o empenho antigo); pago = soma do caixa (`total_pago`, com os restos a pagar sem número do processo); percentual pago sobre o contratado com aditivos. **O entregue e o "entregue e não pago" não entram nessa faixa**: nos restos a pagar o liquidado repete o que já tinha sido entregue no ano anterior (no 2893/24, somar dava R$ 621 mil de "entregue e não pago" inexistentes). Decisão (a) com conciliação: 2023 entra (a vigência começa em 29/03/2023; empenhos sem o número do processo, ligados pelo fornecedor, R$ 267 mil), com a nota de estimativa e o reservado só pelo número do processo (R$ 5,13 mi, igual à tabela "Empenhos do processo"); para isso o mart ganhou `vinculo_reservado` (`processo`, `fornecedor`, `sem_empenho`). Caso 2893/24: reservado R$ 5,40 mi, pago R$ 4,16 mi, 53% de R$ 7,79 mi (o "42%" do pedido usava só o processo e sem restos). Sem histórico (outras fontes), a faixa não aparece. (3) "Só em {ano}": reservado, entregue, pago e entregue e não pago na mesma base, "Pago sobre o reservado em {ano}", nota "Valores de {ano}." e, quando o reservado do ano veio pelo fornecedor, nota de estimativa. Rótulos do ano passam de "Empenhado/Liquidado" para "Reservado/Entregue". Home: rodapé do card de contratos passa a "{valor} reservados em {ano} para contratos de serviço vigentes". Totais da vida do contrato vêm de uma subconsulta agregada no próprio `getContratosServicosVigentes` (sem mart novo).

- 2026-12-11 (Julio, review da correção pós-merge): (1) Newsletter, bot e imagem de compartilhamento seguem com o caixa (`total_pago`), com o rótulo "Pago no ano (inclui contas de anos anteriores)" ("Pago no ano (inclui anos anteriores)" no card); o alerta da home passa a "Contratos ainda sem pagamento do valor reservado" (mesmo critério: nada pago do reservado, na mesma base). (2) `fct_licitacoes_itens.empresa_id` pelo CNPJ do órgão comprador no PNCP (`dim_orgao.cnpj`); nulo sem correspondência. `getLicitacaoItens` filtra por `empresaId` aceitando itens sem entidade, e `itensDaLicitacao` (`@transparencia/db`, sem acesso ao banco) aplica a mesma regra ao lote chaveado por número. (3) `fct_contratos_servicos_vigentes.origem_reservado` (`exercicio`, `restos_a_pagar`, `sem_empenho`); a linha diz "Reservado em anos anteriores" quando o reservado vem dos restos (Porciúncula/2026: 160 do ano, 5 de restos, 17 sem empenho). **Ponto da review registrado:** um contrato de ano já fechado com empenho no ano e nada liquidado nesse empenho vira `inexecutado`, mesmo que tenha recebido pagamentos de restos a pagar no ano, porque a situação usa a mesma base do reservado.

- 2026-12-11 (Julio, após o merge; contador-publico e editor-cidadao): "Falta pagar" (empenhado − pago) saiu da linha do contrato porque mistura o que ainda não foi entregue com o que foi entregue e não pago. Linha: "Reservado em {ano}" (`totalEmpenhado`) e "entregue R$ X · pago R$ Y"; lista ordenada pelo reservado. "Entregue e não pago" (liquidado − pago) só no detalhe e na tabela de "Para fiscalizar", com a nota "Serviço já conferido, à espera do pagamento, que costuma vir depois." Nota fixa da seção: "Os valores são de {ano}, não do contrato inteiro. Quando o mesmo fornecedor tem mais de um contrato, o valor de cada um é uma estimativa." **Base dos valores:** os totais são do exercício selecionado, não acumulados desde o início do contrato, e são rateados entre contratos do mesmo fornecedor ou licitação. dbt: `total_liquidado`/`total_pago` seguem como caixa do ano (exercício + restos; agora incluem os restos sem número de licitação, rateados pelo fornecedor) e alimentam newsletter, bot e imagem de compartilhamento. As novas `total_liquidado_base_empenhado`/`total_pago_base_empenhado` (exercício; sem empenho do ano, restos) alimentam a linha, o "entregue e não pago", o `statusExecucao`, o saldo e o `totalContratosComPendencia` da home. O reservado só sobe até o entregue da mesma base (Porciúncula/2026: R$ 47,72 mi → 47,17 mi). /educacao passa a usar a mesma base em entregue, pago e saldo (Porciúncula/2026: 33 contratos, 2 mudam, saldo pendente total igual, R$ 590.485). Link do contrato para a licitação passa a levar a entidade (`&entidade=`), porque o número do processo se repete entre entidades no mesmo ano (caso 000231/2023: Prefeitura e Fundo de Defesa Ambiental).

- 2026-12-10 (Julio, via orquestrador): (4) "A Prefeitura compra sem licitação própria?" em duas colunas no desktop: à esquerda `ShareMeter` (percentual comprado sem licitação própria, barra sobre 100%, nota atual); à direita `CountList` com "Acima do limite, sem licitação" (warn quando > 0), "Sem processo de licitação" e "Compras pela ata de outro órgão (carona)" com a nota "em {n} pagamentos reservados" (`adesaoExterna.quantidade`). O indicador separado "Pagamentos reservados por ata de outro órgão" sai (mede empenhos, não compras). Peças novas em `packages/ui` (`share-meter.tsx`, `count-list.tsx`), registradas no DESIGN.md; `StatRow` (sem uso) removido. (5) `/licitacoes` (só cidades com portal municipal) ligada ao frescor das fontes como `/despesas`: fonte `portal_municipal` via `loadSourceFreshnessOrEmpty` no loader e `buildSourceSeal` no view model; `AvisoFonte` filho do `PageHeader`; `CardRodape` com a linha de Fonte no fim de cada bloco (nas listas, na mesma linha do "Ver todas…"). `ContratosTcePage` fica para a 29.13.

- 2026-12-10 (Julio, após ver os prints): (1) descrições de "A Prefeitura compra sem licitação própria?" e "O que a Prefeitura está comprando por licitação?" enxugadas pelo `editor-cidadao`; o texto da Decisão 6/Always foi substituído por "Compras que ainda não viraram contrato: veja o que vai ser comprado antes da assinatura. Os dados vêm do portal da Prefeitura, completados pelo contrato ou pelo Portal Nacional de Contratações Públicas (PNCP), que traz a lista de itens quando tem a compra." (2) No celular a linha deixa o nome com a largura toda e o valor desce para a linha da situação. (3) Lista sem borda inferior, para não dobrar com a do `CardRodape`.

- 2026-12-10 (Julio, via orquestrador, durante o review): as duas tabelas de "Para fiscalizar" ficam sem campo de busca. A busca do topo (`LicitacoesSearchBar`) já procura licitações e contratos e abre o item; uma segunda busca na tabela confunde. Continuam ordenação, CSV, paginação e deep link.
- 2026-12-10 (Julio, decisão do review): a linha do contrato na lista mostra "Falta pagar" (`saldoPendente`), igual ao critério da ordem e à frase da seção; o empenhado fica na tabela e no detalhe. Entrada "Saldo a pagar do contrato" no glossário.

## Review Triage Log

### Review Findings

- [x] [Review][Decision] Valor da linha do contrato — a lista agora ordena pelo saldo a pagar, mas a linha mostra "Reservado para pagar" (`totalEmpenhado`, que inclui o já pago). Um contrato com R$ 1 mi empenhado e R$ 100 mil a pagar pode aparecer abaixo de outro com R$ 300 mil empenhados e nada pago, e o número na tela parece contradizer a ordem. Resolvido: opção 1, "Falta pagar" com `saldoPendente`.
- [x] [Review][Patch] Lista de contratos na ordem da query (pago asc), não pelo maior valor a pagar [apps/web/components/contratos-servicos-vigentes-section.tsx:566] — ordena por `saldoPendente` desc; teste com saldos fora de ordem.
- [x] [Review][Patch] "Ver todos os 0 contratos" apontava para âncora que não é renderizada [apps/web/components/contratos-servicos-vigentes-section.tsx:620] — link só com ao menos um contrato.
- [x] [Review][Patch] Tabela vazia mostrava o código cru `"em_execucao"` (alcançável pelo link quando nenhum contrato está em execução, comum em anos passados) [apps/web/components/contratos-servicos-vigentes-section.tsx:690] — rótulo em português.
- [x] [Review][Patch] DESIGN.md dizia "sem linha de fonte" no fecho da `row-list`, contra a decisão (5) do Change Log [DESIGN.md:450]
- [x] [Review][Patch] EXPERIENCE.md dizia "mesma linha no celular e no desktop", contra a decisão (2) do Change Log [EXPERIENCE.md:106]
- [x] [Review][Patch] Teste das 5 maiores licitações só usava entrada já ordenada [apps/web/components/licitacoes-em-andamento-section.spec.tsx] — teste com valores embaralhados e `valorEstimado` nulo.
- [x] [Review][Patch] Teste da página não conferia a escala do `share` do ShareMeter [apps/web/app/[portalSlug]/licitacoes/page.spec.tsx] — `aria-valuenow="10.4"`.
- [x] [Review][Defer] Tabela aberta pelo deep link não destaca nem revela a linha pedida (o estado de destaque fica na instância do corpo) [apps/web/app/[portalSlug]/licitacoes/page.tsx:370] — deferred: consequência do desenho de duas instâncias; o modal abre certo.
- [x] [Review][Defer] Voltar/Avançar com modal aberto pela instância da tabela (`observarUrl={false}`) pode deixar dois modais [apps/web/app/[portalSlug]/licitacoes/page.tsx] — deferred: padrão já existente em "compras só nos empenhos".
- [x] [Review][Defer] Licitações e contratos serializados duas vezes no payload (lista + tabela) [apps/web/app/[portalSlug]/licitacoes/page.tsx] — deferred: custo do desenho de duas instâncias; medir antes de otimizar.
- [x] [Review][Defer] ShareMeter mostra 0,0% quando o ano não tem total por modalidade nem alerta [apps/web/app/[portalSlug]/licitacoes/view-model.ts:65] — deferred: fallback 0 pré-existente na view model.
- [x] [Review][Defer] Sem teste de /saude inalterado nem de "Voltar ao Contrato" com as duas instâncias montadas — deferred: código não muda /saude; leitura confirma o fluxo do "Voltar".

Rejeitados:
- Fonte `portal_municipal` fixa e texto "portal da Prefeitura" para cidades sem portal: a seção só existe em cidades com portal municipal (Change Log 5); as demais ficam para a 29.13.
- Art. 174 removido da descrição: decisão registrada (Decisão 6 / Change Log).
- Jargão "pagamentos reservados" na nota da carona: decisão (4) do Change Log.
- `R$ 0` lido como "Não divulgado": mesma regra da tabela; licitação com valor zero não é divulgação real.
- Cabeçalho "37 de 40 contratos" na lista: lê-se como em execução de total; cosmético.
- `?numero=` legado de contrato abre a tabela de licitações: link antigo, o modal certo ainda abre.
- Busca das tabelas sem teste: a busca saiu das tabelas (decisão do Julio durante o review).

### Review Findings (correção pós-merge, 2026-12-11)

- [ ] [Review][Decision] Caixa do ano fora de /licitacoes — newsletter, bot e OG somam `total_pago` (caixa, inclui restos) com rótulo "Total Pago"/"Pago", e o alerta da home "Contratos sem pagamento registrado" conta pelo pago da mesma base: um contrato que recebeu restos no ano aparece como "sem pagamento registrado".
- [ ] [Review][Decision] Itens da licitação sem entidade — `getLicitacaoItens` e `getLicitacaoItensBatch` filtram só número e ano; no caso 000231 (Prefeitura e Fundo) o modal abre o cabeçalho certo com itens das duas entidades. Corrigir pede `empresa_id` em `fct_licitacoes_itens`.
- [ ] [Review][Decision] "Reservado em {ano}" quando a base cai nos restos — sem empenho do ano, reservado, entregue e pago vêm de restos a pagar de anos anteriores, mas a linha diz "Reservado em {ano}".
- [x] [Review][Patch] Contrato de uma entidade sobre licitação de outra voltava "não encontrada" com o filtro de entidade [packages/db/src/queries/licitacoes-metrics.ts:933] — sem achado na entidade, busca sem ela.
- [x] [Review][Patch] Evento da busca sem entidade herdava `entidade` da URL de um item aberto antes [apps/web/components/licitacoes-em-andamento-section.tsx:403]
- [x] [Review][Patch] llms dizia que as linhas da tabela mostram "saldo" [apps/web/llms/llms.template.txt:37]
- [x] [Review][Patch] Testes: linha com caixa diferente da base, contagem de pendência da home, entidade antiga na URL e `entidade=` na chamada da API.
- [x] [Review][Defer] Testes de integração (seed com colunas de base ≠ caixa em `contratos-servicos-vigentes.spec.ts` e `educacao-metrics.spec.ts`; mesmo número em duas entidades e o fallback sem entidade em `licitacoes-metrics.spec.ts`) — deferred: postgres_test (5545) fora do ar.
- [x] [Review][Defer] Testes unitários dbt: base pelos restos, rateio da base entre contratos, `dl` zero caindo no fornecedor, `inexecutado` só com restos pagos — deferred: precisam do banco de teste.
- [x] [Review][Defer] Base com `dl` zero cai no total do fornecedor (`nullif` + `coalesce`), mesmo padrão do caixa [elt/transform/models/marts/fct_contratos_servicos_vigentes.sql:203] — deferred: padrão pré-existente.
- [x] [Review][Defer] CSV sem as colunas de caixa do ano; modal ainda com "Liquidado"; ordem padrão da tabela pelo caixa — deferred: baixo, sem decisão de produto.

Rejeitados (pós-merge):
- Nota de rateio sem o caso da licitação: o rateio por licitação é entre contratos do mesmo fornecedor, que a nota já cobre.
- Contrato montado da busca com "Entregue e não pago R$ 0,00": caminho raro (contrato fora da lista e da API); corrigir pede mudar o tipo do estado.
- `data-testid` repetido com as duas instâncias: a nota só existe na lista.
- `restos_sem_licitacao_fornecedor` contando duas vezes: contratos sem licitação recebem restos só pelo `df`; com licitação, só pelo `rsl`.
- `expression_is_true` de reservado ≥ entregue da base é verdade por construção: inofensivo.
- Corpo da spec (linha do contrato com "Falta pagar") desatualizado: o Change Log de 2026-12-11 vale; a regra do review não edita a spec.

### Review Findings (vida do contrato, 2026-12-11)

- [ ] [Review][Decision] "Desde o início" soma anos depois do ano escolhido — `historicoDoContrato` agrega todos os anos do mart; com `?ano=2024` a faixa mostra 2023–2026 ao lado de "Só em 2024" [packages/db/src/queries/contratos-servicos-vigentes.ts:historicoDoContrato].
- [ ] [Review][Decision] Pago desde o início pode ser estimativa sem aviso e a diferença com a tabela do processo não é explicada — o caixa inclui restos sem número de licitação rateados pelo fornecedor; `desdeInicioEstimado` olha só o vínculo do reservado; a janela explica a diferença do reservado (5,40 mi × 5,13 mi), não a do pago (4,16 mi × 3,30 mi).
- [x] [Review][Patch] Faixa do ano dizia "Reservado" quando o valor vem de restos a pagar [apps/web/components/contrato-detalhes-modal.tsx]
- [x] [Review][Patch] Rodapé da home "reservados em {ano}" somava reservado de restos de anos anteriores [apps/web/app/[portalSlug]/loader.ts]
- [x] [Review][Patch] `desdeInicioEstimado` ligava com ano de restos que fica fora da soma [packages/db/src/queries/contratos-servicos-vigentes.ts]
- [x] [Review][Patch] Aditivo negativo (supressão) era ignorado no valor contratado [packages/db/src/queries/contratos-servicos-vigentes.ts, contrato-detalhes-modal.tsx]
- [x] [Review][Patch] Contrato de outra fonte (educação) com aditivo: rótulo "com aditivos" e valor só do original [apps/web/components/contrato-detalhes-modal.tsx]
- [x] [Review][Patch] Pago acima de 100% do contratado sem explicação [apps/web/components/contrato-detalhes-modal.tsx]
- [x] [Review][Patch] Itens: CNPJ de mais de uma entidade ia para uma delas pela ordem de texto do id; CNPJ vazio; item sem compra ficava sem entidade [elt/transform/models/marts/fct_licitacoes_itens.sql]
- [x] [Review][Patch] Seed de `fct_contratos_servicos_vigentes` sem `origem_reservado`/`vinculo_reservado` (NOT NULL com contrato): quebraria três specs de integração [packages/db/tests/fixtures/seed.ts]
- [x] [Review][Patch] Sem teste de integração da vida do contrato nem do filtro de itens por entidade [packages/db/src/queries/__tests__/]
- [x] [Review][Defer] Restos pagos depois do fim da vigência ficam fora do pago desde o início (o mart só tem anos vigentes) — deferred: muda o grão do mart.
- [x] [Review][Defer] `origem_reservado`/`vinculo_reservado` repetem a expressão do `empenhado_calc` — deferred: refatorar num CTE com o banco de teste no ar.
- [x] [Review][Defer] Contrato só com restos pagos marcado `inexecutado` alimenta o alerta da home — deferred: já registrado; sem story.

Rejeitados (vida do contrato):
- `R$ 0,00` no pago sem dado: a faixa só aparece quando o histórico existe, e reservado e pago vêm da mesma linha.
- "Só em 0": `ano` é NOT NULL no mart.
- Linha com `sem_empenho` dizendo "Reservado em {ano}": mostra R$ 0,00, raro.
- Razão zero marcando `exercicio`: o valor também é zero; nada exibido muda.
- Aditivos 4,75× o original: decisão do Julio (soma com a nota "informados pela Prefeitura").
- Rótulo curto do OG ("inclui anos anteriores"): espaço do card, documentado no llms.
- Import de `@transparencia/db/src/...` no cliente: padrão já usado em outros componentes de cliente.
- `aria-label` repetindo o `h4`, barra do ano sem `role`, faixas com marcação diferente, identificadores em português: cosméticos.

## Verification

**Commands:**
- `pnpm test` e `pnpm typecheck` -- expected: verdes.

**Manual checks:**
- Prints antes/depois de `/licitacoes` em Porciúncula (390px e desktop), com e sem `?numero=` e `?contratoNumero=`.
