---
title: 'Farmácia SUS: acompanhar a troca do Hórus pelo e-SUS AF (série por sistema e alarme interno)'
type: 'feature'
created: '2026-12-16'
status: 'approved'
baseline_commit: ''
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/spec-29-17-previdencia-contribuintes-do-instituto.md'
  - '{project-root}/_bmad-output/planning-artifacts/epics.md'
---

## Intent

**Problem:** o Hórus encerra por volta de 15/12/2026 (Portaria GM/MS 11.585/2026) e o portal não sabe dizer, dia a dia, quais cidades já enviam pelo `si_bnafar`, quais pararam de enviar e se uma queda é do Ministério. `fct_farmacia_municipios_por_sistema` guarda só a coleta mais recente da UF (um dia). Além disso, desde 11/12 a coleta do CI falha em todos os portais com `Connection refused` (runner do GitHub x `apidadosabertos.saude.gov.br`; da máquina do Julio responde 200), e o hotfix v2.4.2 só devolveu o aviso (exit 0). A causa da recusa não foi investigada.

**Approach:** (1) confirmar no código que posição antiga não entra na tela (feito, abaixo; só falta teste de regressão); (2) série diária por sistema, por UF e por `portal_slug`, derivada do que já está no raw; (3) alarme interno em mart (sem tela do cidadão) que separa quatro causas; (4) consultas de acompanhamento documentadas em `docs/`.

**Fora desta story:** investigar/corrigir a recusa do runner (vira tarefa própria, D6); adaptar textos/fonte da tela ao e-SUS AF (`deferred-work.md` l. 688); qualquer texto novo ao cidadão (se a D5 mandar ajustar, `editor-cidadao` de verdade).

## Achados da leitura do código (sem rodar nada em produção)

- **AC1, posição antiga: sem risco, confirmado.** `fct_farmacia_estoque.sql`: `unidades_ativas` só mantém a unidade cuja **última** posição está a ≤ `farmacia_sus_limite_dias_defasagem` (15) da coleta; `itens_ativos` só lê as linhas dessa posição. Busca, contagem de unidades e cartões leem apenas `itens_vigentes` (`farmacia.ts`, `getFarmaciaSus`, export, sentinelas). Registro `si_bnafar` com posição de 2023/2025 só pode aparecer em `posicao_geral` (usada apenas para `dias_desde_posicao_mais_recente` num portal que já está `apagao`/`indisponivel`). Resta um risco pequeno: unidade com posição `si_bnafar` **mais nova** que a do Hórus e parcial passaria a ser a "vigente" da unidade (a unidade usa a última posição de qualquer sistema). Cobertura atual: `test_unidade_legada_parada_...`, `test_unidade_usa_apenas_sua_ultima_posicao`; falta caso com os dois sistemas (T1).
- **Tela hoje (fato 2).** `status_conformidade = 'indisponivel'` quando a **última** coleta do portal não é `sucesso` (`test_falha_de_coleta_...`) ou tem mais de 15 dias; senão, estoque do último dia é `conforme` com `data_posicao` visível. Aviso de fonte (`frescor-fontes.ts`): `farmacia_sus` é `diaria` com tolerância 4; `gravidadeDoAtraso` = `grave` quando `dias - 4 > 2 × 1`, ou seja, **leve de 5 a 6 dias, grave a partir de 7 dias** sem coleta com sucesso (última boa 11/12 → grave desde 18/12). Só conta `resultado = 'sucesso'` em `fct_coletas_por_fonte`. **Não verificável sem produção:** se a falha do runner chega a gravar a linha `status_coleta = 'falha'` em `raw_farmacia_sus.coletas` (o extrator grava; o exit 0 do hotfix pode ter pulado o load). Se não grava, a tela mostra estoque envelhecendo como `conforme` até 15 dias, com a data da posição à vista (honesto, mas lento), e o alarme não enxerga a falha. Ver D5/T0.
- **Série existente:** `fct_farmacia_municipios_por_sistema` pega `max(data_hora_coleta)` por UF; `stg_farmacia_sus__municipios_por_sistema` lê todo o raw. Se o raw for append-only, o histórico já existe e basta derivar; se for substituído por dia, é preciso incremental (T0 confirma local).

