import { ThresholdMeter } from "@transparencia/ui";
import type { RespostaArrecadacao } from "@/lib/situacao-cidade";
import { TemaCard } from "./tema-card";

export interface DinheiroPublicoSectionProps {
  resposta: RespostaArrecadacao;
  receitasDetailUrl: string;
}

/** Arrecadação do ano: total arrecadado e a parte da receita prevista; sem selo e sem linha de fonte. */
export function DinheiroPublicoSection({
  resposta,
  receitasDetailUrl,
}: DinheiroPublicoSectionProps) {
  return (
    <TemaCard
      id="dinheiro-publico"
      eyebrow="Arrecadação"
      pergunta={resposta.pergunta}
      href={receitasDetailUrl}
    >
      <p className="stat-value">
        {resposta.totalTexto}
        <span className="caption ml-2 font-sans font-normal">
          {resposta.periodo}
        </span>
      </p>
      {resposta.temPrevisao && (
        <ThresholdMeter
          value={resposta.larguraBarra}
          label="Arrecadado em relação à receita prevista"
          valueText={`${resposta.percentualTexto} da receita prevista`}
        />
      )}
      <p className="caption">{resposta.contexto}</p>
    </TemaCard>
  );
}
