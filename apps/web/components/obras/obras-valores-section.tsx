import { Indicator, IndicatorPanel, SectionHeader } from "@transparencia/ui";
import type { ObrasKpisViewModel } from "@/app/[portalSlug]/obras/view-model";

export interface ObrasValoresSectionProps {
  kpis: ObrasKpisViewModel;
  rodape: React.ReactNode;
}

/** Bloco "Quanto as obras devem custar e quanto já foi feito?": valor previsto e avanço, ambos declarados no ObrasGov.br. */
export function ObrasValoresSection({
  kpis,
  rodape,
}: ObrasValoresSectionProps) {
  const semValores = kpis.valorTotalInvestimento <= 0;
  return (
    <section
      id="obras-valores"
      className="space-y-4"
      data-testid="obras-valores"
    >
      <SectionHeader title="Quanto as obras devem custar e quanto já foi feito?" />
      {semValores ? (
        <p>O ObrasGov.br não informou valores para estas obras.</p>
      ) : (
        <IndicatorPanel columns={4}>
          <Indicator
            label="Valor previsto, todas as obras"
            value={kpis.valorTotalInvestimentoCompacto}
          />
          <Indicator
            label="Previsto, em andamento"
            value={kpis.valorEmExecucaoCompacto}
          />
          <Indicator
            label="Previsto, paradas"
            value={kpis.valorParalisadasCompacto}
          />
          <Indicator
            label="Previsto, concluídas"
            value={kpis.valorConcluidasCompacto}
          />
        </IndicatorPanel>
      )}
      <IndicatorPanel columns={2}>
        <Indicator
          label="Avanço médio informado"
          value={kpis.percentualMedioExecucaoFormatado}
          note={
            kpis.percentualMedioExecucaoFisica === null
              ? "Nenhuma obra tem avanço informado."
              : "Média do avanço informado, em obras em andamento, paradas e concluídas."
          }
        />
      </IndicatorPanel>
      <p className="caption">
        Valor e avanço são informados pela Prefeitura no ObrasGov.br. O portal
        não mede esses números.
      </p>
      {rodape}
    </section>
  );
}
