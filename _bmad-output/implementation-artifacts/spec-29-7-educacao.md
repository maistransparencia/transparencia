---
title: 'Educação: as crianças estão aprendendo, primeiro, na gramática da Saúde'
type: 'feature'
created: '2026-12-12'
status: 'ready-for-dev'
baseline_commit: ''
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/DESIGN.md'
  - '{project-root}/EXPERIENCE.md'
  - '{project-root}/docs/glossario-cidadao.md'
  - '{project-root}/_bmad-output/implementation-artifacts/spec-29-5-receitas.md'
  - '{project-root}/_bmad-output/implementation-artifacts/spec-29-6-execucao-orcamentaria.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `/educacao` abre com `h1` longo feito à mão ("Educação: quanto a Prefeitura investe e se as crianças aprendem") dentro de `EducacaoHeroSection`, que empilha mínimos legais, valor por aluno, IDEB, memória de cálculo e resumo de emendas num bloco só. O aviso de ano em andamento é um `<p>` solto; "Para fiscalizar" é um `SectionHeader` com seções abertas (emendas, contratos, fornecedores), sem `ParaFiscalizarSection`. A home tem o card "A educação da cidade está melhorando?" (nota do IDEB, ciclo anterior, meta, ranking, apoio do mínimo), mas a página monta o IDEB por outro caminho (`getEducacaoMetrics` + histórico, em `view-model.ts`), enquanto a home usa `getResumoEducacao` e `buildEducacaoResumoCard` (`app/[portalSlug]/view-model.tsx:88`): não há paridade garantida.

**Approach:** Anatomia da Epic 29 mantendo as decisões da 24.7 (aprendizado no topo): `PageHeader`; Resposta = card da home (helper único + teste de paridade); Explicação em blocos com título em pergunta e Fonte no formato único; "Para fiscalizar" recolhido no fim, reaproveitando emendas, contratos e fornecedores que a página já tem. Nada sai da página.

## Boundaries & Constraints

**Always:**
- Resposta = card da home: pergunta "A educação da cidade está melhorando?", nota do IDEB, ciclo anterior com variação, meta e frase de ranking saem de um helper único em `lib/situacao-cidade.ts` (padrão `respostaArrecadacao`/`respostaExecucaoOrcamento`), usado pelo card da home (`montarCardEducacao`) e pela página. Teste de paridade home x página (mesmo ano e portal). Hoje o card usa só a etapa dos anos iniciais (`getResumoEducacao`, `educacao-metrics.ts:195`); a Resposta mostra o mesmo número (ver decisão D1 sobre as duas etapas).
- IDEB é bienal: "ciclo anterior", nunca "ano anterior" (24.7). Variação com sinal e palavra ("subiu"/"caiu"), não só cor. Sem ciclo anterior: "—" com a causa. "Meta" continua visível, com a causa quando o MEC não definiu. Notas e variação de IDEB em 1 casa (já é o padrão); percentuais de destaque com `fmtPercent(valor, 1)`; os dois mínimos legais mantêm 2 casas (limite legal).
- `PageHeader`: `h1` "Educação", frase-guia curta, eyebrow `formatExercisePeriod` (a página mistura IDEB bienal e execução anual; o eyebrow vale para a parte financeira), `AvisoFonte` como filho, com o aviso de "ano em andamento" saindo do `<p>` solto do hero para esse padrão. O loader passa a carregar o frescor como em `receitas/loader.ts`.
- Explicação, nesta ordem (decisão D2), cada bloco nos sete passos com `CardRodape`/`sourceLineProps` e `LeiLink` onde há lei:
  1. "As crianças da rede municipal estão aprendendo?" — `EducacaoAprendizadoSection` (as duas etapas, histórico, ranking, ciclo anterior); âncora `#aprendizado` mantida. É a decisão da 24.7: nenhum bloco financeiro antes dele.
  2. "A Prefeitura aplica o mínimo exigido em educação?" — `DestaqueMinimo` MDE e Fundeb profissionais, com `leiDoMinimo`; o mínimo é de **aplicação**, não de repasse. Fundeb continua exibido; revisão do texto fica na 24-11 (fonte SIOPE).
  3. "Quanto a Prefeitura investe por aluno?" — `EducacaoIndicadoresApoio` (valor por aluno e alunos da rede, modais mantidos), valor em R$ da época dito na tela.
  4. "De onde vem o dinheiro da educação?" — `EducacaoOrigemRecursosSection` (título hoje "O que entrou"; passa a pergunta com `tituloDoExercicio`).
  5. "Quanto a Prefeitura reservou e pagou em educação a cada ano?" — `EvolucaoAnual` com `perguntaDaSerie`, intervalo calculado dos pontos reais; memória de cálculo (`EducacaoMemoriaCalculo`) vira o "Ver detalhes" do bloco; "reservar não é pagar" mantido.
