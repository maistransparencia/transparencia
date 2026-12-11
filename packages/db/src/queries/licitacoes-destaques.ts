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
    return (totalDireta / totalGeral) * 100;
  }
  const observado = alertaDispensa?.valorObservado;
  return typeof observado === "number" && !Number.isNaN(observado)
    ? observado
    : 0;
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
