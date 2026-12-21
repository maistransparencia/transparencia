import type { RadarCivicoCardItem } from "@/app/[portalSlug]/view-model";
import { RadarAnomaliaCard } from "@/components/radar-anomalia-card";
import { RadarLinha } from "@/components/radar-linha";

export interface RadarAvisosListaProps {
  cards: RadarCivicoCardItem[];
  /** Onde a lista aparece, para o funil de cliques. */
  origem: string;
}

/** Um aviso por linha, igual ao feed da home; os números e a base legal ficam em "Ver detalhes". */
export function RadarAvisosLista({ cards, origem }: RadarAvisosListaProps) {
  return (
    <ul
      data-testid="radar-avisos-lista"
      className="divide-line border-line divide-y border-y"
    >
      {cards.map((card, index) => (
        <li key={card.id || card.anomaliaId || `${card.tipoAnomalia}-${index}`}>
          <ul>
            <RadarLinha card={card} origem={origem} />
          </ul>
          <details className="px-1 pb-4 sm:px-3">
            <summary className="text-brand-text min-h-11 cursor-pointer py-2 text-sm font-medium">
              Ver detalhes
            </summary>
            <RadarAnomaliaCard card={card} funnelSource={origem} />
          </details>
        </li>
      ))}
    </ul>
  );
}
