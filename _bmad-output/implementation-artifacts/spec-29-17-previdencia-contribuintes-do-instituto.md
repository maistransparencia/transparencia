---
title: 'Previdência: quantos servidores contribuem para o instituto (Fase 1) e seed da Farmácia'
type: 'feature'
created: '2026-12-15'
status: 'approved'
baseline_commit: ''
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/DESIGN.md'
  - '{project-root}/EXPERIENCE.md'
  - '{project-root}/docs/glossario-cidadao.md'
  - '{project-root}/_bmad-output/implementation-artifacts/spec-29-9-previdencia.md'
  - '{project-root}/_bmad-output/implementation-artifacts/spec-29-16-topo-e-resposta.md'
---

## Intent

**Problem:** o bloco "Quantos servidores contribuem para o instituto?" está recolhido em "Para fiscalizar" (`components/previdencia/previdencia-causas-section.tsx`, id `base-servidores`). Ele mostra efetivos x temporários/comissionados (`servidores_efetivos`/`servidores_temporarios`, CTE `pessoal_previdencia` em `fct_previdencia_historia_metricas.sql`), que **não** mede quem contribui para o instituto: inclui efetivos no RGPS e deixa de fora comissionados no RPPS. A nota "temporários e comissionados contribuem para o INSS" não vale para todos. No banco local, Porciúncula 2026: 787 "efetivos" contra 784 no RPPS.

**Approach:** contar por `fct_pessoal.regime_previdenciario = 'rpps'` (coluna nova `servidores_contribuintes_instituto`), query em `@transparencia/db`, bloco promovido para a Explicação logo depois da Resposta, dizendo só o que o portal mede. Junto, correção de duas linhas do seed `seed_fontes_coleta.csv` (Farmácia).

**Fora desta story (Fase 2, não implementar):** razão contribuintes por aposentado/pensionista (DRAA no CADPREV, spike de 1 dia, raw/staging/mart por `portal_slug`, defasagem na tela, limiar só com `jurista-fiscal`). Já descrita no `epics.md` ("Story 29.17", Fase 2), sem ajuste necessário. Esta story não exibe razão alguma.

## Boundaries & Constraints

**Always:**
- Regra 23: sem município, UF ou ano fixo (texto, título, teste). O instituto vem do tenant (`previdenciaSigla`). O mês vem do dado.
- Regras 9 e 10: `servidores_contribuintes_instituto`, `mes_referencia_folha` (nomes por extenso); código `rpps` já é snake_case.
- dbt rules 5, 6, 11, 16, 21, 22, 28 (`.claude/rules/`): conferir ao editar o SQL e os `_*.yml` (contrato, testes, unit test com `data_type`).
- Cálculo no loader; `view-model.ts` não importa `@transparencia/db` por valor (fronteira cliente/servidor; `fronteira-cliente-servidor.spec.ts`).
- **Nunca exibir razão calculada com `rpps_inativos` da folha nem com efetivos x temporários.**
- Anatomia: Topo, Resposta (`AnswerBlock`), Explicação, "Para fiscalizar" recolhido no fim. O bloco novo segue os sete passos, rodapé `CardRodape`/`sourceLineProps`, `LeiLink` na lei (regra 20), padrão da 29.16.
- Segurança: só banco local 5544 (leitura) e efêmero (`make test`). **Nunca** `make db/test/build` nem `elt/extract`. Sem push, sem PR. Recarga do seed em produção é passo do Julio (pós-merge).
- Skills invocados de verdade na implementação: `editor-cidadao` (texto final), `contador-publico` (contagem/régua), `jurista-fiscal` (lei). Sem advogado/contador humano: risco aceito em `deferred-work.md`.

**Never:** razão por aposentado; número de aposentados; comparar com limiar ou rotular "sustentável"; mexer em mockup/artifact (o bloco usa componentes existentes).

## Grão e achados da investigação (banco local, somente leitura)

