---
title: 'Licitações nas cidades sem portal próprio: as 5 maiores compras no corpo'
type: 'feature'
created: '2026-12-20'
status: 'ready-for-dev'
baseline_commit: ''
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/DESIGN.md'
  - '{project-root}/EXPERIENCE.md'
  - '{project-root}/docs/glossario-cidadao.md'
  - '{project-root}/_bmad-output/implementation-artifacts/spec-29-3-licitacoes-lista-de-linhas-na-resposta-tabela-em-para-fiscalizar.md'
  - '{project-root}/_bmad-output/implementation-artifacts/spec-29-10-emendas.md'
---

## Intent

**Problem:** `/licitacoes` de cidade **sem provedor municipal** (`cidadeSemProvedorMunicipal`) ainda é a página antiga: `h1` solto com `PageEyebrow`, e logo abaixo a `DenseTable` inteira de compras do ComprasGov (`ComprasPncpLista`: busca, 10 por página, CSV) numa seção com título de 17 palavras que diz "PNCP" (a API do PNCP está desligada desde 2026-12-02, `usar_api_pncp=false`; os dados vêm só dos arquivos do ComprasGov). O cidadão recebe uma planilha, não uma resposta, e a página não se parece com a das cidades que têm portal (29.3).

**Approach:** Mesmo padrão da 29.3. `PageHeader`; **uma** Resposta (`AnswerBlock`); Explicação com as **5 maiores compras do ano selecionado** em lista de linhas (`row-list`) e link "Ver todas as {n} compras"; a `DenseTable` completa (busca, ordem, CSV) vai para "Para fiscalizar", recolhida. `?compra=` continua abrindo "Detalhes da Licitação"; corte em 500 e aviso de cobertura ficam; o texto diz que só aparecem compras publicadas pelo ComprasGov.

**Fora desta story:** contratos do Tribunal de Contas (`ContratosTceSection`; ver D6); mudar queries ou dbt (ver D9); home (29.14); OG novo (D8); a página das cidades com portal municipal (29.3, não muda).

## Boundaries & Constraints

**Always:**
- Regra 27: a pergunta vem antes do dado, em linguagem comum; régua junto do número; **sem acusação** (compra por dispensa, registro de preços e valor ausente não são irregularidade). Textos pelo `editor-cidadao` (invocado na implementação; os rascunhos abaixo **não** passaram por skill).
- O texto diz o que a lista é: **só compras que a Prefeitura e órgãos municipais publicaram no ComprasGov**; compras feitas em outras plataformas (Licitanet, BLL, Portal de Compras Públicas) não aparecem. Não dizer "PNCP" como fonte lida (a API está desligada; o link "Consultar no PNCP" para o cidadão conferir pode ficar, é só link de busca).
- Regra 23: sem literal de município, UF ou ano (título, texto, teste); nenhum "2025". Teste de contra-exemplo: outro estado, histórico de 2017 a 2027.
- Um único `stat-value-lg`, dentro do `AnswerBlock` (`answer-block-unico.spec.ts` já cobre). Um único `h1` (no `PageHeader`).
- Linha da compra: `objeto` como veio da fonte (CAIXA ALTA inclusive) com `line-clamp-2` e `title` inteiro; `Badge` da situação + modalidade em `caption`; valor à direita (`valorEstimado`, "Não divulgado" sem valor ou `R$ 0`, igual à tabela); "Ver detalhes" (`link`, `min-h-11`) abre `CompraPncpModal`; "Sala de Disputa" e "Ver no PNCP" ficam só no modal e na linha expandida da tabela.
- Fim da lista: `CardRodape` com a linha de Fonte e a ação "Ver todas as {n} compras", `href="#todas-compras"`, sempre que há ao menos uma compra (com 1: "Ver na tabela completa"). O `CollapsibleSection` abre por hash.
- Deep link: `?compra=` abre o modal mesmo para compra fora das 5 e fora da página atual da tabela (`compraEmDestaque`), e abre também o item recolhido (`defaultOpen={Boolean(compra)}`). `compraNaoEncontrada` mantém o aviso "Compra não encontrada" e limpa o parâmetro.
- Modal e URL ficam com **uma** instância (a do corpo, `observarUrl`); a da tabela não observa a URL (padrão da 29.3; evita dois modais).
- Corte e cobertura mantidos: `LIMITE_COMPRAS_PNCP = 500` (`loader-tce.ts`), aviso `aviso-lista-compras-cortada`, `AlertBox` "Esta lista pode estar incompleta" (`avisoCoberturaCompras`, `somente_comprasgov`), `aviso-cobertura-pncp`, `TEXTOS_SEM_DADO_NO_ANO.verUltimoAno`. Nada disso sai; só muda de lugar (cobertura sobe para a Resposta, ver D3).
- Fronteira cliente/servidor: `compras-pncp-lista.tsx` é `"use client"` (nuqs). Importa só **tipos** do view-model (`import type`); ordenação das 5 maiores, contagem e régua são calculadas no servidor (view-model/loader) e só repassadas. `fronteira-cliente-servidor.spec.ts` (hoje em `components/obras/`) ganha ou ganha cópia para este módulo.
- `llms` só pelos modelos `apps/web/llms/*.template.txt` + `pnpm --filter web llms:generate`; **nunca** editar `apps/web/public/llms*.txt` (regra 12).
- Segurança: banco local 5544 só leitura; testes no efêmero 5545. **Nunca** `make db/test/build`, `elt/extract`, produção. Sem push, sem PR, sem worktree.
- Sem advogado/contador humano: risco aceito registrado em `deferred-work.md`; usar `contador-publico` (régua) e `editor-cidadao` de verdade.

