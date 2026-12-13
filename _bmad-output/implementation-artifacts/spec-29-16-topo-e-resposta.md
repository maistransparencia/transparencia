---
title: 'Topo e Resposta: o número que responde domina a página (AnswerBlock)'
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
  - '{project-root}/_bmad-output/implementation-artifacts/spec-29-9-previdencia.md'
  - '{project-root}/_bmad-output/implementation-artifacts/spec-29-8-obras.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** o topo de `/previdencia` (29.9) e das demais páginas com Resposta "está apagado" (Julio, 2026-12-13). Medido no código: (1) a pergunta fica a ~36 px do número (`SectionHeader` com `pb-5` mais `space-y-4` do bloco); o cidadão lê pergunta e resposta como dois assuntos; (2) a faixa `AlertBox info` do `AvisoFonte` (fundo azul, borda, título em negrito) pesa mais que o número, mesmo quando o atraso é de um dia; (3) há cinza demais: o subtítulo do `PageHeader` está em `text-mute2`, a "frase" da Previdência em `lead`, e tudo que explica tem o mesmo peso; (4) cada página monta a Resposta à mão (`previdencia-resposta.tsx`, `obras-resposta.tsx`, `educacao-resposta.tsx`, `hero-dois-valores.tsx` e heróis inline em Despesas, Receitas, Orçamento, Pessoal e Pessoal sem portal): mesma ideia, ritmo e ordem diferentes; (5) `stat-value-lg` deveria ser "um por página" (DESIGN.md l. 314 e EXPERIENCE.md l. 33 e 89), mas há quatro páginas com dois (ver inventário).

**Approach:** padrão aprovado pelo Julio a partir do mockup da Sally. Um único componente `AnswerBlock` em `packages/ui` (eyebrow do exercício, pergunta, número, o que o número mede, achado, régua, notas, Fonte) usado por todas as Respostas; `AvisoFonte` com gravidade (leve = linha com ícone, grave = faixa) calculada em `@transparencia/db`; subtítulo do `PageHeader` em `mute`; `RespostaPrevidencia` com manchete, unidade, achado e estimativa. Migração em ondas, cada uma com os testes de paridade existentes verdes.

## Decisões já fixas (Julio, 2026-12-13)

1. Número da Resposta em **azul** (`text-brand-text`, como Receitas hoje); `DESIGN.md` passa a aceitar (hoje diz "Não há variante em cor de marca", l. 316). Tom semântico (`warn-text`, quando abaixo do mínimo) continua valendo sobre o azul.
2. Aviso de fonte em dois níveis: **leve** (passou do prazo previsto) e **grave** (atraso maior que 2 ciclos da frequência esperada da fonte), calculado na camada de dados.
3. Previdência, aporte parcial: manchete = **percentual repassado**, selo "Estimativa", valor em reais abaixo.
4. Subtítulo do `PageHeader`: `mute2` para `mute`.
5. CSV sobe para a **ação da linha de Fonte** (`CardRodape`).
6. Eyebrow do exercício desce para **dentro do bloco da Resposta**.
7. "Sem aporte a cobrar": régua = pago no ano anterior se existir; senão sem régua e registrado no `deferred-work.md`.

## Boundaries & Constraints

**Always:**
- **Um `stat-value-lg` por página, e só dentro do `AnswerBlock`** (D1). Nenhuma página escreve `stat-value-lg` à mão depois da migração; teste de varredura (`components/answer-block-unico.spec.ts`) falha se `stat-value-lg` aparecer fora de `packages/ui` (`answer-block.tsx`, `indicator.tsx`) e `globals.css`. Valores secundários usam `stat-value` (24/30 px).
- **Mesmo número e mesma ordem de leitura em todas as páginas:** eyebrow do exercício, pergunta (h2), número, o que ele mede, achado, régua, notas, Fonte. O número vem do mesmo helper da home quando há card (`respostaObras`, `respostaEducacao`, `mancheteLimite` do Pessoal etc.); a migração **não muda número, manchete ou selo**, só a apresentação. Testes de paridade existentes (ano fechado, em andamento, sem `?ano`) seguem verdes sem editar os valores esperados.
- **Cálculo no loader, nunca no view-model** (fronteira servidor/cliente): `gravidade` do aviso e `resposta` são calculadas em `loader.ts`/`lib/frescor-fontes.ts`; `view-model.ts` só repassa e **não importa `@transparencia/db` nem `frescor-fontes` por valor** (só tipos). Os testes de fronteira já existentes (`components/obras/fronteira-cliente-servidor.spec.ts` e equivalentes) continuam verdes.
- **Um vocabulário por conceito:** "Estimativa" (selo), "repassado", "falta repassar"; mesma palavra na Resposta, na barra e na nota. Termos novos no `docs/glossario-cidadao.md`.
- **Textos enxutos**, revisados pelo `editor-cidadao` **invocado de verdade** na implementação (a "Creuza"); texto de apoio em sequência agrupado em `space-y-1`. `contador-publico` e `jurista-fiscal` revisam o selo "Estimativa" e a nota do aporte.
- Regra 23: nenhum município, UF ou ano fixo em título, rótulo, aviso ou teste; o instituto vem do tenant. Regra 9: nomes por extenso (`gravidadeAviso`, não `grav`). Regra 26: identificadores novos de infraestrutura em inglês (`AnswerBlock`, `numberTone`), domínio em português (`manchete`, `achado`, `estimativa`).