- "Para fiscalizar" (`ParaFiscalizarSection`), itens recolhidos com título em pergunta e resumo com número, nesta ordem: emendas (mesma `EmendasSection`/`EmendasFederaisTable` de `/saude`, nome do parlamentar visível; só se houver emendas), contratos (`EducacaoContratosSection`, `?contratoNumero=` e modal preservados), fornecedores. O CSV de contratos vai para o fim da seção como `ShowYourWorkButton variante="link"` (`contratos_educacao.csv`), não menu de três pontos. Âncoras `#emendas-educacao`, `#fornecedores-educacao` e `#para-fiscalizar` continuam abrindo o item. O resumo de emendas do hero (`EducacaoEmendasResumo`) deixa de ser bloco do topo.
- Número que aparece na home e na página (nota do IDEB, ciclo anterior, meta, ranking, mínimo MDE) vem de função única em `@transparencia/db`/helper compartilhado; a página não recalcula (regra 2). Texto de apoio em sequência agrupado em `space-y-1`; textos enxutos, revisados pelo `editor-cidadao` (invocado de verdade); termos novos em `docs/glossario-cidadao.md`.
- Cidade sem portal municipal (`semPortalMunicipal`): mesma anatomia com `PageHeader`, Resposta, blocos de dado federal/SIOPE que existem e `FiscalizacaoFederalArea` em "Para fiscalizar"; sem execução municipal, os blocos 4 e 5 não aparecem. Cidade sem provedor sem SIOPE no ano continua usando `respostaDoAnoSemProvedor`.
- Regra 23 (sem tenant, UF ou ano fixo; média estadual dinâmica, `Média ${uf}` ou "Média estadual"), regra 20 (`LeiLink`), regra 27 (valor derivado diz que é estimativa).

**Never:** mudar rota, menu, queries SQL ou dbt; editar `public/llms*.txt` à mão (só `pnpm --filter web llms:generate`, e só se rota ou métrica mudar); mexer na imagem OG (`opengraph-image.tsx`, deferred-work); rodar `db/test/build`, `elt/extract` ou algo que apague o banco local 5544; trocar o texto do Fundeb (24-11).

## I/O & Edge-Case Matrix

| Cenário | Estado | Esperado |
|---|---|---|
| Ano fechado, com IDEB | nota + ciclo anterior | pergunta no presente ("está melhorando?"), nota, "ciclo anterior X em AAAA, +Y,Y ponto", meta, ranking; idêntico ao card da home |
| Ano em andamento | parcial | aviso no `PageHeader`; IDEB do último ciclo; financeiro "parcial, até {período}" |
| Sem ciclo anterior | só uma nota | "—" com a causa; etapa não some |
| Sem meta definida pelo MEC | meta nula | "Meta" com a causa |
| Ranking: total de redes mudou | ciclos com totais diferentes | texto diz isso em vez de comparar posições |
| Sem SIOPE no ano | `valorPorAluno` sem valor | causa dita (sem dado publicado / não informado ao governo federal); bloco 3 sem número |
| Sem emendas | lista vazia e Estado sem emendas | item de emendas não aparece |
| Sem fornecedores | lista vazia | item mostra "Sem pagamentos a fornecedores registrados" |
| `?contratoNumero=` | deep link | item de contratos abre e o modal do contrato abre |
| Sem portal municipal | `semPortalMunicipal` | anatomia sem execução municipal; emendas federais em "Para fiscalizar" |
| Home sem card | `temEducacaoDestaque` falso | página ainda mostra Resposta com "—" e a causa, sem card na home |

</frozen-after-approval>

## Code Map

