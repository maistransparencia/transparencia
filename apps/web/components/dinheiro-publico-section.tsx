import { fmtCompact, fmtPercent, ThresholdMeter } from "@transparencia/ui";
import { TemaCard } from "./tema-card";

export interface DinheiroPublicoSectionProps {
  arrecadadoTitle: string;
  totalArrecadado: number;
  previstoTotal: number;
  percentualPrevisto: number;
  receitasDetailUrl: string;
}

/** Arrecadação do ano: total arrecadado e a parte da receita prevista; sem selo e sem linha de fonte. */
export function DinheiroPublicoSection({
  arrecadadoTitle,
  totalArrecadado,
  previstoTotal,
  percentualPrevisto,
  receitasDetailUrl,
}: DinheiroPublicoSectionProps) {
  const larguraBarra = Math.min(100, Math.max(0, percentualPrevisto));
  return (
    <TemaCard
      id="dinheiro-publico"
      eyebrow="Arrecadação"
      pergunta="Quanto dinheiro entrou?"
      href={receitasDetailUrl}
    >
      <p className="stat-value">
        {fmtCompact(totalArrecadado)}
        <span className="caption ml-2 font-sans font-normal">
          {arrecadadoTitle.toLowerCase()}
        </span>
      </p>
      <ThresholdMeter
        value={larguraBarra}
        label="Arrecadado em relação à receita prevista"
        valueText={`${fmtPercent(percentualPrevisto, 0)} da receita prevista`}
      />
      <p className="caption">
        {fmtPercent(percentualPrevisto, 0)} da receita prevista de{" "}
        {fmtCompact(previstoTotal)} para o exercício.
      </p>
    </TemaCard>
  );
}