## Boundaries & Constraints

**Always:**
- Regra 23: sem município, UF ou ano fixo no SQL, TS ou testes; fixtures com cidade sintética. UF vem de `codigo_uf`; `portal_slug` em todo JOIN/GROUP BY dos modelos por portal.
- Regras 9 e 10: nomes por extenso (`total_municipios_no_sistema`, `dias_sem_enviar_estoque`); códigos em snake_case: sistemas `horus`, `si_bnafar`, `sem_estoque`, `sistema_nao_informado` (já existem); causas `normal`, `coleta_falhou`, `cidade_parou_de_enviar`, `trocou_de_sistema`; UF: `apagao_ministerio`.
- dbt rules 5, 6, 11, 16, 21, 22, 28: colunas lidas declaradas em `_sources.yml`; contrato/testes/unit test com `data_type` nos yml; cálculo no dbt/`@transparencia/db`, nunca na camada de apresentação.
- Código técnico novo e testes em inglês; domínio fiscal e textos de UI em português.
- Segurança: dbt só local/efêmero (`make test`); **nunca** `make db/test/build`, nada que apague o banco 5544, nunca `elt/extract`; nada em produção sem o Julio. Sem push, sem PR. As consultas em produção são rodadas pelo Julio; esta story só escreve o arquivo.
- O alarme **não aparece na tela do cidadão**.

**Never:** número de limiar solto no código (vira `var` do dbt com descrição, D4); acusar município de descumprimento a partir da série; alterar `limite_dias_defasagem` sem decisão.

## Decisões do Julio (aprovadas em 2026-12-16: D1 a D8 como recomendadas, sem alteração)

- **D1: Onde mora a série.** Recomendação: **dois marts derivados, sem tabela incremental nova** se o raw for append-only (T0): `fct_farmacia_sistema_por_dia` (grão `codigo_uf, data_coleta, sigla_sistema_origem`: `total_municipios_no_sistema`, `total_municipios_uf`; a última coleta de cada dia por UF) e `fct_farmacia_sistema_por_portal_dia` (grão `portal_slug, data_coleta`: `sigla_sistema_origem` predominante da posição mais nova, `data_posicao_mais_recente`, `status_coleta`, `total_registros_estoque`). O mart atual (`..._por_sistema`) vira "o dia mais recente" ou fica como está (consumidores: `getFarmaciaMunicipiosPorSistema`). Se o raw for substituído por dia: incremental `delete+insert` por `codigo_uf, data_coleta`, como `fct_farmacia_estoque_historico`. Alternativa rejeitada: incremental desde já (armazena o que já existe, e complica o `test_mode`).
- **D2: Sistema do portal quando há os dois.** Recomendação: classificar o portal pelo sistema da **posição mais nova** (`max(data_posicao_estoque)`); empate no mesmo dia: `ambos_sistemas` (novo código). Registro de posição antiga de outro sistema não define o sistema (é o caso das cinco cidades de 13/12). `sem_estoque` = API respondeu sem registros.
- **D3: Quando uma cidade "parou de enviar".** Recomendação: coleta bem-sucedida **e** posição mais nova mais velha que o limite já existente (`farmacia_sus_limite_dias_defasagem`, 15), reaproveitando a régua da tela; nada de segundo limite. `coleta_falhou` = última coleta com `status_coleta = 'falha'` ou ausente há mais de 1 dia. `trocou_de_sistema` = sistema da posição mais nova diferente do da véspera com posição recente.
- **D4: Limiar de "apagão do Ministério" (queda em grupo).** Recomendação: por UF, fração de portais em `cidade_parou_de_enviar` no dia, comparada ao mesmo indicador de 7 dias antes; declarar como `var('farmacia_sus_limiar_queda_em_grupo')` com descrição; **o valor sai de `contador-publico` + `editor-cidadao` na implementação** (como a 29.17 fez), não deste spec. Enquanto houver `coleta_falhou` em todos os portais, a UF **não** é classificada `apagao_ministerio` (a causa é nossa/runner, não do Ministério): `coleta_falhou` tem precedência.
- **D5: Honestidade da tela com o dado envelhecendo (fato 2).** Recomendação: **não mudar a tela nesta story.** Ela já mostra a data da posição, o aviso de fonte vira `grave` em 7 dias e o `indisponivel` vem em 15. Só T0 verifica se a falha é gravada; se **não** for, ajustar o caminho da coleta para gravar a linha `falha` (correção mínima e coberta por teste Python) em vez de mexer em texto. Se o Julio preferir `indisponivel` imediato após falha do runner, é outra decisão com `editor-cidadao` (texto de "indisponível" hoje fala de apagão/ausência, não de falha técnica nossa).
- **D6: Recusa do runner (causa não investigada).** Recomendação: **fora desta story**, tarefa própria no `deferred-work.md` (hipóteses a testar com o Julio: bloqueio por IP de datacenter/WAF, `User-Agent`; ver memória "curl com user agent"). O alarme existe justamente para não depender de saber a causa.
- **D7: Entrega do alarme.** Recomendação: **mart + consulta documentada**, sem notificação automática (sem Slack/e-mail/CI vermelho nesta story). Mart `fct_farmacia_alarme_leitura` (grão `portal_slug, data_coleta`: `causa_alarme`, `dias_sem_enviar_estoque`, `sistema_atual`, `sistema_anterior`) e visão por UF (`codigo_uf, data_coleta, causa_alarme_uf`). Notificação fica em `deferred-work.md`.
- **D8: Mockup.** Recomendação: não precisa (nada novo na tela).

