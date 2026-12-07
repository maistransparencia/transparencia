import { CardRodape, VereditoBadge } from "@transparencia/ui";
import Link from "next/link";
import type { ReactNode } from "react";
import type { FonteOficial } from "@/lib/constants/fontes-oficiais";
import type { SeloCard } from "@/lib/situacao-cidade";

const BORDA_POR_TOM = {
  ok: "",
  neutro: "",
  warn: "panel-warn",
  danger: "panel-danger",
} as const;

export interface TemaCardProps {
  id?: string;
  eyebrow: string;
  pergunta: string;
  selo?: SeloCard | null;
  children: ReactNode;
  /** `null` omite a linha "Fonte" (cards sem fonte, como Arrecadação e Despesa). */
  fontes?: FonteOficial[] | null;
  href: string;
  rotuloDetalhe?: string;
}

const textoFontes = (fontes: FonteOficial[]): ReactNode =>
  fontes.map((fonte, indice) => (
    <span key={fonte.url}>
      {indice > 0 && " e "}
      <a
        href={fonte.url}
        target="_blank"
        rel="noopener noreferrer"
        className="text-brand-text relative underline underline-offset-2 after:absolute after:inset-x-0 after:-inset-y-4 after:content-['']"
      >
        {fonte.nome}
      </a>
    </span>
  ));

/** Casca do card de tema: eyebrow, pergunta, selo, conteúdo e rodapé (fonte e "Ver detalhes"). */
export function TemaCard({
  id,
  eyebrow,
  pergunta,
  selo = null,
  children,
  fontes = null,
  href,
  rotuloDetalhe = "Ver detalhes",
}: TemaCardProps) {
  return (
    <article
      id={id}
      aria-label={eyebrow}
      className={`panel panel-top space-y-4 ${selo ? BORDA_POR_TOM[selo.tom] : ""}`}
    >
      <div className="space-y-1">
        <p className="eyebrow">{eyebrow}</p>
        <h3>{pergunta}</h3>
        {selo ? (
          <VereditoBadge tom={selo.tom}>{selo.texto}</VereditoBadge>
        ) : null}
      </div>
      {children}
      <CardRodape
        fonte={fontes && fontes.length > 0 ? textoFontes(fontes) : null}
        href={href}
        rotulo={rotuloDetalhe}
        linkComponent={Link}
      />
    </article>
  );
}