- `apps/web/app/[portalSlug]/educacao/page.tsx` (281 l.) -- hoje: `EducacaoHeroSection`, aprendizado, origem, evolução, "Para fiscalizar" à mão. Reescrever na anatomia.
- `.../educacao/view-model.ts` (626 l.) -- `aprendizado` (l. 583), `minimosLegais` (l. 606), `valorPorAluno`; `seloFonte`; Resposta passa a vir do helper.
- `.../educacao/loader.ts` (223 l.) -- adicionar `loadSourceFreshnessOrEmpty` (modelo `receitas/loader.ts`).
- `apps/web/lib/situacao-cidade.ts:305,485-520` -- `PERGUNTA_EDUCACAO`, `montarCardEducacao`; criar `respostaEducacao` ao lado; `lib/escopo-bloco.ts` (`pickTense`).
- `apps/web/app/[portalSlug]/view-model.tsx:88` -- `buildEducacaoResumoCard` (nota, ciclo anterior, meta, ranking da home); reaproveitar a mesma construção na página, sem segunda conta.
- `packages/db/src/queries/educacao-metrics.ts:195` -- `getResumoEducacao` (home, anos iniciais) x `getEducacaoMetrics`/ranking (página): confirmar que dão a mesma nota e o mesmo ciclo anterior; se divergirem, corrigir na camada de dados.
- `apps/web/components/educacao/educacao-hero-section.tsx` (128 l.) -- desmembrar: mínimos (`DestaqueMinimo`), indicadores de apoio, IDEB (`DestaqueIdeb`), memória de cálculo, resumo de emendas.
- `educacao-aprendizado-section.tsx`, `educacao-origem-recursos-section.tsx`, `educacao-contratos-section.tsx` (`CardRodape` l. 210, CSV l. 224), `educacao-historico-section.tsx` (citação da Nota Informativa do Ideb l. 318, já coberta por `saude-educacao-divisorias.spec.ts`).
- Modelo: `receitas/page.tsx` (`PageHeader`, `AvisoFonte`, Resposta, `ParaFiscalizarSection`), `saude/page.tsx` (`ParaFiscalizarSection` l. 253; `EmendasFederaisTable`), `orcamento/page.tsx` pós-29.6.
- `apps/web/components/para-fiscalizar-section.tsx` -- `description` + filhos.
- `apps/web/llms/llms.template.txt` e `llms-full.template.txt` -- só se rota ou métrica mudar (esperado: não).
- Specs: `educacao/page.spec.tsx` (993 l.), `view-model.spec.ts` (503 l.), `loader.spec.ts`, `components/educacao/*.spec.tsx`, `lib/situacao-cidade.spec.ts`, `app/[portalSlug]/view-model.spec.ts`.

## Tasks & Acceptance

**Execution:**
- [ ] `lib/situacao-cidade.ts` (+ spec) -- `respostaEducacao` (pergunta, nota, ciclo anterior, variação, meta, ranking, apoio do mínimo); `montarCardEducacao` e a página usam o mesmo helper -- paridade home x página
- [ ] `app/[portalSlug]/view-model.tsx` -- `buildEducacaoResumoCard` alimenta o helper; sem conta duplicada
- [ ] `educacao/loader.ts`, `educacao/view-model.ts` -- frescor, `seloFonte`, Resposta do helper
- [ ] `educacao/page.tsx` -- `PageHeader`, Resposta, 5 blocos com Fonte, `ParaFiscalizarSection`
- [ ] `components/educacao/*` -- desmembrar o hero; títulos de bloco em pergunta; CSV como link no fim do item de contratos; textos pelo `editor-cidadao`
- [ ] sem portal municipal -- mesma anatomia; `FiscalizacaoFederalArea` dentro de "Para fiscalizar"
- [ ] `docs/glossario-cidadao.md`, `DESIGN.md`/`EXPERIENCE.md` só se mudar papel; `llms:generate` só se necessário; CHANGELOG
- [ ] Specs -- cobrir a matriz e a paridade; ajustar `page.spec.tsx` (993 l.) aos novos títulos e âncoras
- [ ] `deferred-work.md` -- registrar o que ficar fora (imagem OG; prints manuais; itens já abertos de contratos de educação)