**Never:** mexer em `modal-dialog`; mudar número, manchete, selo ou pergunta de página; mudar rota, menu, SQL ou dbt (ver D2); mexer em `opengraph-image.tsx`; criar `stat-value-xl`; usar cor de marca em número que não seja a Resposta; rodar `db/test/build`, `elt/extract` ou algo que apague o banco 5544.

## API do `AnswerBlock` (`packages/ui/src/components/answer-block.tsx`)

```ts
export interface AnswerBlockProps {
  /** Exercício do dado ("Exercício 2026 (parcial, jan–nov)"); papel eyebrow, dentro do bloco. */
  eyebrow?: ReactNode;
  /** Pergunta do cidadão; vira o h2 (SectionHeader com pb-3). */
  question: ReactNode;
  /** Número já formatado ou manchete curta. "—" quando não há dado, nunca "0". */
  value: ReactNode;
  /** Cor do número: "brand" (padrão, text-brand-text) ou "warn" (text-warn-text, abaixo do mínimo). */
  valueTone?: "brand" | "warn";
  /** Selo ao lado do número ("Estimativa", veredito do tema). Sem veredito objetivo, sem selo. */
  badge?: ReactNode;
  /** O que o número mede, em p nu, tinta ("do aporte reservado foi repassado"). */
  measure: ReactNode;
  /** Achado ou régua em texto, p nu em cinza (mute) ("Faltam R$ 1,2 mi"). */
  finding?: ReactNode;
  /** Barra, ThresholdMeter ou BarraSegmentada, já com aria-label. */
  gauge?: ReactNode;
  /** Notas de leitura (caption), agrupadas em space-y-1. */
  notes?: ReactNode[];
  /** Linha de Fonte: CardRodape, com a ação (CSV ou "Ver detalhes") à direita. */
  footer: ReactNode;
  id?: string;
  testId?: string;
}
```

**Composição e ritmo (do mockup):** `<section aria-labelledby={idDaPergunta}>`; pergunta a **12 px** do número (`SectionHeader className="pb-3"`, que usa `section-heading-gap`; sem `space-y-4` entre os dois), número e `measure` a 8 px, `measure` e `finding` a 4 px, bloco do número e `gauge` a 16 px, `gauge` e `notes` a 8 px, `notes` e `footer` a 16 px, entre blocos 32 px. Número: `stat-value-lg` (48/60 px), azul; `measure`: `p` nu (14/16 px, tinta); `finding`: `p` nu em `text-mute`; `notes` e Fonte: `caption` (12 px). Selo na mesma linha do número no desktop; abaixo dele no celular (390 px). `value` aceita `ReactNode` e quebra linha (`text-balance`, sem `truncate`), para manchetes em frase como a das Obras.

**Acessibilidade:** hierarquia `h1` (PageHeader) > `h2` (pergunta do `AnswerBlock`) > `h2` dos blocos seguintes (`SectionHeader`); o número não é heading. `section` nomeada pela pergunta (`aria-labelledby`); número e `measure` ficam em sequência no DOM (leitor de tela lê "13,2%… do aporte reservado foi repassado"); selo é texto, não só cor; a régua leva `aria-label` em português (padrão de `BarraSegmentada`/`ThresholdMeter`); sem informação só por cor (tom `warn` sempre vem com texto "abaixo do mínimo" em `finding`). Contraste: `brand-text` sobre `page` nos dois temas (`brand-text-dark` no escuro); número grande atende 3:1 e o `measure` em tinta atende 4,5:1. Foco e alvo de toque do CSV: 44 px (`CardRodape`).

**Tema e viewport:** tokens, nunca hex; claro e escuro por `prefers-color-scheme` (já tratado pelos tokens). Verificar 390 px (número 48 px cabe com 11 caracteres, "R$ 123,4 mi") e desktop (60 px).

**Extensões em `packages/ui`:** `SectionHeader` aceita `className` (já aceita); confirmar que `cn` faz merge de `pb-5` por `pb-3` (tailwind-merge) e, se não fizer, expor `compact` em vez de brigar com a classe. `CardRodape` ganha `action?: ReactNode` (aditivo): quando presente, substitui o `Link` de `href`/`actionLabel` e mantém o filete e a altura de 44 px. Todos os usos atuais de `CardRodape` ficam como estão (prop opcional).

## Gravidade do aviso de fonte