## Tarefas e critérios de aceite

- [x] **T0 (leitura, banco local 5544 só leitura):** confirmar se `raw_farmacia_sus.municipios_por_sistema` acumula por dia; se `raw_farmacia_sus.coletas` e `raw_coletas.registro_coletas` recebem a linha de falha; qual `sigla_sistema_origem` existe no `estoque_medicamentos` local. Registrar o resultado na seção "Resultado de T0" deste spec antes de escolher D1/D5.
- [ ] **T1 dbt/Python:** teste de regressão do AC1 em `elt/tests/test_fct_farmacia_estoque.py` (unidade com posição `si_bnafar` antiga e `horus` recente; portal só com `si_bnafar` de 2023 → `apagao`/`indisponivel`, nunca `conforme`).
- [ ] **T2 dbt:** marts de D1 + yml (contrato, `data_type`, testes `not_null`/`unique`, unit tests), `portal_slug` em joins; `_sources.yml` com as colunas lidas (regra 5/28).
- [ ] **T3 dbt:** `fct_farmacia_alarme_leitura` (D2–D4, D7), `var` do limiar, testes Python de quatro cenários: coleta falhou, cidade parou, trocou de sistema, queda em grupo (e precedência de `coleta_falhou`); cidade sintética, duas UFs para provar isolamento.
- [ ] **T4 `@transparencia/db`:** só se a série tiver consumo TS (sem consumidor hoje: não criar query sem leitor); se criada, DTO nomeado por extenso + spec de paridade (banco 5545). `pnpm typecheck --force`.
- [ ] **T5 docs:** `docs/farmacia-acompanhamento-troca-horus.md` com as **quatro consultas de 2026-12-14** (que o Julio rodou) e como repetir depois de 15/12; ver abaixo. Atualizar `deferred-work.md` (l. 688 e 834): alarme entregue, notificação e recusa do runner pendentes.
- [ ] **T6 verificação:** `make test` completo (muda dbt), `make check`, `pnpm typecheck --force`, vitest web/ui e specs do db (`pnpm test`).

