"use client";

import Link from "next/link";
import posthog from "posthog-js";
import type { RadarCivicoCardItem } from "@/app/[portalSlug]/view-model";

const SEVERIDADE_POR_GRAU: Record<string, { label: string; classe: string }> = {
  critico: { label: "Atenção especial", classe: "text-danger-text" },
  alto: { label: "Atenção", classe: "text-warn-text" },
};

const SEVERIDADE_PADRAO = { label: "Acompanhamento", classe: "text-mute2" };

function registrarClique(card: RadarCivicoCardItem, origem: string) {
  try {
    posthog.capture("civic_radar_card_clicked", {
      anomaliaId: card.anomaliaId,
      tipoAnomalia: card.tipoAnomalia,
      grauSeveridade: card.grauSeveridade,
      dimensaoReferencia: card.dimensaoReferencia,
      ctaUrl: card.ctaUrl,
    });
    posthog.capture("funnel_home_to_internal_page", {
      from: origem,
      to: card.ctaUrl,
      anomaliaId: card.anomaliaId,
      tipoAnomalia: card.tipoAnomalia,
    });
  } catch {
    // Ignora falhas de telemetria
  }
}

export function RadarLinha({
  card,
  origem = "home_radar_civico",
}: {
  card: RadarCivicoCardItem;
  /** Onde a linha aparece, para o funil de cliques. */
  origem?: string;
}) {
  const severidade =
    SEVERIDADE_POR_GRAU[card.grauSeveridade] ?? SEVERIDADE_PADRAO;
  return (
    <li>
      <Link
        href={card.ctaUrl}
        onClick={() => registrarClique(card, origem)}
        data-testid="radar-linha"
        data-card-id={card.anomaliaId}
        className="hover:bg-line2/40 focus-visible:ring-brand flex min-h-11 flex-col gap-2 px-1 py-4 transition-colors focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset sm:flex-row sm:items-start sm:gap-4 sm:px-3"
      >
        <span
          data-testid="radar-severidade-badge"
          className={`inline-flex h-5 w-fit shrink-0 items-center gap-1.5 text-xs font-medium tracking-wider uppercase sm:w-24 ${severidade.classe}`}
        >
          <span aria-hidden="true" className="text-xs">
            ■
          </span>
          {severidade.label}
        </span>
        <span className="min-w-0 flex-1">
          <span className="text-ink block font-sans text-sm leading-5 font-bold tracking-tight">
            {card.titulo}
          </span>
          <span className="text-mute2 mt-1 block text-xs leading-snug">
            {card.textoFactual || card.resumoFactual}
          </span>
        </span>
        <span className="text-brand inline-flex h-5 shrink-0 items-center text-xs font-medium">
          Entender →
        </span>
      </Link>
    </li>
  );
}