**Onde a regra vive hoje:** `packages/db/src/queries/frescor-fontes.ts`: `montarFrescorFontes` produz `situacao` (`coleta_em_dia`, `coleta_atrasada`, `coleta_sem_registro`, `nao_monitorado`) comparando os dias desde a última coleta com `tolerancia_dias`; a tolerância vem do seed `elt/transform/seeds/seed_fontes_coleta.csv` (coluna `tolerancia_dias`, vazia em `sob_demanda`, que nunca atrasa) e a frequência da coluna `frequencia_esperada` (`diaria`, `semanal`, `mensal`, `anual`, `sob_demanda`; no web, `FREQUENCIA_EM_LINGUAGEM_COMUM` em `apps/web/lib/frescor-fontes.ts`). O web só monta o texto (`warningForStatus`, `buildSourceSeal`).

**Regra nova (sem número mágico):** o "prazo previsto" já é a `tolerancia_dias` da fonte. O **atraso** é `diasDesdeColeta - tolerancia_dias`. É **grave** quando o atraso passa de **2 ciclos** da frequência da fonte (`atraso > 2 x diasPorCiclo(frequenciaEsperada)`); **leve** quando `coleta_atrasada` mas dentro disso. `sob_demanda` nunca atrasa. Os dias do ciclo vêm de **um** mapa nomeado em `packages/db` (`DIAS_POR_CICLO_DA_FREQUENCIA`: diária 1, semanal 7, mensal 30, anual 365), com teste que lê o seed e falha se aparecer frequência sem entrada. O limite de 2 é a constante nomeada `CICLOS_DE_ATRASO_GRAVE`. Nenhum número solto na tela.
- `FrescorFonteDTO` ganha `gravidadeAtraso: "nenhuma" | "leve" | "grave"`; `FonteDaPaginaViewModel` (web) ganha `gravidadeAviso: "leve" | "grave" | null`, preenchida em `buildSourceSeal`. Os outros avisos (`coleta_sem_registro`, `nao_monitorado`, `dado_defasado`) ficam **leves** (D3).
- Sem alteração de dbt nem de seed: **muda `packages/db`** (a regra e o teste). O orquestrador roda `pnpm test` em `packages/db` (banco de teste 5545, nunca o 5544); `make test` completo só se a D2 for aprovada no sentido de coluna nova no seed.
- `AvisoFonte`: `grave` mantém `AlertBox type="info"` de hoje (título "Fonte: {descrição}", mensagem, "Como atualizamos"); `leve` vira uma linha, ícone de 16 px (`brand-text`), texto de 14 px em tinta, sem fundo nem borda, com o mesmo link "Como atualizamos". Tom continua `info` (dado desatualizado não é problema comprovado, DESIGN.md). A data também aparece na linha de Fonte do bloco, como hoje.

## Inventário (Respostas e topos hoje) e o que muda

| Página | Arquivo / componente | Hoje | O que muda | `stat-value-lg` hoje |
|---|---|---|---|---|
| Previdência | `previdencia/page.tsx` + `components/previdencia/previdencia-resposta.tsx` (`RespostaPrevidencia` em `lib/situacao-cidade.ts` ~l.1009-1150) | pergunta, `frase` em `lead`, `contexto`, barra, `nota` | `AnswerBlock`; `RespostaPrevidencia` troca `frase`/`contexto`/`nota` por `manchete`, `unidade`, `achado`, `estimativa`, `notas[]` | 0 (frase) |
| Previdência (caixa) | `components/previdencia-saldo-caixa-card.tsx` | `stat-value` já; menu/CSV na `SectionHeader` | CSV vira ação do `CardRodape`; número do saldo segue em `stat-value` | 0 |
| Previdência sem portal | `previdencia/previdencia-sem-provedor.tsx` | mesma `PrevidenciaResposta` (estado `caixa`) | só passa a usar o `AnswerBlock` por herança; manchete = saldo | 0 |
| Obras | `components/obras/obras-resposta.tsx` (`ObrasResposta`) | pergunta, `stat-value-lg` manchete, complemento, selo, barra | `AnswerBlock`; helper `respostaObras` intacto | 1 |
| Educação | `components/educacao/educacao-resposta.tsx` + `educacao-destaques.tsx` (`DestaqueMinimo`) | Ideb em `lg` **e** mínimo em `lg` | Ideb no `AnswerBlock`; `DestaqueMinimo` passa a `stat-value` | **2** |
| Licitações | `components/hero-dois-valores.tsx` usado em `licitacoes/page.tsx:167` | dois valores `lg` lado a lado | primeiro valor no `AnswerBlock`; segundo `stat-value` na mesma linha (D4) | **2** |
| Despesas | `despesas/page.tsx:99-125` (`despesas-resumo-destaque`, `<h2>` + `lg`) | herói inline | `AnswerBlock` | 1 |
| Receitas | `receitas/page.tsx:106-135` | herói inline | `AnswerBlock` | 1 |
| Orçamento | `orcamento/page.tsx:108-135` | herói inline | `AnswerBlock` | 1 |
| Orçamento sem portal | `orcamento/orcamento-sem-provedor.tsx` | `PageHeader` + `SaldoCaixaEntidadesSection` | topo igual; sem Resposta própria, nada a migrar além de `PageHeader` | 0 |
| Pessoal | `pessoal/page.tsx:136-175` (`mancheteLimite`, `corDaManchete`) | herói inline com cor semântica | `AnswerBlock` com `valueTone` | 1 |
| Pessoal sem portal | `pessoal/pessoal-sem-provedor.tsx:125-155` | **dois** `lg` (limite e gasto em 12 meses) | limite no `AnswerBlock`; gasto em 12 meses `stat-value` | **2** |
| Saúde | `components/saude-hero-section.tsx` + `saude/saude-minimo-destaque.tsx` + `saude/saude-destaques.tsx` | mínimo `lg` **e** "R$ x de cada R$ 100" `lg` | mínimo no `AnswerBlock`; origem do dinheiro `stat-value` (D5) | **2** |
| Home | cards de situação (`situacao-cidade-section.tsx`) | `stat-value`/`-sm` | nada (nenhum `lg` na home; cards são outra anatomia) | 0 |
| Emendas, Farmácia, Radar | `emendas/page.tsx`, `farmacia/page.tsx`, `radar/page.tsx` | sem Resposta (29.10, 29.11 e fora da epic) | nada; nascem no padrão nas próximas stories | 0 |

