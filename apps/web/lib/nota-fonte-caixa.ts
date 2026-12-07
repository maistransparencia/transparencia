import type { SiconfiPosicaoFinanceiraDTO } from "@transparencia/db";

const MONTH_NAMES = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

export const FRASE_DIVISAO_NAO_CONFIRMADA =
  "Não foi possível confirmar a divisão do caixa por fonte de recurso (livre ou com destino definido), por isso ela não é mostrada.";

type CampoNotaCaixa = Pick<
  SiconfiPosicaoFinanceiraDTO,
  "fonteTotal" | "statusReconciliacao" | "periodoReferencia"
>;

/** Nota de fonte do total de caixa: de onde vem o valor e a que mês se refere. `null` quando a MSC confere (a legenda do card já informa o mês). */
export const notaFonteCaixa = (posicao: CampoNotaCaixa): string | null => {
  if (posicao.fonteTotal === "rgf") {
    const mes = MONTH_NAMES[posicao.periodoReferencia.mes - 1] ?? "";
    return `Valor declarado pela Prefeitura no Relatório de Gestão Fiscal (RGF), posição de ${mes} de ${posicao.periodoReferencia.ano}.`;
  }
  if (posicao.statusReconciliacao === "sem_referencia") {
    return "Dados enviados ao Tesouro Nacional (Siconfi), ainda não conferidos com o Relatório de Gestão Fiscal.";
  }
  return null;
};
