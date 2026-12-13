import { fmtCompact, SectionHeader } from "@transparencia/ui";
import type { ReactNode } from "react";

export interface PrevidenciaRepasseSectionProps {
  ano: number;
  totalLiquidado: number;
  totalPago: number;
  /** Gráficos de origem e de destino do dinheiro repassado. */
  children?: ReactNode;
  rodape: ReactNode;
}

/** Bloco "Quanto foi repassado ao instituto e de onde veio o dinheiro?": pago, conferido (liquidado), origem e destino. */
export function PrevidenciaRepasseSection({
  ano,
  totalLiquidado,
  totalPago,
  children,
  rodape,
}: PrevidenciaRepasseSectionProps) {
  const aindaNaoPago = Math.max(0, totalLiquidado - totalPago);
  return (
    <section
      id="repasses"
      className="space-y-4"
      data-testid="previdencia-repasse"
    >
      <SectionHeader title="Quanto foi repassado ao instituto e de onde veio o dinheiro?" />
      <p>
        Em {ano}, a Prefeitura e os fundos municipais pagaram{" "}
        <strong className="text-ink">{fmtCompact(totalPago)}</strong> ao
        instituto.
        {aindaNaoPago > 0
          ? ` Outros ${fmtCompact(aindaNaoPago)} já foram conferidos (liquidados) e ainda não foram pagos.`
          : ""}
      </p>
      {children}
      {rodape}
    </section>
  );
}