- `analytics.fct_pessoal` tem **um mês por ano e portal** (a folha de referência; 2026 = mês 10, anos fechados = 12). Uma linha por pessoa: `count(*)` e `count(distinct matricula)` coincidem hoje. A contagem é portanto **foto de um mês**, e o texto precisa dizer qual (`mes_referencia_folha = max(mes)` do ano).
- Natividade 2026: 523 no RPPS contra 548 "efetivos"; Porciúncula 2026: 784 contra 787.
- Consumidores de `servidores_efetivos`/`servidores_temporarios`: `historia-previdencia-metrics.ts`, `loader.ts` (`actuarialRisk`), `view-model.ts`, `opengraph-image.tsx` (número "efetivos"), `PrevidenciaCausasSection` (bloco e diagnóstico), fixture `tests/fixtures/seed.ts`, unit test do yml, specs.

## Decisões do Julio (aprovadas em 2026-12-15)

Todas aprovadas como recomendadas (D4 = opção 1: rebaixar e tirar da tela). **Única mudança: D8** entra na story (seed de cobertura). D9 (nome do `farmacia_sus_uf`) confirmada.

- **D1: Pergunta do bloco.** Recomendação: manter "Quantos servidores contribuem para o instituto?" (já é linguagem comum e é o pedido). Número: servidores na folha do mês que contribuem para o instituto.
- **D2: O que conta.** Recomendação: **pessoas num único mês**, nunca linhas do ano. Dentro do `mes_referencia_folha` de cada `portal_slug, ano`, `count(distinct matricula)` das linhas com `regime_previdenciario = 'rpps'`, incluindo comissionado/temporário que a folha registra no regime próprio; quem a folha põe no INSS não conta. Linhas sem matrícula contam uma a uma, só dentro desse mês, e o `make test` avisa quando houver matrícula nula. Assim o número continua sendo gente se a coleta passar a trazer vários meses por ano (hoje `count(*)` e `count(distinct matricula)` coincidem, mas o código atual soma linhas do ano e inflaria até 12x). Alternativa rejeitada: só efetivos (repete o erro atual).
- **D3: Mês de referência.** Recomendação: coluna `mes_referencia_folha` (`max(mes)` por `portal_slug, ano` em `fct_pessoal`) no mesmo mart; **é também o filtro da contagem (D2)**, então número e mês nunca divergem. O texto diz "na folha de {mês}". Sem ela o cidadão lê 2026 parcial como ano fechado.
- **D4: Efetivos x temporários/comissionados.** Recomendação: **rebaixar e depois retirar da tela**. Saem do bloco (a razão temporários/efetivos "diluição da base" não pode ser exibida e a nota do INSS induz a erro). As colunas dbt `servidores_efetivos`/`servidores_temporarios` **ficam** neste ciclo (sem risco de quebrar contrato, OG e diagnóstico), **mas passam a contar pessoas só no `mes_referencia_folha`** (mesmo filtro da D2, para não inflar OG e diagnóstico se houver vários meses), e entram em `deferred-work.md` como candidatas a remoção. O que depende delas na tela: (a) `opengraph-image.tsx`: trocar o número para `servidoresContribuintesInstituto` com rótulo "contribuem para o {sigla}"; (b) `PrevidenciaCausasSection`, causa "diluição da base": a implementação confere se ela usa a razão; se usar, passa a usar a contagem do instituto ao longo dos anos (sem razão) ou a causa sai do texto, decidido com `editor-cidadao`/`contador-publico`. Por quê: efetivo≠contribuinte do instituto, e o AC proíbe a razão.
- **D5: Régua (ponto de comparação).** Recomendação: comparar com a folha do ano anterior ("eram Y na folha de dezembro de {ano}"), dizendo o mês de cada lado porque o ano corrente é parcial. Sem limiar legal e sem meta. Ano anterior ausente: só o número. Query já tem o histórico por ano (reaproveitar `getHistoriaPrevidenciaMetrics` do ano anterior no loader).
- **D6: Posição na página.** Recomendação: bloco novo logo depois da Resposta (antes do saldo em caixa), como o AC pede. Âncora `#base-servidores` preservada para não quebrar links (Radar/llms apontam para ela); o item de `llms-full.template.txt` (l. 307) e `public/llms-full.txt` são atualizados (texto "efetivos x temporários" some).
- **D7: Município sem RPPS.** Recomendação: o bloco só renderiza quando `previdencia.habilitado !== false` (a página já trata esse caso antes) **e** `servidoresContribuintesInstituto > 0`. Sem folha ou sem RPPS na folha: oculto (não escrever "0").
- **D8: Seed `seed_cobertura_secoes.csv` (l. 7).** **Aprovado pelo Julio (2026-12-15), entra na story:** a linha `farmacia,farmacia_sus` troca `descricao_secao` de "os remédios disponíveis na farmácia do SUS do município" para "lista de estoque informada pelas unidades" (mesma troca do `seed_fontes_coleta.csv`). Quem lê: `packages/db/src/queries/cobertura-secao.ts` (spec `cobertura-secao.spec.ts`), `fct_cobertura_secao.sql` e o teste dbt `assert_cobertura_secoes_descricao_unica_por_secao.sql` (uma descrição por seção; a linha única da farmácia continua válida). `elt/tests/test_fct_cobertura_secao.py` não afere o texto. A implementação confere se `cobertura-secao.spec.ts` ou algum teste web depende do texto antigo.
- **D9: Mockup (aprovado: não precisa).** Recomendação: não precisa. O bloco é um `SectionWithHeader` com um número em `stat-value` (não `stat-value-lg`: só a Resposta usa), uma frase, a comparação e notas, padrão já existente. Se o Julio quiser ver antes, o orquestrador pede à Sally.
- **D10: Fase 2.** Recomendação: não nesta story, story própria depois do spike (já no `epics.md`).

