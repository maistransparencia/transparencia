"use client";

import { SectionHeader } from "@transparencia/ui";
import { ShieldCheck } from "lucide-react";
import Link from "next/link";
import type {
  RadarCivicoCardItem,
  RadarCivicoFeedViewModel,
} from "@/app/[portalSlug]/view-model";
import { RadarLinha } from "@/components/radar-linha";

export interface RadarCivicoFeedProps {
  radar?: RadarCivicoFeedViewModel;
  cards?: RadarCivicoCardItem[];
  items?: RadarCivicoCardItem[];
  radarCivicoFeedData?: RadarCivicoCardItem[];
  portalName?: string;
  portalSlug?: string;
  ano?: number;
  className?: string;
}

export function RadarCivicoFeed({
  radar,
  cards: cardsProp,
  items,
  radarCivicoFeedData,
  portalName,
  portalSlug,
  ano,
  className,
}: RadarCivicoFeedProps) {
  const cards = cardsProp ?? items ?? radar?.cards ?? radarCivicoFeedData ?? [];
  const hasAlertas = cards.length > 0;
  const anoExercicio = ano ?? new Date().getFullYear();

  return (
    <section
      data-testid="radar-civico-feed-section"
      aria-label="Radar Cívico Municipal"
      className={`w-full ${className ?? ""}`}
    >
      <SectionHeader
        title={`Radar Cívico Municipal (${anoExercicio})`}
        description="Valores que fugiram do padrão da própria cidade ao longo dos anos."
        action={
          <Link
            href={`/${portalSlug}/radar`}
            className="text-brand inline-flex shrink-0 items-center gap-1 text-xs font-semibold hover:underline"
          >
            Ver todos os avisos →
          </Link>
        }
      />

      {/* Conteúdo do Feed: Empty State ou Grade de Cards */}
      {!hasAlertas ? (
        <div
          data-testid="radar-empty-state"
          className="border-line flex items-start gap-4 border-y py-6"
        >
          <div className="text-ok-text shrink-0">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h3 className="font-semibold">
              {radar?.emptyState?.title ?? `Nenhum aviso em ${anoExercicio}`}
            </h3>
            <p className="text-mute2 mt-1 text-sm leading-relaxed">
              {radar?.emptyState?.message ??
                `O Radar não encontrou valor fora do padrão da cidade em ${anoExercicio}. Isso não garante que as contas estão corretas: ele só compara com o histórico nos temas que monitora.`}
            </p>
          </div>
        </div>
      ) : (
        <>
          <div
            aria-hidden="true"
            className="text-mute2 hidden gap-4 px-3 pb-2 text-xs tracking-widest uppercase sm:flex"
          >
            <span className="w-16 shrink-0">Nível</span>
            <span>Aviso</span>
          </div>
          <ul className="divide-line border-line divide-y border-y">
            {cards.map((card, index) => (
              <RadarLinha
                key={
                  card.id || card.anomaliaId || `${card.tipoAnomalia}-${index}`
                }
                card={card}
              />
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
