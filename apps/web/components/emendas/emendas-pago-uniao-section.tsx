import { fmtCurrency, SectionHeader } from "@transparencia/ui";
import { TEXTOS_PAGO_DA_UNIAO } from "@/lib/rotulos-emendas-federais";

export interface EmendasPagoUniaoSectionProps {
  pagoEmenda: number;
  /** Nenhuma emenda aparece como recebida pela Prefeitura ou pelos fundos. */
  semRecebido?: boolean;
  /** Ano do seletor; o pago da União soma todos os anos de cada emenda, e não só ele. */
  ano?: number;
  rodape: React.ReactNode;
}

/** Explicação "O que a União registra como pago?": em texto, nunca em número grande nem somado ao recebido. */
export function EmendasPagoUniaoSection({
  pagoEmenda,
  semRecebido = false,
  ano,
  rodape,
}: EmendasPagoUniaoSectionProps) {
  return (
    <section
      id="emendas-pago-uniao"
      className="space-y-4"
      data-testid="emendas-pago-uniao"
    >
      <SectionHeader title={TEXTOS_PAGO_DA_UNIAO.pergunta} />
      {pagoEmenda > 0 ? (
        <p>
          A União registra {fmtCurrency(pagoEmenda)} como pago nas emendas da
          lista, somando todos os anos de cada uma
          {ano === undefined ? "" : `, e não só ${ano}`}.{" "}
          {semRecebido
            ? TEXTOS_PAGO_DA_UNIAO.criteriosSemRecebido
            : TEXTOS_PAGO_DA_UNIAO.criterios}
        </p>
      ) : (
        <p>{TEXTOS_PAGO_DA_UNIAO.semPagamento}</p>
      )}
      {rodape}
    </section>
  );
}