**Never:** dois `stat-value-lg`; somar `valorEstimado` de modalidades diferentes como "total gasto" (a tela já diz que não se somam); mostrar "R$ 0" onde falta dado (usar "—"/"Não divulgado" com a causa); paginação ou "mostrar mais" dentro da lista; chamar o ComprasGov de PNCP; mudar `ContratosTceSection`, `LicitacoesEmAndamentoSection` ou a página das cidades com portal; novo mockup/artifact sem pedido do orquestrador.

## Inventário de `/licitacoes` sem provedor hoje (só leitura)

- **Rota:** `app/[portalSlug]/licitacoes/page.tsx` desvia para `ContratosTcePage` quando `cidadeSemProvedorMunicipal(portalSlug)`; consulta do TCE falhou → `SecaoIndisponivel`. `generateMetadata` único para as duas variantes. `?ano` por `parseLicitacoesContext`; `?compra=` (número de controle) lido em `loader-tce.ts`.
- **Montagem (`contratos-tce-page.tsx`, 41 linhas):** `LicitacoesTempoNaPagina` (PostHog), `PageEyebrow` "Administrativo · Exercício {ano}", `h1` "Licitações e Contratos", parágrafo "As licitações vêm do portal nacional de compras públicas e os contratos do Tribunal de Contas do Estado", `LicitacoesPncpSection`, `ContratosTceSection`.
- **`LicitacoesPncpSection` (`components/licitacoes-pncp-section.tsx`):** `SectionWithHeader id="compras-pncp"`, título "Quais compras a Prefeitura publicou no Portal Nacional de Contratações Públicas (PNCP)?", `ComprasPncpErro` (consulta falhou), `AlertBox` de cobertura ComprasGov, aviso de início da série, ano sem compras (link para o último ano com compras) e nenhuma compra em nenhum ano, aviso de corte em 500, `ComprasPncpLista`, três notas `caption`, rodapé de fonte com link "Consultar no PNCP".
- **`ComprasPncpLista`:** `DenseTable` com busca (objeto, processo, modalidade, fornecedor), ordenação (padrão `valorEstimado` desc), `pageSize 10`, CSV `compras_pncp.csv`, linha expandida (`CompraExpandida`), modal `CompraPncpModal` por `useQueryState("compra")` (push). É a única instância que observa a URL.
- **Dados (`@transparencia/db`):** `getComprasPncp({portalSlug, ano, limit})` retorna `ComprasPncpDTO` (`compras`, `comprasTruncadas`, `totais {quantidadeCompras, valorEstimado, valorHomologado}`, `ultimoAnoComCompras`, `coberturaCompras`, `avisoCoberturaCompras`); `getPrimeiroAnoComprasPncp`. **Ordem da query: `data_publicacao_pncp desc`, não por valor** (`compras-pncp.ts:324`). Em cache por `createCachedDataLoader`.
- **Sem Resposta, sem `PageHeader`, sem `AvisoFonte`, sem "Para fiscalizar".** Sem frescor de fonte para as compras.
- **Specs:** `page-tce.spec.tsx` (69 l.), `view-model-tce.spec.ts`, `loader-tce.spec.ts`, `components/licitacoes-pncp-section.spec.tsx`, `compra-pncp-modal.spec.ts`; fixtures em `fixtures-tce.ts`.
- **OG (`opengraph-image.tsx`):** único para a rota; lê `portalConfig`, `modalidades` e `contratosVigentes` dos marts **municipais**. Em cidade sem provedor esses dados não existem (ver D8).
- **llms:** `llms.template.txt` l. 37 (rota, descreve a anatomia das cidades com portal) e `llms-full.template.txt` l. 553 (§ "Cidades sem portal próprio mostram… lista única das compras que a Prefeitura publicou no PNCP… tabela com busca… 10 por página"). Ambos precisam ser reescritos (hoje dizem PNCP e tabela no corpo).
- **Consumidores do mesmo dado:** Radar/deep link `?compra=`; busca do topo; `lib/rotulos-contratacao` (`rotuloModalidade`, `rotuloSituacaoCompra`).

