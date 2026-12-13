"use client";

import { DenseTable, SectionHeader } from "@transparencia/ui";
import type { ReactNode } from "react";

export interface CadprevParcelamentoItem {
  numeroCadprev: string;
  descricao: string;
  elemento: string;
  empenhado: number;
  pago: number;
  dataEmpenho?: string;
}

export interface PrevidenciaActuarialRiskSectionProps {
  ano: number;
  cadprev?: CadprevParcelamentoItem[];
  className?: string;
  previdenciaSigla?: string;
  /** Linha de fonte no fim do bloco. */
  rodape?: ReactNode;
}

const COLUNAS_CADPREV = [
  {
    header: "Registro CADPREV",
    accessorKey: "numeroCadprev" as const,
  },
  {
    header: "Objeto do parcelamento",
    accessorKey: "descricao" as const,
    className: "max-w-sm",
  },
  {
    header: "Reservado",
    accessorKey: "empenhado" as const,
    align: "right" as const,
    format: "currency" as const,
  },
  {
    header: "Pago",
    accessorKey: "pago" as const,
    align: "right" as const,
    format: "currency" as const,
  },
];

/** Acordos de parcelamento de dívida da Prefeitura com o instituto (CADPREV). A série atuarial fica em "Para fiscalizar". */
export function PrevidenciaActuarialRiskSection({
  ano,
  cadprev = [],
  className,
  previdenciaSigla = "RPPS",
  rodape,
}: PrevidenciaActuarialRiskSectionProps) {
  return (
    <section id="cadprev" className={`space-y-4 ${className || ""}`}>
      <SectionHeader
        title="A Prefeitura tem dívidas parceladas com o instituto?"
        description="São acordos em que a Prefeitura se comprometeu a pagar, em parcelas, valores que devia ao instituto. Ficam registrados no CADPREV, do Ministério da Previdência."
      />
      <div className="space-y-2">
        {cadprev.length > 0 ? (
          <DenseTable
            data={cadprev}
            columns={COLUNAS_CADPREV}
            searchableKeys={["numeroCadprev", "descricao"]}
            exportFilename={`cadprev-parcelamentos-${ano}.csv`}
          />
        ) : (
          <p>Nenhum acordo de parcelamento registrado em {ano}.</p>
        )}
        <p className="caption">
          Só entram acordos formais com o {previdenciaSigla}, não multas pagas a
          outros credores, como a Receita Federal.
        </p>
      </div>
      {rodape}
    </section>
  );
}