## Texto proposto (rascunho; `editor-cidadao` revisa de verdade na implementação)

- Pergunta (h2): **Quantos servidores contribuem para o instituto?**
- Número + medida: **{N}** servidores contribuem para o {sigla}, o fundo de aposentadoria dos servidores da Prefeitura. (`pickTense`: "contribuem/contribuíam")
- Régua (finding): "Na folha de {mês} de {ano}. Na folha de {mês} de {ano anterior}, eram {Y}." (só se houver ano anterior)
- Notas (`caption`, `space-y-1`):
  - "Quem não está nesse número contribui para o INSS."
  - "Contagem do portal a partir do regime que a folha de pagamento registra para cada servidor. Mostra quanta gente contribui hoje, não se o fundo consegue pagar as aposentadorias."
  - "O portal ainda não tem o número de aposentados e pensionistas do instituto; por isso não mostra quantos servidores contribuem para cada aposentado."
- Rodapé: fonte da folha (`seloFonte`), `LeiLink` "Constituição Federal, art. 40" (`urlLegislacao("constituicao", "art40")`, mesmo link do bloco atual).
- Glossário: acrescentar "Contribui para o instituto" em `docs/glossario-cidadao.md` (evitar "segurado", "base de contribuição", "ativos").
- Pareceres desta rodada: **editor-cidadao** (ok: pergunta, sem acusação, diz o que não mostra, "folha de {mês}" por ser foto; "a partir do regime registrado" cobre o dado derivado), **contador-publico** (contagem ok; é foto de um mês, não é razão nem prova de sustentabilidade; `rpps_inativos` nunca entra; JOIN/GROUP BY com `portal_slug`), **jurista-fiscal** (CF art. 40 já linkado; o texto não cita §13 nem Lei 9.717 e não afirma regra legal sobre comissionado; consulta ao Planalto falhou nesta rodada, então "art. 40 como fundamento do regime próprio" fica `NÃO VERIFICADO` até a implementação conferir o texto oficial).

## Code Map