## I/O & Edge-Case Matrix

| Cenário | Estado | Esperado |
|---|---|---|
| Ano com muitas compras, sem corte | 137 compras, `comprasTruncadas=false` | Resposta "137 compras"; 5 linhas pelas maiores; "Ver todas as 137 compras"; tabela recolhida com 137 |
| Ano com corte | `comprasTruncadas=true`, `totais.quantidadeCompras` > 500 | Resposta usa `totais.quantidadeCompras` (todas do ano); a lista de linhas diz **"as 5 maiores entre as 500 compras mais recentes"** (ver D4); aviso de corte vai para a tabela e a nota da lista |
| Menos de 5 compras | 3 compras | 3 linhas + "Ver todas as 3 compras"; tabela continua em "Para fiscalizar" |
| 1 compra | 1 | 1 linha + "Ver na tabela completa" |
| Ano sem compras, há em outro | `semCompras`, `ultimoAnoComCompras` ≠ null | Resposta com "—" e "Nenhuma compra publicada em {ano}"; link para o último ano com compras; sem lista, sem "Para fiscalizar" |
| Nenhuma compra em nenhum ano | `ultimoAnoComCompras = null` | "—" + texto atual de `sem-compras-nenhum-ano`; link "Consultar no PNCP"; sem lista, sem "Para fiscalizar" |
| Valor ausente | `valorEstimado` nulo ou 0 | linha com "Não divulgado"; **fora** do ranking das 5 maiores (empata no fim); nunca "R$ 0" |
| Todas sem valor | nenhuma com `valorEstimado > 0` | as 5 mais recentes, ordem da query; nota "O valor não foi divulgado nestas compras" |
| Ano em andamento | `isCurrentYear` | eyebrow "(parcial, {período})"; régua diz que o ano anterior é inteiro |
| Ano fechado | ano < corrente | eyebrow "Exercício {ano}"; régua compara com o ano anterior |
| Ano anterior sem compras ou consulta falhou | — | só o número; sem régua, sem "R$ 0" |
| Cobertura `somente_comprasgov` | sempre hoje (PNCP desligado) | Resposta traz a nota "só compras do ComprasGov"; `AlertBox` "Esta lista pode estar incompleta" com `avisoCoberturaCompras` logo abaixo da Resposta |
| Cobertura PNCP completa (futuro) | `coberturaCompras` ≠ `somente_comprasgov` | texto neutro, sem a frase do ComprasGov (cobertura vem do dado, não de constante) |
| Consulta de compras falhou | `pncp = null` | `ComprasPncpErro` no lugar da Resposta; TCE segue; sem "Para fiscalizar" |
| Deep link para compra fora das 5 | `?compra=` da 40ª | modal abre; item "Para fiscalizar" vem aberto |
| Deep link inválido | sem compra | aviso "Compra não encontrada", parâmetro limpo, tudo fechado |
| Série começa depois do ano pedido | `primeiroAnoPncp` > ano | mantém `aviso-cobertura-pncp` (só fora de `somente_comprasgov`, como hoje) |
| Outro estado, histórico 2017–2027 | — | nenhum literal quebra; título sem intervalo de anos |