**Acceptance Criteria:**
- Given `/educacao` com IDEB, when carrega, then o primeiro `h2` é a pergunta da Resposta e nota, ciclo anterior, meta e ranking são idênticos aos do card da home (mesmo ano e portal), e nenhum bloco financeiro vem antes do aprendizado.
- Given "Para fiscalizar", when o cidadão abre a página, then emendas, contratos e fornecedores estão recolhidos, cada um com título em pergunta e número no resumo, e `#emendas-educacao`, `#fornecedores-educacao` e `?contratoNumero=` os abrem.
- Given a lista de contratos, when o cidadão quer a planilha, then há link de CSV no fim do item.
- Given cidade sem portal municipal, when abre `/educacao`, then segue `PageHeader` + Resposta + Fonte no formato único + emendas federais em "Para fiscalizar".
- Given qualquer cidade e qualquer intervalo de anos, then nenhum título, rótulo ou média traz município, UF ou ano fixo.

## Decisões do Julio (2026-12-12)

D1, D2 e D3: aprovadas como recomendadas. D4 sem resposta explícita: seguir a recomendação (eyebrow com o período do exercício).

- **D1 — A Resposta mostra uma etapa ou as duas?** A home mostra só os anos iniciais. Recomendação: a Resposta repete exatamente o card (anos iniciais, paridade simples) e o bloco 1 mostra as duas etapas. Alternativa: mudar também o card da home para mostrar as duas (muda a home, fora do escopo da epic).
- **D2 — A Resposta já é o aprendizado; o bloco 1 repete?** Se a Resposta traz a nota do IDEB, o bloco 1 ("estão aprendendo?") fica com o detalhe (duas etapas, histórico, ranking). Recomendação: manter assim, com o bloco 1 como o "Ver detalhes" natural da Resposta. Alternativa: fundir Resposta e bloco 1 numa seção só.
- **D3 — Mínimo legal na Resposta?** O card da home leva o mínimo de MDE como apoio ("E a Prefeitura aplica o mínimo exigido?"). Recomendação: o apoio aparece na Resposta (paridade com o card) e o bloco 2 detalha os dois mínimos.
- **D4 — Eyebrow do exercício no `PageHeader`.** A página mistura IDEB (bienal) e execução anual. Recomendação: eyebrow com o período do exercício, e o IDEB diz o próprio ciclo no número.

## Riscos a confirmar na implementação

- `getResumoEducacao` (home) e o histórico/ranking da página podem divergir em nota, ciclo anterior ou ranking; o teste de paridade existe para pegar isso. Se divergirem, corrigir na camada de dados, não na tela.
- `page.spec.tsx` tem 993 linhas e deve quebrar em vários pontos; reescrever por bloco, não por snapshot.
- Nenhuma alteração prevista em `elt/transform` ou dbt; se aparecer, avisar o orquestrador para rodar `make test` completo antes do merge.

## Implementation Notes

- **editor-cidadao (rodado na correção da review):** textos novos conferidos contra o glossário. Mudaram: (1) sem nota, "O Ideb dos anos iniciais ainda não foi publicado" virou "A nota do Ideb do 1º ao 5º ano ainda não foi publicada" (jargão "anos iniciais"); (2) "O mínimo vale para o que a Prefeitura aplica, não para o que recebe" virou "O mínimo é medido sobre o que a Prefeitura aplica, não sobre o que recebe" (ambíguo). Sem mudança: pergunta da Resposta, "Ideb, era X" e "ciclo anterior" (batem com o glossário), frase do mínimo por área ("Sim/Em andamento/Ainda não"), título e descrição do bloco do Ideb, texto curto do Fundeb (sem "cumpriu/irregular").
- **Paridade de ano:** home e página usam o mesmo padrão (ano corrente sem `?ano`); `targetAno` do loader da página passou a ser obrigatório. Sem divergência na camada de dados.
- **Mobile das emendas estaduais:** o cartão abre o mesmo `Detalhes` do desktop (via `renderExpandedRow`); o `detalhes: null` não é lido. Coberto por teste.

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm test` e `pnpm typecheck` -- expected: verdes
- `pnpm --filter web llms:generate` -- expected: sem diferença (ou só o esperado)

**Manual checks:**
- Prints antes/depois de `/educacao` em Porciúncula e numa cidade sem provedor municipal (390px e desktop), ano fechado, em andamento e com `?contratoNumero=`.