- `elt/transform/models/marts/metrics/fct_previdencia_historia_metricas.sql`: CTE `pessoal_previdencia` ganha `servidores_contribuintes_instituto` e `mes_referencia_folha`; `calculos` e select final repassam (coalesce 0 / null); join já usa `portal_slug` e `ano`.
- CTE `pessoal_previdencia`: filtrar `fct_pessoal` pelo mês de referência (`mes = max(mes)` por `portal_slug, ano`, em CTE própria) antes de contar; `servidores_efetivos`/`servidores_temporarios` usam o mesmo filtro e `count(distinct matricula)`.
- `.../_fct_previdencia_historia_metricas.yml`: colunas novas (`data_type`, constraints, descrição, testes) e o unit test existente (`fct_pessoal` mock com linhas `rpps`, `rgps`, `sem_regime`; esperar contagem só `rpps`; comissionado no RPPS conta). **Casos novos de regressão:** (a) mesma matrícula em dois meses do mesmo ano conta 1, no mês mais recente; (b) mesma matrícula em dois `portal_slug` não se mistura; (c) linha sem matrícula conta uma vez, só no mês de referência.
- `packages/db/src/queries/historia-previdencia-metrics.ts` + `tests/fixtures/seed.ts` + specs (`historia-previdencia-metrics.spec.ts`, `historia-caprem-metrics.spec.ts`): DTO `servidoresContribuintesInstituto`, `mesReferenciaFolha`. Teste de paridade (`pnpm test` do db, banco 5545).
- `apps/web/app/[portalSlug]/previdencia/loader.ts`: ano anterior e o campo no view-model; `view-model.ts`: só repassa; `page.tsx`: bloco novo depois da Resposta; `opengraph-image.tsx`; `page.spec.tsx` (l. 489 hoje espera o bloco em "Para fiscalizar").
- Novo componente `apps/web/components/previdencia/previdencia-contribuintes-section.tsx` (+ spec); `previdencia-causas-section.tsx` perde o bloco `base-servidores` (D4).
- `apps/web/llms/llms-full.template.txt` (l. 307) e `public/llms-full.txt` (regenerar pelo caminho do repo, não à mão).
- Seed (D9 aprovada): `elt/transform/seeds/seed_fontes_coleta.csv` l. 3 (`farmacia_sus`): `nome_fonte` = `BNAFAR (Ministério da Saúde)` e `descricao_dados` = `lista de estoque informada pelas unidades`; l. 4 (`farmacia_sus_uf`): **só** `nome_fonte` = `BNAFAR (Ministério da Saúde)`, descrição mantida ("os sistemas de estoque da farmácia do SUS usados pelos municípios do estado"). `elt/transform/seeds/seed_cobertura_secoes.csv` l. 7 (`farmacia,farmacia_sus`): `descricao_secao` = `lista de estoque informada pelas unidades` (D8).

## Seed: quem lê e o que depende do texto

- Leitura: `packages/db/src/queries/frescor-fontes.ts` (`descricao_dados`, `nome_fonte`) alimenta "Como atualizamos" (`app/[portalSlug]/como-atualizamos/view-model.ts`) e o aviso de fonte. Também lê o CSV `elt/tests/test_cadence.py` (frequência/tolerância, não texto).
- Dependência do texto antigo: nenhuma encontrada em `frescor-fontes*.spec.ts`, `test_cadence.py`, `test_fct_lacunas_conhecidas.py` nem em `llms-full.template.txt` (l. 355 já diz "BNAFAR (Ministério da Saúde)"). A implementação roda `grep` final por "BNAFAR/Hórus" e "remédios disponíveis" para confirmar. Para `seed_cobertura_secoes`: conferir `cobertura-secao.spec.ts` e `assert_cobertura_secoes_descricao_unica_por_secao.sql`. O `grep` final cobre "BNAFAR/Hórus" e "remédios disponíveis" nos dois seeds.
- Recarga em produção (`dbt seed` das tabelas `seed_fontes_coleta` e `seed_cobertura_secoes`) é **passo do Julio, pós-merge**, com autorização explícita; documentar no `deferred-work.md` e no resumo da story. Local: só no banco efêmero do `make test`.