## Anatomia proposta (rascunho de texto, **sem skill ainda**)

1. **`PageHeader`** (h1 "Licitações e contratos"), lede: "As compras que a Prefeitura publicou e os contratos declarados ao Tribunal de Contas do Estado." (cidade sem portal da Prefeitura neste site; frase de "Esta cidade ainda não tem o portal da Prefeitura neste site" migra para a nota de fonte), `AvisoFonte` se `frescor-fontes` tiver a fonte (ver Riscos).
2. **Resposta (`AnswerBlock`)**, `valueTone="brand"`, sem selo, sem `gauge`: eyebrow `formatExercisePeriod`; pergunta **"Quantas compras a Prefeitura publicou este ano?"** (`pickTense` no ano fechado: "publicou em {ano}"); valor = `totais.quantidadeCompras` por extenso; medida "compras publicadas no ComprasGov por órgãos municipais"; régua "Em {ano anterior} foram {n}"; notas: "Só aparecem compras publicadas no ComprasGov. Compras feitas em outras plataformas não entram nesta lista." e, se houver, o resultado de `avisoCoberturaCompras`; Fonte (`CardRodape` formato único da 29.2) com "Consultar no PNCP".
3. **Explicação:** "Quais foram as maiores compras do ano?" (5 linhas, `row-list`, `CardRodape` com "Ver todas as {n} compras"). Nota de que valores estimados de modalidades diferentes não se somam.
4. **`ContratosTceSection`** (inalterada, ver D6).
5. **"Para fiscalizar"** (`ParaFiscalizarSection`), recolhido, no fim: `SectionWithHeader id="todas-compras"` com `summary` "{n} compras, com busca, ordem por coluna e planilha para baixar" e a `DenseTable` (`view="tabela"`, `observarUrl={false}`), com busca (a busca do topo hoje procura só cidades com portal; ver D7), CSV, o aviso de corte e as notas de homologação e de data.

## Code Map

