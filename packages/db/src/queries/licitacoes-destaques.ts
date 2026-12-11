import type {
  ItemDistribucaoModalidadeMetricsDTO,
  LicitacaoEmAndamentoDTO,
} from "./licitacoes-metrics";

// Funções puras (sem acesso ao banco): usadas também por componentes de cliente.
function normalizarTexto(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

const limitarPercentual = (valor: number): number =>
  Math.min(100, Math.max(0, valor));

const MODALIDADES_SEM_LICITACAO_PROPRIA = [
  "dispensa",
  "inexigibilidade",
  "adesao",
  "sem_licitacao",
  "gap_licitacao",
];

/** Há base para a taxa: valor total das compras maior que zero, ou o valor observado do alerta de dispensa. */
export function temBaseTaxaContratacaoDireta(
  modalidades: ReadonlyArray<
    Pick<ItemDistribucaoModalidadeMetricsDTO, "valorTotal">
  >,
  alertaDispensa: { valorObservado?: number | null } | null,
): boolean {
  const totalGeral = modalidades.reduce(
    (acc, item) => acc + (item.valorTotal || 0),
    0,
  );
  const observado = alertaDispensa?.valorObservado;
  return (
    totalGeral > 0 ||
    (typeof observado === "number" && !Number.isNaN(observado))
  );
}

/**
 * Percentual do valor contratado sem licitação própria (dispensa, inexigibilidade,
 * adesão a ata e afins). Sem modalidades com valor, cai no `valorObservado` do
 * alerta de concentração em dispensa; sem nenhum dos dois, zero.
 */
export function calcularTaxaContratacaoDireta(
  modalidades: ReadonlyArray<
    Pick<ItemDistribucaoModalidadeMetricsDTO, "modalidade" | "valorTotal">
  >,
  alertaDispensa: { valorObservado?: number | null } | null,
): number {
  const totalGeral = modalidades.reduce(
    (acc, item) => acc + (item.valorTotal || 0),
    0,
  );
  if (totalGeral > 0) {
    const totalDireta = modalidades
      .filter((item) => {
        const codigo = normalizarTexto(item.modalidade || "");
        return MODALIDADES_SEM_LICITACAO_PROPRIA.some((trecho) =>
          codigo.includes(trecho),
        );
      })
      .reduce((acc, item) => acc + (item.valorTotal || 0), 0);
    return limitarPercentual((totalDireta / totalGeral) * 100);
  }
  const observado = alertaDispensa?.valorObservado;
  return typeof observado === "number" && !Number.isNaN(observado)
    ? limitarPercentual(observado)
    : 0;
}

/**
 * De onde vem a taxa: `modalidades` (valor de todas as modalidades do ano) ou
 * `estimativa_dispensa` (só o alerta de dispensa, que não mede inexigibilidade,
 * ata de outro órgão nem contrato sem processo). `null` quando não há base.
 */
export type OrigemTaxaContratacaoDireta = "modalidades" | "estimativa_dispensa";

export function origemTaxaContratacaoDireta(
  modalidades: ReadonlyArray<
    Pick<ItemDistribucaoModalidadeMetricsDTO, "valorTotal">
  >,
  alertaDispensa: { valorObservado?: number | null } | null,
): OrigemTaxaContratacaoDireta | null {
  const totalGeral = modalidades.reduce(
    (acc, item) => acc + (item.valorTotal || 0),
    0,
  );
  if (totalGeral > 0) return "modalidades";
  return temBaseTaxaContratacaoDireta([], alertaDispensa)
    ? "estimativa_dispensa"
    : null;
}

/** Licitação em aberto: em andamento ou com situação "aberta" / "em aberto". */
export function ehLicitacaoAtiva(
  licitacao: Pick<LicitacaoEmAndamentoDTO, "situacao" | "situacaoCodigo">,
): boolean {
  if (licitacao.situacaoCodigo === "em_andamento") return true;
  const situacao = normalizarTexto(licitacao.situacao ?? "");
  return situacao === "aberta" || situacao === "em aberto";
}

/** Ordena por valor (`valorEstimado ?? valor`) decrescente e, no empate, pela abertura mais recente. */
export function ordenarLicitacoesPorValor<
  T extends Pick<
    LicitacaoEmAndamentoDTO,
    "valorEstimado" | "valor" | "dataAbertura"
  >,
>(licitacoes: ReadonlyArray<T>): T[] {
  return [...licitacoes].sort((a, b) => {
    const valorA = a.valorEstimado ?? a.valor ?? 0;
    const valorB = b.valorEstimado ?? b.valor ?? 0;
    if (valorB !== valorA) return valorB - valorA;
    return (b.dataAbertura ?? "").localeCompare(a.dataAbertura ?? "");
  });
}

export function maioresLicitacoesPorValor<
  T extends Pick<
    LicitacaoEmAndamentoDTO,
    "valorEstimado" | "valor" | "dataAbertura"
  >,
>(licitacoes: ReadonlyArray<T>, quantidade: number): T[] {
  return ordenarLicitacoesPorValor(licitacoes).slice(0, quantidade);
}
