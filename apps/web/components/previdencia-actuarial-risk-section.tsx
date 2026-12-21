"use client";

import {
  DenseTable,
  fmtCurrency,
  fmtDate,
  SectionHeader,
} from "@transparencia/ui";
import type { ReactNode } from "react";
import { toSentenceCase } from "@/lib/sentence-case";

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
            hideCsvOnMobile
            renderMobileRow={(item) => ({
              resumo: (
                <div className="space-y-0.5">
                  <strong>Registro {item.numeroCadprev}</strong>
                  <span className="block">
                    {toSentenceCase(item.descricao)}
                  </span>
                  <dl className="grid grid-cols-2 gap-3">
                    <div className="text-right">
                      <dt className="caption">Reservado</dt>
                      <dd className="numeric">{fmtCurrency(item.empenhado)}</dd>
                    </div>
                    <div className="text-right">
                      <dt className="caption">Pago</dt>
                      <dd className="numeric">{fmtCurrency(item.pago)}</dd>
                    </div>
                  </dl>
                </div>
              ),
              detalhes: (
                <div className="space-y-1 pr-6">
                  {item.elemento ? (
                    <p className="caption">Elemento: {item.elemento}</p>
                  ) : null}
                  {item.dataEmpenho ? (
                    <p className="caption">
                      Data do empenho: {fmtDate(item.dataEmpenho)}
                    </p>
                  ) : null}
                </div>
              ),
            })}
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
