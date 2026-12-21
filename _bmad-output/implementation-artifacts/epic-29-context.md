# Epic 29 Context: Anatomia de Página: a Mesma Gramática em Todas as Páginas

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Cada página de tema do portal fala um dialeto próprio (títulos afirmativos ou em Title Case, três formatos de fonte, casas decimais diferentes, material de especialista no meio do texto, linguagem de auditor). A home, refeita na Epic 27, já segue a gramática certa: eyebrow, pergunta, número, régua, fonte e "Ver detalhes". Esta epic leva essa gramática a todas as páginas de tema, sem mudar menu nem rotas (reforma, não mudança de casa), para que o cidadão aprenda o layout uma vez e leia o resto sem esforço. Tudo continua aberto, sem paywall: listas completas ficam em "Para fiscalizar".

## Stories

- Story 29.1: Contrato da anatomia e piloto em Saúde, Despesas e Licitações
- Story 29.2: Um formato de Fonte em todo o portal
- Story 29.3: Licitações: lista de linhas na Resposta, tabela em "Para fiscalizar"
- Story 29.4: Pessoal (Folha de Pagamento)
- Story 29.5: Receitas
- Story 29.6: Execução Orçamentária
- Story 29.7: Educação
- Story 29.8: Obras
- Story 29.9: Previdência
- Story 29.10: Emendas
- Story 29.11: Farmácia SUS e Radar Cívico
- Story 29.12: Saúde e Home: ajustes finais
- Story 29.13: Licitações nas cidades sem portal próprio: as 5 maiores no corpo
- Story 29.14: Home: Card de Licitações e Contratos
- Story 29.15: Receitas: Emendas Parlamentares com o Número Certo

## Requirements & Constraints

- Toda página de tema abre com `PageHeader` (`h1` curto, frase-guia; eyebrow do exercício só nas administrativas) e segue três zonas: Resposta, Explicação (2 a 5 blocos) e "Para fiscalizar" no fim, recolhida.
- Todo `h2` é pergunta em linguagem comum com escopo temporal (`tituloDoExercicio`, `perguntaDaSerie`, `pickTense`); nada em Title Case.
- Todo bloco segue sete passos na ordem: eyebrow, pergunta, frase de contexto, número com período, régua, nota de leitura, **fonte e ação no fim do bloco**.
- Nenhuma informação sai da página: tabelas longas, CSV e cruzamentos mudam de posição e estado inicial, não somem.
- Percentuais de destaque com uma casa (`fmtPercent(valor, 1)`), salvo exceção do limite legal.
- Textos revisados com `editor-cidadao`; jargão só com explicação ao lado; valor derivado diz que é estimativa.
- Sem literal de município, UF ou ano; leis com link (regra 20); `llms.txt` só muda se rota ou métrica mudar.
- `pnpm test` e `pnpm typecheck` passam; prints antes/depois em Porciúncula e numa cidade sem provedor municipal.
- Fora do escopo: menu, rotas, comparação com cidades do mesmo porte, páginas de texto (`/sobre`, `/metodologia`, `/como-atualizamos`, termos, privacidade).

## Technical Decisions

- Contrato visual em `DESIGN.md` (aparência: `page-header`, `para-fiscalizar`, `card-rodape`, descrição de `section-header` em `max-w-prose`) e `EXPERIENCE.md` (comportamento: Information Architecture, Open Questions).
- Componentes da epic: `PageHeader` e `formatExercisePeriod` (`apps/web/components/page-header.tsx`), `ParaFiscalizarSection` (`apps/web/components/para-fiscalizar-section.tsx`, `id="para-fiscalizar"` fixo).
- Peças da home em `packages/ui`: `VereditoBadge`, `ResumoLinha`, `CardRodape` ("Fonte: X" em `caption` + ação à direita, `min-h` de toque).
- Camada de apresentação burra: lógica e dados ficam em `@transparencia/db`.

## UX & Interaction Patterns

- A Resposta de uma página com card na home usa a mesma query, valor e veredito do card.
- Avisos de topo (ex.: "Ano em andamento") entram como filhos do `PageHeader`.
- Itens em "Para fiscalizar" são `collapsible-section` recolhidos com título em pergunta e resumo com número.

## Cross-Story Dependencies

- 29.1 define o contrato e os componentes; todas dependem dela.
- 29.2 (formato de Fonte) vem antes das páginas 29.4+ para não retrabalhar; 29.12 confere a home com o formato da 29.2.
- 29.3 depende da 29.1 (lista de linhas, deep link da regra 24 preservado).
