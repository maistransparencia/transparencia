import type { SiconfiPosicaoFinanceiraDTO } from "@transparencia/db";

export const FRASE_DIVISAO_NAO_CONFIRMADA =
  "Não foi possível confirmar quanto do caixa tem destino definido e quanto não tem, por isso essa divisão não é mostrada.";

type CampoNotaCaixa = Pick<
  SiconfiPosicaoFinanceiraDTO,
  "fonteTotal" | "statusReconciliacao"
>;

/** Nota com a origem do total de caixa; o mês e o ano ficam sempre na legenda do valor. `null` quando a MSC confere. */
export const notaFonteCaixa = (posicao: CampoNotaCaixa): string | null => {
  if (posicao.fonteTotal === "rgf") {
    return "Valor declarado pela Prefeitura no Relatório de Gestão Fiscal (RGF), usado como referência por não bater com o Siconfi.";
  }
  if (posicao.statusReconciliacao === "sem_referencia") {
    return "Dados enviados ao Tesouro Nacional (Siconfi), ainda sem conferência com o Relatório de Gestão Fiscal.";
  }
  return null;
};