Todas as páginas acima que usam `PageHeader` perdem o `eyebrow` do exercício no topo (vai para o `AnswerBlock`); `PageHeader` mantém a prop `eyebrow` para páginas sem Resposta. `PageHeader` troca o `lede` de `text-mute2` para `text-mute` (afeta todas as páginas de uma vez).

## Ondas de migração

- **Onda 0, infraestrutura (um commit por item):** `AnswerBlock` + spec e `CardRodape.action` (`packages/ui`); gravidade em `packages/db` (+ teste que lê o seed) e `lib/frescor-fontes.ts`; `AvisoFonte` leve/grave (+ spec); `PageHeader` em `mute`; teste de varredura do `stat-value-lg` (começa permitindo as exceções atuais e fecha na Onda 4); `DESIGN.md` e `EXPERIENCE.md`. Pronto quando: `pnpm test`, `pnpm typecheck`, specs de `AvisoFonte` nos dois níveis e do `AnswerBlock` (ritmo por classes, aria, `valueTone`, sem `value`).
- **Onda 1, Previdência (caso de referência):** `RespostaPrevidencia` com os cinco estados, `previdencia-resposta.tsx` no `AnswerBlock`, caixa com o CSV na ação do `CardRodape`, loader com o pago do ano anterior. Pronto quando: paridade e `previdencia/page.spec.tsx` verdes, prints 390 e desktop, claro e escuro, ano fechado, em andamento e sem `?ano`, cidade sem portal e sem aporte.
- **Onda 2, Obras, Educação, Licitações:** `ObrasResposta`, `EducacaoResposta` + `DestaqueMinimo`, `HeroDoisValores`. Pronto quando: `respostaObras` e `respostaEducacao` sem mudança de valor, paridade home x página verde, Educação e Licitações com um único `lg`.
- **Onda 3, Despesas, Receitas, Orçamento, Pessoal (+ sem portal):** heróis inline para o `AnswerBlock`. Pronto quando: specs de página por bloco verdes e `corDaManchete` do Pessoal coberta por `valueTone`.
- **Onda 4, Saúde e fechamento:** `SaudeMinimoDestaque`/origem; o teste de varredura passa a **proibir** qualquer `stat-value-lg` fora do `AnswerBlock`; `llms` e glossário; CHANGELOG; `deferred-work.md`. Pronto quando: `pnpm test`, `pnpm typecheck`, `pnpm --filter web llms:generate` sem diferença inesperada.

Cada onda é um conjunto de commits convencionais (regra 19, sem story/task) e deixa a branch verde; nada fica pela metade entre ondas.

## RespostaPrevidencia (novo formato)

```ts
interface RespostaPrevidencia {
  estado: "aporte" | "repasse_total" | "sem_repasse" | "caixa";
  pergunta: string;
  manchete: string;        // número do AnswerBlock
  unidade: string;         // o que ele mede
  achado: string | null;   // régua em texto, cinza
  estimativa: boolean;     // true no estado "aporte": selo "Estimativa"
  segmentos: BarraSegmento[];
  notas: string[];         // caption, space-y-1
}
```