- `app/[portalSlug]/licitacoes/contratos-tce-page.tsx` -- trocar a montagem: `PageHeader`, `ComprasResposta`, `ComprasMaioresSection`, `ContratosTceSection`, `ParaFiscalizarSection`; remover `PageEyebrow`/`h1`/parágrafo soltos.
- `app/[portalSlug]/licitacoes/loader-tce.ts` -- ano anterior (`loadPncpCached({ano: ano - 1, limit: 1})`, falha vira `null`, só `totais`), frescor de fonte se existir, `isCurrentYear`/`partialPeriod` (como `obras/loader.ts`).
- `app/[portalSlug]/licitacoes/view-model-tce.ts` -- `resposta` calculada no servidor; `maiores`: as 5 de maior `valorEstimado > 0` sobre `comprasPncp` já carregadas (ordenação de exibição, sem conta nova); `quantidadeTexto`. `linhaCompra` não muda.
- `components/licitacoes-pncp-section.tsx` -- desmembrar: cobertura/erro/ano vazio vão para a Resposta e para os estados; notas e `ComprasPncpLista` vão para "Para fiscalizar". Remover o título de 17 palavras e a frase "Portal Nacional de Contratações Públicas (PNCP)" como fonte lida.
- `components/compras-pncp-lista.tsx` -- prop `view: "lista" | "tabela"` (default `"tabela"`) e `observarUrl` (default `true`), como a 29.3; `"lista"` renderiza as 5 primeiras de `maiores` como linhas e o `CardRodape`; `"tabela"` mantém a `DenseTable`; modal e `useQueryState` só com `observarUrl`.
- `components/compras-pncp/compras-resposta.tsx` (novo, servidor) -- `AnswerBlock`; `components/compras-pncp/compras-maiores-section.tsx` (novo) -- bloco da Explicação.
- `components/para-fiscalizar-section.tsx`, `section-with-header.tsx` -- reuso (abre por hash e `defaultOpen`; precedente `saude/page.tsx:273` e a 29.3).
- `app/[portalSlug]/licitacoes/{page-tce.spec.tsx,view-model-tce.spec.ts,loader-tce.spec.ts,fixtures-tce.ts}` e `components/licitacoes-pncp-section.spec.tsx` -- vão quebrar (título e ordem antigos); ajustar por bloco.
- `docs/glossario-cidadao.md` -- "Compra publicada no ComprasGov", "Valor estimado" (reaproveitar o da 29.3).
- `apps/web/llms/llms.template.txt` l. 37 e `llms-full.template.txt` l. 553 + `pnpm --filter web llms:generate`; CHANGELOG pelo skill `changelog-transparencia`.
- `EXPERIENCE.md`/`DESIGN.md`: só se aparecer papel novo (esperado: nenhum; a linha reaproveita a `row-list` da 29.3).

## Tasks & Acceptance

**Execution:**
- [ ] `loader-tce.ts`, `view-model-tce.ts` -- ano anterior, `resposta` e `maiores` no servidor; spec de ano fechado, em andamento, ano anterior ausente, sem valor, menos de 5, corte; contra-exemplo (outro estado, 2017–2027)
- [ ] `compras-pncp-lista.tsx` -- `view`/`observarUrl`; spec: um modal só por clique, deep link fora das 5, `compraNaoEncontrada`, CAIXA ALTA com clamp
- [ ] `ComprasResposta` + `ComprasMaioresSection` + `PageHeader`; cobertura do ComprasGov na Resposta
- [ ] `ParaFiscalizarSection` com a tabela recolhida (`id="todas-compras"`, `summary`, `defaultOpen` pelo deep link)
- [ ] Remover título antigo, `PageEyebrow` solto e a palavra PNCP como fonte; `grep` sem sobra no que é texto de tela
- [ ] Teste de fronteira cliente/servidor para `compras-pncp-lista.tsx`
- [ ] Textos pelo `editor-cidadao` (invocado), régua pelo `contador-publico` (invocado); glossário
- [ ] `llms` pelos modelos + `llms:generate`; CHANGELOG
- [ ] Specs de página: ordem dos blocos, **um** `stat-value-lg`, `h1` único, "Para fiscalizar" no fim e recolhido, estados vazios da matriz

