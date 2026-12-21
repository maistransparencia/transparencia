import type { LicitacaoSituacaoCodigo } from "@transparencia/db";

/** Variante do `Badge` por situação da licitação, igual em /licitacoes e na home. */
export const SITUACAO_BADGE_VARIANT: Record<
  LicitacaoSituacaoCodigo,
  "default" | "warning" | "success"
> = {
  homologada: "success",
  em_andamento: "warning",
  classificada: "default",
  encerrada: "default",
  nao_informada: "default",
  deserta: "default",
  fracassada: "default",
  cancelada: "default",
};
