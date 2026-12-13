"use client";

import { DenseTable, fmtCurrency, fmtPercent } from "@transparencia/ui";
import type { AnnualActuarialTrend } from "./previdencia-causas-section";

const COLUNAS_SERIE = [
  { header: "Exercício", accessorKey: "ano" as const },
  {
    header: "Aporte reservado",
    accessorKey: "aporteExigido" as const,
    align: "right" as const,
    format: "currency" as const,
  },
  {
    header: "Aporte repassado",
    accessorKey: "aporteQuitado" as const,
    align: "right" as const,
    format: "currency" as const,
  },
  {
    header: "Parte repassada",
    accessorKey: "taxaAdimplencia" as const,
    align: "right" as const,
    format: "percent" as const,
  },
  {
    header: "Dívida amortizada",
    accessorKey: "amortizacaoDivida" as const,
    align: "right" as const,
    format: "currency" as const,
  },
];

/** Tabela da evolução anual do aporte: client porque `renderMobileRow` é função e não cruza a fronteira do servidor. */
export function PrevidenciaSerieAporteTabela({
  trend,
}: {
  trend: AnnualActuarialTrend[];
}) {
  return (
    <DenseTable
      data={trend}
      columns={COLUNAS_SERIE}
      enableExportCsv={false}
      renderMobileRow={(item) => ({
        resumo: (
          <div className="space-y-0.5">
            <strong>{item.ano}</strong>
            <span className="caption numeric block">
              Reservado {fmtCurrency(item.aporteExigido)} · Repassado{" "}
              {fmtCurrency(item.aporteQuitado)}
            </span>
          </div>
        ),
        detalhes: (
          <div className="space-y-1 pr-6">
            <p className="caption">
              Parte repassada: {fmtPercent(item.taxaAdimplencia, 0)}
            </p>
            <p className="caption">
              Dívida amortizada: {fmtCurrency(item.amortizacaoDivida)}
            </p>
          </div>
        ),
      })}
    />
  );
}