**Acceptance Criteria:**
- **Given** cidade sem provedor municipal com compras no ano, **When** abro `/licitacoes`, **Then** vejo `PageHeader`, uma Resposta com a pergunta, o número de compras, a régua do ano anterior (quando existe) e a Fonte, depois as 5 maiores compras em linhas, nessa ordem; **sem** `DenseTable` nem botão de CSV no corpo.
- **And** "Ver todas as {n} compras" leva à tabela completa em "Para fiscalizar", que abre sozinha por hash, com busca, ordem e CSV.
- **And** `?compra=` de qualquer compra abre "Detalhes da Licitação" uma única vez, mesmo fora das 5; o item da tabela vem aberto.
- **And** o texto diz que só aparecem compras publicadas no ComprasGov e que outras plataformas ficam de fora; o aviso de cobertura e o de corte em 500 continuam visíveis; nenhuma frase diz que a lista veio do PNCP.
- **And** nenhum valor "R$ 0" para dado ausente; compra sem valor aparece como "Não divulgado" e fora do ranking de valor.
- **And** sem literal de município, UF ou ano; título sem intervalo; outro estado e histórico 2017–2027 funcionam (teste).
- **And** as cidades com portal municipal (29.3) ficam **idênticas** (`page.spec.tsx` e `/saude` sem mudança).
- **And** `llms` regerado só nas linhas de `/licitacoes`; `pnpm test`, `pnpm typecheck` verdes.

## Decisões para o Julio (com recomendação)

- **D1: O que a Resposta responde.** Recomendação: "Quantas compras a Prefeitura publicou {este ano/em {ano}}?", valor = `totais.quantidadeCompras`, medida "compras publicadas no ComprasGov por órgãos municipais", régua = ano anterior. É um número medido, não derivado, e não soma valores de modalidades diferentes. Alternativa: "Quanto a Prefeitura estimou gastar?" (soma de `valorEstimado`), rejeitada: a tela hoje diz que valores estimados de modalidades distintas não se somam, e o ComprasGov cobre só parte das compras (soma pareceria o gasto total).
- **D2: Régua.** Recomendação: ano anterior ("Em {ano anterior} foram {n}"), no ano em andamento dizendo que o ano anterior é inteiro. Não há limite legal para quantidade de compras; sem selo, sem veredito. Ano anterior ausente: só o número. Mesmo custo: uma chamada em cache de `getComprasPncp` com `limit: 1` (só `totais`).
- **D3: Cobertura do ComprasGov: onde fica.** Recomendação: o `AlertBox` "Esta lista pode estar incompleta" sobe para logo abaixo da Resposta (afeta a leitura do número, como o aviso de conferência da 29.10) e a nota curta entra nas `notes` da Resposta; o texto longo do ComprasGov fica na tabela. Alternativa: manter só dentro da seção (cidadão lê o número sem a ressalva).
- **D4: "5 maiores" com corte em 500: risco real.** A query ordena por **data de publicação**, não por valor; com corte, "as 5 maiores" sairia só das 500 mais recentes, e uma compra grande mais antiga ficaria de fora sem o cidadão saber. Recomendação: **sem mudar query**; quando `comprasTruncadas`, o título da lista diz "as 5 maiores entre as 500 compras mais recentes" e a Resposta continua com o total real do ano (`totais`). Alternativa: parâmetro de ordenação por valor em `getComprasPncp` (mexe em `packages/db`, sem dbt, sem seed; ver D9). Hoje, quantas cidades passam de 500 compras/ano? Conferir em leitura no banco local antes de decidir; se nenhuma, a nota nunca aparece e o risco é só futuro.
- **D5: Ranking pelas maiores com valor.** Recomendação: ordenar por `valorEstimado` desc entre as que têm valor > 0; as sem valor nunca entram nas 5 maiores (exceto o caso "todas sem valor", que mostra as 5 mais recentes com nota). Alternativa: incluir "Não divulgado" no fim (confunde a leitura de "maiores").
- **D6: Contratos do Tribunal de Contas (`ContratosTceSection`).** Recomendação: **fora desta story e inalterada**, entre a Explicação e o "Para fiscalizar", com seu próprio título. Confirmar na implementação que ela não tem `stat-value-lg` (se tiver, a regra de um por página quebra e vira decisão). Alternativa: story própria para dar à lista de contratos o mesmo padrão (Resposta + 5 maiores), que provavelmente exigiria um segundo bloco de Resposta.
- **D7: Busca da tabela.** Recomendação: **mantém a busca própria** na tabela de "Para fiscalizar" (na 29.3 saiu porque a busca do topo cobre licitações; para cidade sem provedor a busca do topo não procura compras do ComprasGov, a conferir). Se a busca do topo já cobrir, remover como na 29.3.
- **D8: OG.** Recomendação: **sem OG novo nesta story.** O `opengraph-image.tsx` lê marts municipais e provavelmente mostra zeros em cidade sem provedor; registrar como follow-up ("OG de /licitacoes para cidades sem portal próprio", com mockup da Sally se for desenhar). Alternativa: condicionar o OG à variante e usar o padrão do portal quando `cidadeSemProvedorMunicipal` (pequeno, mas toca outro arquivo e teste).
- **D9: Escopo técnico (dbt/seed/`packages/db`).** Recomendação: **não toca dbt, seed nem `packages/db`.** Reuso de `getComprasPncp` (também para o ano anterior, em cache); ordenação e `maiores` são de exibição. Verificação: `pnpm test` (web, ui), `pnpm typecheck`, `llms:generate`; **sem `make test` completo** e sem `pnpm --filter @transparencia/db test`, a menos que D4 empurre a ordenação para a query (então é mudança de query sem dbt, com `pnpm --filter @transparencia/db test` no banco 5545; o orquestrador decide).
- **D10: Mockup da Sally.** Recomendação: **não precisa.** Resposta usa o `AnswerBlock` existente, as linhas reaproveitam a `row-list` e o desenho da linha da 29.3, e o resto é `ParaFiscalizarSection`. Se o Julio quiser ver o topo antes, o orquestrador pede.
- **D11: Nome do `h1` e do bloco.** Recomendação: `h1` "Licitações e contratos" (igual às cidades com portal) e bloco "Quais foram as maiores compras do ano?"; o termo "PNCP" sai do título e da descrição. Texto final pelo `editor-cidadao`.

