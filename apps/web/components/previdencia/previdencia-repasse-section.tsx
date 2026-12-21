import { fmtCompact, SectionHeader } from "@transparencia/ui";
import type { ReactNode } from "react";
import { pickTense } from "@/lib/escopo-bloco";

export interface PrevidenciaRepasseSectionProps {
  ano: number;
  isCurrentYear: boolean;
  totalLiquidado: number;
  totalPago: number;
  /** Gráficos de origem e de destino do dinheiro repassado. */
  children?: ReactNode;
  rodape: ReactNode;
}

/** Bloco "Quanto foi pago com previdência e de onde veio o dinheiro?": pago, conferido (liquidado), origem e destino. O total inclui encargos (INSS, plano de saúde), não só o que vai ao instituto. */
export function PrevidenciaRepasseSection({
  ano,
  isCurrentYear,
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
      <SectionHeader
        title={pickTense(
          isCurrentYear,
          "Quanto já foi pago com previdência e de onde veio o dinheiro?",
          `Quanto foi pago com previdência em ${ano} e de onde veio o dinheiro?`,
        )}
      />
      <p>
        {pickTense(isCurrentYear, "Até agora", `Em ${ano}`)}, a Prefeitura e os
        fundos municipais pagaram{" "}
        <strong className="text-ink">{fmtCompact(totalPago)}</strong> com
        previdência e encargos, não só ao instituto: entram também o INSS e o
        plano de saúde dos servidores.
        {aindaNaoPago > 0
          ? ` Outros ${fmtCompact(aindaNaoPago)} já foram conferidos (liquidados) e ainda não foram pagos.`
          : ""}
      </p>
      {children}
      {rodape}
    </section>
  );
}