| Estado | `manchete` | `unidade` / `achado` | Selo e régua |
|---|---|---|---|
| `aporte` parcial | percentual repassado (`percentualRepassadoTexto`) | "do aporte reservado foi repassado" / "Faltam {valor}" | selo "Estimativa"; barra repassado x falta repassar |
| `aporte` quitado ou acima | "100%" (nunca acima; `percentualRepassadoTexto` já não arredonda 99,5+ para 100) | "repassado: {valor}" / "mais do que o reservado" quando acima | selo "Estimativa"; barra cheia |
| `aporte` sem repasse | "0%"? **não**: "—" | "o portal não registra repasse de aporte no ano" | selo "Estimativa"; sem barra |
| `repasse_total` (sem aporte a cobrar) | total pago com previdência e encargos (`fmtCompact`) | "pagos com previdência e encargos" / "O portal não registra aporte a cobrar no ano" | sem selo; régua = pago no ano anterior ("No ano anterior foram {valor}", ano inteiro) se existir, senão sem régua |
| `sem_repasse` | "—" | "o portal não tem pagamentos para o {sigla} em {ano}" | sem selo, sem régua |
| `caixa` (sem portal) | saldo em caixa e aplicações | "segundo o que a Prefeitura enviou ao Tesouro (Siconfi)" | sem selo; nota "os dados atuariais vêm do portal da cidade" |

O estado `repasse_total` precisa do pago do ano anterior: o loader chama `getHistoriaPrevidenciaMetrics(tenantSlug, selectedYear - 1)` (função que já existe, sem mudança em `packages/db`) e passa `totalPagoAnoAnterior: number | null` para o helper. Se o ano em andamento for comparado com um ano inteiro, a nota diz "ano anterior inteiro". A nota do aporte mantém o aviso de que o reservado não substitui o cálculo do instituto e a `LeiLink` da Lei 9.717/1998.

## I/O & Edge-Case Matrix

| Cenário | Estado | Esperado |
|---|---|---|
| Fonte em dia | `gravidadeAtraso = nenhuma`, sem outros avisos | nenhum aviso no topo |
| Atraso leve | `coleta_atrasada`, atraso <= 2 ciclos | uma linha com ícone, sem fundo, com "Como atualizamos" |
| Atraso grave | atraso > 2 ciclos | `AlertBox info` com título e fundo, como hoje |
| Fonte `sob_demanda` | sem `tolerancia_dias` | nunca atrasa; sem aviso por atraso |
| Aviso sem atraso | `coleta_sem_registro`, `nao_monitorado`, `dado_defasado` | linha leve (D3) |
| Resposta sem dado | `value = "—"` | causa dita em `measure`; nunca "0" nem "0%" como fato |
| Número longo no celular | 390 px, "R$ 123,4 mi" ou manchete em frase | quebra de linha, sem corte nem rolagem horizontal |
| Tom de alerta | Pessoal ou mínimo abaixo do limite | `valueTone="warn"` e `finding` com o texto do porquê |
| Selo "Estimativa" | Previdência `aporte` | selo e nota "como foi calculada" (regra 27) |
| Ano em andamento | cadastro parcial | eyebrow do `AnswerBlock` com "(parcial, {período})"; aviso de fonte só se atrasado |
| Dois valores (Licitações) | duas perguntas | um `lg` (D4) e o segundo em `stat-value` |
| Tema escuro | `prefers-color-scheme: dark` | número em `brand-text-dark`, aviso leve legível |
| Outro estado, histórico 2017 a 2027 | qualquer tenant | nenhum literal de município, UF ou ano |

</frozen-after-approval>

## Code Map

- `packages/ui/src/components/section-header.tsx` -- `className` já existe; conferir `cn`/merge (`pb-3`).
- `packages/ui/src/components/card-rodape.tsx` -- acrescentar `action?: ReactNode`; spec.
- `packages/ui/src/components/answer-block.tsx` (novo) + `answer-block.spec.tsx`; export em `packages/ui/src/index.ts`.
- `packages/ui/src/components/indicator.tsx:11` -- `lg: "stat-value-lg"` (tamanho do `Indicator`): confirmar usos com `size="lg"` (nenhum em app/components na varredura) e deixá-lo fora do teste de varredura.
- `apps/web/app/globals.css:383` -- `@utility stat-value-lg` fica; `DESIGN.md` l. 132-137, 314, 316 e 507 e `EXPERIENCE.md` l. 33, 89 e 201 atualizados.
- `packages/db/src/queries/frescor-fontes.ts` + `__tests__/frescor-fontes.spec.ts` -- `gravidadeAtraso`, `DIAS_POR_CICLO_DA_FREQUENCIA`, `CICLOS_DE_ATRASO_GRAVE`; teste que lê `seed_fontes_coleta.csv`.
- `apps/web/lib/frescor-fontes.ts` (194 l.) + spec (224 l.) -- `FonteDaPaginaViewModel.gravidadeAviso`, `buildSourceSeal`.
- `apps/web/components/aviso-fonte.tsx` + `aviso-fonte.spec.tsx` -- dois níveis.
- `apps/web/components/page-header.tsx` -- `text-mute2` para `text-mute`; spec.
- `apps/web/lib/situacao-cidade.ts` (~l.1009-1150, `RespostaPrevidencia`, `respostaPrevidencia`) + spec -- novo formato.
- `apps/web/app/[portalSlug]/previdencia/loader.ts` -- pago do ano anterior; `page.tsx` e `previdencia-sem-provedor.tsx` -- sem `eyebrow` no `PageHeader`.
- `components/previdencia/previdencia-resposta.tsx`, `previdencia-saldo-caixa-card.tsx`, `obras/obras-resposta.tsx`, `educacao/educacao-resposta.tsx`, `educacao/educacao-destaques.tsx`, `hero-dois-valores.tsx`, `saude-hero-section.tsx`, `saude/saude-minimo-destaque.tsx`, `saude/saude-destaques.tsx` e as páginas `despesas`, `receitas`, `orcamento`, `pessoal` (+ `pessoal-sem-provedor.tsx`), `licitacoes` -- ondas 1 a 4.
- `apps/web/llms/llms.template.txt` e `llms-full.template.txt` -- só por template + `pnpm --filter web llms:generate`; ver Impactos.