## Riscos a confirmar na implementação

- `AvisoFonte`/frescor: não verifiquei se `frescor-fontes` tem uma fonte para o ComprasGov/PNCP; se não tiver, a Fonte da Resposta é só `CardRodape` (sem selo de atraso) e o cadastro da fonte vira follow-up (tocaria `packages/db`/seed, decidir com o orquestrador).
- `ComprasPncpLista` guarda o `useQueryState("compra")`; duas instâncias com `observarUrl` ligado abririam dois modais. O padrão da 29.3 (só a do corpo observa) resolve, mas o "Voltar/Avançar" com modal aberto pela tabela pode deixar dois modais (defer igual ao da 29.3).
- Payload duplicado: compras (até 500) serializadas para a lista e para a tabela; a 29.3 aceitou; medir antes de otimizar (a lista só precisa das 5).
- `fronteira-cliente-servidor.spec.ts` hoje é de `components/obras/`; criar equivalente ou generalizar.
- `ParaFiscalizarSection` precisa abrir por hash e por `defaultOpen`; funciona na 29.3, confirmar com a tabela de compras.
- Texto "Esta cidade ainda não tem o portal da Prefeitura neste site" é informação útil ao cidadão; garantir que não se perca ao trocar o cabeçalho.
- `?ano` sem compras no ano padrão: a regra de `resolverAnoDaSecao` já existe; usar em vez de lógica nova.
- Registrar em `deferred-work.md`: risco aceito da régua (ano anterior) e do aviso de cobertura sem revisão humana.

## Verification

**Commands:**
- `pnpm test` e `pnpm typecheck` -- expected: verdes
- `pnpm --filter web llms:generate` -- expected: diferença só nas linhas de `/licitacoes` (sem portal próprio)
- `grep -rn "Portal Nacional de Contratações Públicas (PNCP)" apps/web/components/licitacoes-pncp-section.tsx apps/web/components/compras-pncp` -- expected: nenhuma ocorrência como fonte lida

**Manual checks:**
- Prints antes/depois de `/licitacoes` em cidade sem provedor (390px e desktop), com e sem `?compra=`, ano fechado, ano em andamento e ano sem compras.
