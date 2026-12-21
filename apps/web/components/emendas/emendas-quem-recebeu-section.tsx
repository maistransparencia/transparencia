import { DenseTable, fmtCurrency, SectionHeader } from "@transparencia/ui";
import type { EnteMunicipalLinha } from "@/app/[portalSlug]/emendas/view-model";

export interface EmendasQuemRecebeuSectionProps {
  entes: EnteMunicipalLinha[];
  rodape: React.ReactNode;
}

/** Explicação "Quem recebeu na Prefeitura?": poucos entes (Prefeitura e fundos), com o total. */
export function EmendasQuemRecebeuSection({
  entes,
  rodape,
}: EmendasQuemRecebeuSectionProps) {
  if (entes.length === 0) return null;
  return (
    <section
      id="emendas-quem-recebeu"
      className="space-y-4"
      data-testid="emendas-quem-recebeu"
    >
      <SectionHeader title="Quem recebeu na Prefeitura?" />
      <DenseTable
        data={entes}
        rowKey="documentoFavorecido"
        enableExportCsv={false}
        columns={[
          {
            header: "Prefeitura ou fundo",
            accessorKey: "nomeExibicao",
            footer: "Total",
          },
          {
            header: "Recebido",
            accessorKey: "recebidoFavorecido",
            align: "right",
            format: "currency",
            footer: fmtCurrency(
              entes.reduce((total, ente) => total + ente.recebidoFavorecido, 0),
            ),
          },
        ]}
      />
      {rodape}
    </section>
  );
}