## Tasks & Acceptance

**Execution:**
- [ ] Onda 0: `AnswerBlock`, `CardRodape.action`, gravidade em `packages/db` e `frescor-fontes.ts`, `AvisoFonte` leve/grave, `PageHeader` em `mute`, teste de varredura, `DESIGN.md`, `EXPERIENCE.md`
- [ ] Onda 1: Previdência (`RespostaPrevidencia`, resposta, caixa com CSV no rodapé, loader do ano anterior)
- [ ] Onda 2: Obras, Educação, Licitações
- [ ] Onda 3: Despesas, Receitas, Orçamento, Pessoal e Pessoal sem portal
- [ ] Onda 4: Saúde; varredura proíbe `stat-value-lg` fora do `AnswerBlock`; llms, glossário, CHANGELOG, `deferred-work.md`
- [ ] Textos pelo `editor-cidadao` (invocado) em cada onda; `contador-publico` e `jurista-fiscal` no selo "Estimativa"

**Acceptance Criteria:**
- Given qualquer página com Resposta, when carrega, then a pergunta fica a 12 px do número, o número é o maior elemento do bloco (48/60 px, azul), e a ordem é eyebrow, pergunta, número, o que mede, achado, régua, notas, Fonte.
- Given fonte com atraso leve, then o topo mostra uma linha com ícone e sem fundo; com atraso grave, a faixa `AlertBox info`; sem atraso, nada. A gravidade vem de `@transparencia/db`, nunca calculada na tela.
- Given Previdência com aporte parcial, then a manchete é o percentual repassado, com selo "Estimativa", valor em reais abaixo e nota de como foi calculado; sem aporte a cobrar, o número é o total pago e a régua é o pago do ano anterior quando existe.
- Given qualquer página, then há **no máximo um** `stat-value-lg`, dentro do `AnswerBlock`; o teste de varredura falha com qualquer outro uso.
- Given as páginas migradas, then número, manchete, selo e pergunta são os de antes (testes de paridade existentes verdes sem editar valores).
- Given `PageHeader`, then o subtítulo está em `mute` e o eyebrow do exercício aparece no `AnswerBlock`, não no topo.
- Given o CSV da Previdência, then ele é a ação da linha de Fonte do bloco do caixa.
- Given tema escuro e 390 px, then nada corta, rola na horizontal ou perde contraste.
- Given qualquer cidade e intervalo de anos, then nenhum literal de município, UF ou ano.
- `DESIGN.md` e `EXPERIENCE.md` registram o padrão, a cor azul do número (exceção ao "sem cor de marca") e o eyebrow dentro do bloco; `llms` por template.

## Decisões do Julio (2026-12-13)

D1 a D8 aprovadas como recomendadas.


