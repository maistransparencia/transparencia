"use client";

import { DenseTable, fmtCurrency, fmtDate } from "@transparencia/ui";
import { toSentenceCase } from "@/lib/sentence-case";

export interface LancamentoPrevidencia {
  dataEmpenho?: string | null;
  destino: string;
  elemento: string;
  descricao: string;
  empenhado: number;
  pago: number;
}

interface ColunaLancamento {
  header: string;
  accessorKey: keyof LancamentoPrevidencia;
  align?: "right";
  format?: "date" | "currency";
  className?: string;
}

/** Lançamentos do dinheiro repassado: client porque `renderMobileRow` é função e não cruza a fronteira do servidor. */
export function PrevidenciaLancamentosTabela({
  data,
  columns,
  exportFilename,
}: {
  data: LancamentoPrevidencia[];
  columns: ColunaLancamento[];
  exportFilename: string;
}) {
  const linhas = data.map((item) => ({
    ...item,
    descricao: `${item.elemento} - ${item.descricao}`,
  }));
  return (
    <DenseTable
      data={linhas}
      columns={columns}
      searchableKeys={["descricao", "elemento", "destino"]}
      pageSize={10}
      sortable
      exportFilename={exportFilename}
      hideCsvOnMobile
      renderMobileRow={(item) => ({
        resumo: (
          <div className="space-y-0.5">
            <strong>{item.destino}</strong>
            <span className="caption block">
              {item.dataEmpenho ? fmtDate(item.dataEmpenho) : "—"}
            </span>
            <dl className="text-right">
              <dt className="caption">Pago</dt>
              <dd className="numeric">{fmtCurrency(item.pago)}</dd>
            </dl>
          </div>
        ),
        detalhes: (
          <div className="space-y-1 pr-6">
            <p className="caption">{toSentenceCase(item.descricao)}</p>
            <p className="caption numeric">
              Empenhado: {fmtCurrency(item.empenhado)}
            </p>
          </div>
        ),
      })}
    />
  );
}