## Tasks & Acceptance

- [ ] T1 dbt: colunas novas + unit test + descrição no yml; `make dbt/compile` local se necessário (sem rodar contra produção).
- [ ] T2 `@transparencia/db`: DTO, query, fixture, specs de paridade.
- [ ] T3 web: loader/view-model/page/OG, componente novo (sete passos, `CardRodape`, `LeiLink`), remoção do bloco antigo, âncora preservada, `llms`.
- [ ] T4 texto: `editor-cidadao` (final), `contador-publico` (contagem), `jurista-fiscal` (art. 40 com link verificado); glossário.
- [ ] T5 seed: `seed_fontes_coleta.csv` (l. 3 e 4) e `seed_cobertura_secoes.csv` (l. 7), `grep` final nos dois, conferir os testes que leem `seed_cobertura_secoes` (`cobertura-secao.spec.ts`, teste dbt de descrição única, `test_fct_cobertura_secao.py`), nota de recarga dos dois seeds em produção (passo do Julio, pós-merge).
- [ ] T6 `deferred-work.md`: risco aceito sem advogado/contador, colunas `servidores_efetivos`/`servidores_temporarios` candidatas a remoção, comparação de mês corrente x fechado.

**AC:**
- Dado portal com RPPS e folha, a Explicação mostra logo após a Resposta o número de contribuintes do instituto, o mês da folha e, havendo, o ano anterior; nenhum texto fala em razão por aposentado, efetivos x temporários ou `rpps_inativos`.
- Dado portal sem RPPS (`habilitado=false`) ou contagem 0, o bloco não existe.
- Teste de paridade: contagem do mart = contagem direta em `fct_pessoal` por `portal_slug, ano`; dois portais com a mesma matrícula não se misturam.
- Nenhum literal de município, UF ou ano; título e rótulos vêm do dado.
- "Como atualizamos" mostra "BNAFAR (Ministério da Saúde)" e "lista de estoque informada pelas unidades" para `farmacia_sus`, e só o nome "BNAFAR (Ministério da Saúde)" para `farmacia_sus_uf`; a cobertura da seção `farmacia` usa "lista de estoque informada pelas unidades".

## Verification

1. `pnpm typecheck --force`.
2. `pnpm test` em `packages/db` (banco 5545) incluindo specs de frescor (`frescor-fontes*.spec.ts`) e paridade da query nova.
3. vitest de `apps/web` e `packages/ui` (previdência, `fronteira-cliente-servidor.spec.ts`, `answer-block-unico.spec.ts`, como-atualizamos).
4. **`make test` completo (~3 min, banco efêmero)** antes do merge (muda mart e seed). Lição da 29.15: não pular.
5. `make check` (dbt/Python).
6. Conferir 390 px e desktop; claro e escuro.
7. Pós-merge (Julio): `dbt run` do mart e recarga do seed em produção, só com autorização explícita.

## Riscos

- Foto de um mês (por desenho, D2/D3): ano corrente (mês 10) x ano anterior (mês 12) não é comparação de mesma data; o texto diz os meses.
- Qualidade do `regime_previdenciario` (derivado de texto livre da folha, `int_pessoal.sql`): tenant novo pode cair em `sem_regime` e o bloco some ou subconta. Mitigação: nota "a partir do regime registrado na folha"; avaliar `sem_regime` alto no `make test`/contador.
- `matricula` nula em algum tenant: conta linha a linha só no mês de referência; `make test` avisa quando houver nulo, e a contagem nunca soma meses diferentes.
- Colunas antigas (`servidores_efetivos`/`servidores_temporarios`) recebem o mesmo filtro de mês: o valor pode mudar se algum portal tiver vários meses por ano (hoje não muda; conferir a paridade no `make test`).
- CF art. 40: texto oficial não conferido nesta rodada (Planalto indisponível por `curl`); aceito até a implementação.