- **D1 — Como garantir "um `stat-value-lg` por página".** Hoje há duas em Educação, Licitações, Pessoal sem portal e Saúde. Recomendação: o `AnswerBlock` é o único dono do `lg` (teste de varredura) e o segundo valor vira `stat-value`. Alternativa: manter dois em páginas de duas perguntas (Licitações), com a regra "um por pergunta".
- **D2 — Ciclo da frequência: mapa em TypeScript ou coluna no seed?** Recomendação: mapa nomeado em `packages/db` com teste que lê o seed (sem tocar em dbt; roda só `pnpm test` do db). Alternativa: coluna `ciclo_dias` no `seed_fontes_coleta.csv` (mais fiel ao catálogo, mas exige `seeds.yml`, `make test` completo e migrar o seed em produção).
- **D3 — Os outros avisos (sem registro de coleta, fonte não monitorada, dado defasado) são leves ou graves?** Recomendação: sempre leves; só "atrasada por mais de 2 ciclos" é grave, como o Julio definiu. Esses estados não provam que o dado está velho.
- **D4 — Licitações, dois valores lado a lado.** Recomendação: o primeiro (o que responde à pergunta da página) no `AnswerBlock` em `lg`; o segundo em `stat-value`, na mesma linha no desktop e abaixo no celular. Alternativa: duas Respostas empilhadas, cada uma com `AnswerBlock` (viola "um por página").
- **D5 — Saúde entra nesta story?** A página tem a anatomia própria da Epic 20 (e a 29.12 mexe nela). Recomendação: entra na Onda 4 só com o mínimo constitucional no `AnswerBlock` e a origem do dinheiro em `stat-value`, para fechar o "um por página"; o resto da 29.12 não muda.
- **D6 — CSV na linha de Fonte também em Orçamento e Pessoal?** Hoje são links no fim da seção (29.6). Recomendação: sim, na Onda 3, para um padrão só; mudança pequena em `saldo-caixa-entidades-section.tsx` (`/orcamento`) e `pessoal-regime-section.tsx` (`/pessoal`), com os specs de página ajustados. Alternativa: deixar como estão e registrar a diferença.
- **D7 — Ícone do aviso leve: 14 ou 16 px?** O resumo do orquestrador diz 14 px; o mockup da Sally especifica 16 px (texto de 14 px). Recomendação: 16 px, como no mockup.
- **D8 — Selo "Estimativa" no aporte parcial.** Verificado no código da 29.9: a base da conta é o aporte **reservado no orçamento** (`totalAporteExigido`, o empenhado do elemento 97), não o cálculo do instituto; a nota já diz isso. Recomendação: manter o selo como o Julio decidiu (o percentual é derivado, regra 27) e deixar o `contador-publico` conferir se o texto "Estimativa" não sugere que o valor reservado é uma previsão atuarial.

## Impactos em documentação e llms

- **`DESIGN.md`:** l. 316 ("Não há variante em cor de marca") passa a abrir exceção para o número da Resposta em `brand-text`; l. 314 (um `stat-value-lg` por página, dentro do `AnswerBlock`); novo parágrafo do componente `answer-block` (escala e ritmo da tabela do mockup); l. ~488 (subtítulo em `mute`); l. ~490 (eyebrow do exercício dentro do bloco da Resposta; páginas sem Resposta seguem com eyebrow no topo); l. ~507 (`stat-value-lg` só no `AnswerBlock`); `AlertBox`/`AvisoFonte` com os dois níveis. Os arquivos `DESIGN.md.staged` e `EXPERIENCE.md.staged` do scratchpad da Sally são rascunho: conferir contra o `DESIGN.md` atual antes de aproveitar.
- **`EXPERIENCE.md`:** l. 33 (hero = `AnswerBlock`), l. 89 e 201 (um `stat-value-lg` por página; ordem de leitura do topo: aviso de fonte, Resposta, Explicação).
- **`docs/glossario-cidadao.md`:** "Estimativa", "repassado", "falta repassar", "aviso de fonte leve/grave" (este só como nota interna, não texto de tela).
- **`llms`:** só pelos templates (`apps/web/llms/*.template.txt`) e `pnpm --filter web llms:generate`. O que muda para consumidores: a Resposta de `/previdencia` (manchete em percentual, selo "Estimativa", valor em reais) e o comportamento do aviso de fonte (uma linha quando leve; faixa quando grave). Sem rota nova, sem métrica nova: esperado diff pequeno só na linha de `/previdencia` e na descrição do aviso.

## Riscos a confirmar na implementação

- `PageHeader.eyebrow` sai das páginas migradas: `page.spec.tsx` de várias páginas fixa o eyebrow no topo e vai quebrar; ajustar por bloco, não por snapshot.
- `AvisoFonte` hoje é o único usuário de `AlertBox info` no topo; os specs de `aviso-fonte.spec.tsx` precisam dos dois níveis e do caso `sob_demanda`.
- A gravidade depende de `tolerancia_dias` e da frequência do seed; fonte com tolerância vazia e frequência diferente de `sob_demanda` deve cair em "leve" ou "nenhuma", nunca em "grave" por falta de dado (teste).
- `CardRodape.action` é prop nova em componente de `packages/ui` com muitos usos: o spec precisa provar que `href`/`actionLabel` seguem iguais sem `action`.
- `Indicator size="lg"` ainda mapeia para `stat-value-lg`: o teste de varredura precisa liberar esse arquivo ou o `Indicator` perde o `lg`; nenhuma página o usa hoje (confirmar com a varredura).
- Número em frase (Obras: "N em andamento") no `stat-value-lg` de 48 px: testar o pior caso a 390 px; se quebrar mal, separar número e unidade no helper **sem mudar o texto da home**.
- `packages/db` muda (regra de gravidade): o orquestrador roda os testes do pacote (banco de teste 5545). Sem dbt e sem seed na recomendação da D2.
- Comparar o pago em andamento com o ano anterior inteiro pode induzir a erro: a nota diz "ano anterior inteiro".

