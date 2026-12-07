import type { SiconfiPosicaoFinanceiraDTO } from "@transparencia/db";
import { fmtPercent } from "@transparencia/ui";

export interface CaixaDaHome {
  totalOficial: number;
  /** Só quando o total é do Siconfi: contra o RGF de outro período não há comparação anual. */
  variacaoAnualPercentual: number | null;
  /** Ano da base da variação: o ano anterior ao do período exibido, não ao do seletor. */
  anoAnterior: number;
}

/**
 * Presença e valor do caixa na home, numa condição só para o card e para o resumo:
 * sem posição, sem entidades ou com órgão filtrado (o caixa é da visão consolidada)
 * não há valor a mostrar.
 */
export const caixaDaHome = (
  posicao: SiconfiPosicaoFinanceiraDTO | null | undefined,
  hasEntityFilter: boolean,
): CaixaDaHome | null => {
  if (hasEntityFilter || !posicao || posicao.entidades.length === 0) {
    return null;
  }
  return {
    totalOficial: posicao.totalOficial,
    variacaoAnualPercentual:
      posicao.fonteTotal === "siconfi"
        ? (posicao.variacaoAnualPercentual ?? null)
        : null,
    anoAnterior: posicao.periodoReferencia.ano - 1,
  };
};

/** Frase da variação anual do caixa, sempre neutra; `null` sem variação calculada. Menos de 0,05% é "igual". */
export const textoVariacaoCaixa = (
  variacao: number | null | undefined,
  anoAnterior: number,
): string | null => {
  if (variacao === null || variacao === undefined) return null;
  const arredondada = Math.round(Math.abs(variacao) * 10) / 10;
  if (arredondada === 0) return `igual a ${anoAnterior}`;
  const sentido = variacao > 0 ? "a mais" : "a menos";
  return `${fmtPercent(arredondada, 1)} ${sentido} que em ${anoAnterior}`;
};