**AC:**
- Regressão prova que posição antiga (qualquer sistema) não gera `conforme`, cartão de unidade nem contagem.
- Série diária por UF e por `portal_slug` acumula histórico (reexecução não duplica nem perde dias) com `horus`, `si_bnafar`, `sem_estoque`, `ambos_sistemas`.
- Alarme classifica as quatro causas e a queda em grupo; falha de coleta nunca vira `apagao_ministerio`; nenhuma UF/município/ano literal.
- Consultas documentadas, em inglês no código e português na prosa; nenhuma roda em produção por esta story.

## As quatro consultas de acompanhamento (a documentar em T5)

Não tenho o texto das consultas que o Julio rodou em 14/12; o arquivo de T5 as **reconstrói** a partir do resultado descrito no epic e o Julio confere antes do merge: (1) municípios por sistema na última coleta de cada UF; (2) última posição de estoque por cidade e sistema; (3) registros do `si_bnafar` vistos pela primeira vez, com a posição mais antiga e a mais nova por cidade; (4) últimas coletas por portal com `status_coleta`, `mensagem_erro` e dias desde o último sucesso. Todas somente leitura, parametrizadas por `portal_slug`/`codigo_uf`, sem literais de cidade no documento além de placeholders.

## Riscos

- Raw substituído por dia: a "série" já nasceria com buracos; só T0 diz. Mitigação: incremental (D1).
- `sigla_sistema_origem` do e-SUS AF pode vir com outro valor/nulo; `sistema_nao_informado` já cobre, e o alarme não classifica `trocou_de_sistema` a partir dele.
- Limiar mal calibrado gera falso "apagão": por isso o valor vem do `contador-publico` e `coleta_falhou` tem precedência.
- Sem advogado/contador humano: risco aceito em `deferred-work.md` (como na 29.17).

## Resultado de T0 (banco local 5544, somente leitura, 2026-12-16)

- `raw_farmacia_sus.municipios_por_sistema`: **append-only por desenho** (`load_municipios_por_sistema` faz `INSERT ... ON CONFLICT DO NOTHING` por `codigo_uf, codigo_ibge6, sigla_sistema_origem, data_coleta`). O local tem 1 dia só (94 linhas) porque só houve uma coleta estadual aqui; em produção o histórico acumula desde a primeira coleta estadual. **D1 confirmada: derivar do raw, sem incremental.** Se produção tiver só 1 dia (conforme o epic), a série começa a partir de agora e o primeiro dia é o ponto de partida; isso vai no documento de T5.
- O loader já registra `logger.warning` quando o Hórus cai sem o `si_bnafar` compensar (`horus_dropped_without_bnafar_rise`): é aviso de log da UF, não separa causa; o alarme do mart o complementa, não o substitui.
- `raw_farmacia_sus.coletas` (local): `sucesso` 227, `sem_dado` 86, `falha` 4; `raw_coletas.registro_coletas` fonte `farmacia_sus`: 294 `sucesso`, 1 `falha`. Existem linhas `falha` em ambas, ou seja, o caminho **grava** falha quando o extrator a devolve. Continua **não verificado** se o exit 0 do hotfix v2.4.2 grava a falha de `Connection refused` do runner em produção (o local não reproduz a recusa). **D5 mantida:** na implementação, ler o código do hotfix (`git show` do v2.4.2) e, se o load for pulado, corrigir com teste; a conferência em produção é consulta (3)/(4) do T5, rodada pelo Julio.
- `estoque_medicamentos.sigla_sistema_origem` no raw é **maiúscula** (`HORUS` 299170, `SI_BNAFAR` 14643, nulo 5904); o staging faz `lower`, então os códigos do mart são `horus`/`si_bnafar` e o nulo vira `sistema_nao_informado` (sem inventar sigla). Estoque nulo (5904 linhas) precisa de decisão de classificação no teste de T3: não conta como sistema.