## Verification

**Commands:**
- `pnpm test` e `pnpm typecheck` -- expected: verdes em cada onda
- `pnpm --filter web llms:generate` -- expected: diferença só nas linhas de `/previdencia` e do aviso de fonte

**Manual checks:**
- Prints antes/depois de uma página por onda (Previdência, Obras, Despesas, Pessoal, Saúde) em 390 px e desktop, claro e escuro; aviso leve, grave e ausente; Previdência com aporte parcial, sem aporte a cobrar (com e sem ano anterior) e cidade sem portal.

## Implementation Notes (2026-12-13, Ondas 0 e 1)

- **Onda 0:** `DIAS_POR_CICLO_DA_FREQUENCIA` e `CICLOS_DE_ATRASO_GRAVE` em `packages/db` (+ teste que lê `seed_fontes_coleta.csv`; frequência fora do mapa ou tolerância vazia nunca vira grave); `FonteDaPaginaViewModel.gravidadeAviso`; `AvisoFonte` leve (linha, ícone de 16 px) e grave (faixa); `AnswerBlock` e `CardRodape.action` em `packages/ui`; `PageHeader` em `mute`; teste de varredura `answer-block-unico.spec.ts` com lista transitória; `DESIGN.md` e `EXPERIENCE.md`.
- **Onda 1 (Previdência):** `RespostaPrevidencia` no formato novo (manchete, unidade, achado, estimativa, notas); estado `repasse_total` com a régua do pago do ano anterior (`getHistoriaPrevidenciaMetrics` do ano anterior, sem mudar `packages/db`) e nota de "ano anterior inteiro" no ano em andamento; eyebrow do exercício dentro da Resposta; CSV do caixa como ação da linha de Fonte.
- **editor-cidadao (invocado):** textos mantidos ("do aporte reservado no orçamento foi repassado", "Repassado X de Y reservados. Faltam Z.", "No ano anterior foram X.", "pagos com previdência e encargos"); "Quitado", "devido" e "em atraso" ficam fora (glossário). Entradas novas no glossário: "Estimativa (selo)" e "Repassado / falta repassar".
- **contador-publico (invocado):** o percentual é pago do elemento 97 sobre o empenhado líquido do elemento 97, ambos do mesmo ano, então pago <= reservado só por construção do dado (repasse acima do reservado limita a barra e diz que passou). O selo "Estimativa" é aceitável porque a nota ao lado diz que o reservado não substitui o cálculo do instituto; o risco de ler "Estimativa" como previsão atuarial é residual e fica registrado no deferred-work. A régua do ano anterior compara com o ano inteiro; no ano em andamento a nota diz isso.
- Tom do selo: neutro (`Badge` padrão), sem cor de veredito.

## Implementation Notes (2026-12-13, Ondas 2, 3 e 4 do orquestrador: Obras/Educação/Licitações, Despesas/Receitas/Orçamento/Pessoal, Saúde e fechamento)

- **D4 ajustada (Licitações):** o segundo valor (contratos vigentes) fica em `stat-value` no sub-bloco dentro do `footer` do `AnswerBlock`, acima da linha de Fonte; sem slot novo no `AnswerBlock`. Aprovado pelo Julio.
- **D6 ajustada:** o CSV de /orcamento e /pessoal fica como estava, sem legenda na linha de Fonte. Aprovado pelo Julio.
- **Despesas, Receitas, Orçamento:** heróis inline viram `AnswerBlock` (exercício dentro do bloco, `PageHeader` sem `eyebrow`), com `testId` e `data-testid` das notas (`orcamento-ano-anterior`, `orcamento-restos-pagos`) preservados. Textos inalterados, só movidos de lugar.
- **Pessoal:** `corDaManchete` virou `valueTone`. O "período a conferir" não tem veredito, então ganhou o tom novo `ink` no `AnswerBlock` (número em tinta, sem azul nem aviso). O painel de valores e os detalhes do RGF seguem dentro do `footer`, antes da linha de Fonte, para manter a ordem da página. Pessoal sem portal: limite no `AnswerBlock`; gasto em 12 meses em `stat-value` no sub-bloco do `footer`.
- **Saúde (D5):** só o mínimo constitucional no `AnswerBlock` (o título passa de h3 para h2, specs ajustados); a origem do dinheiro ("R$ x de cada R$ 100") em `stat-value`. O resto da 29.12 não muda.
- **/emendas (`HeroDoisValores`):** fica como exceção justificada do teste de varredura, com comentário apontando a 29.10, que redesenha a página; migrar agora seria refazer o trabalho. É a única exceção da lista.
- **editor-cidadao / contador-publico:** não invocados; nenhum texto novo, apenas textos existentes realocados. Glossário sem entradas novas. `llms:generate` não rodou: nenhuma rota, indicador ou template mudou.

