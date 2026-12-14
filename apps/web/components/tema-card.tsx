import {
  CardRodape,
  type CardRodapeProps,
  type LeiLinkProps,
  VereditoBadge,
} from "@transparencia/ui";
import Link from "next/link";
import type { ReactNode } from "react";
import type { FonteOficial } from "@/lib/constants/fontes-oficiais";
import type { SeloCard } from "@/lib/situacao-cidade";
import { FontesLinks } from "./fontes-links";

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
  /** Linha de fonte do portal (`sourceLineProps`); vale quando o card não cita fonte oficial externa. */
  fonteLinha?: Pick<
    CardRodapeProps,
    "source" | "dataUntil" | "verifiedOn"
  > | null;
  /** Lei do limite que o card cita; sai na linha de Fonte, depois da fonte oficial. */
  leis?: LeiLinkProps[];
  href: string;
  rotuloDetalhe?: string;
}

/** Casca do card de tema: eyebrow, pergunta, selo, conteúdo e rodapé (fonte e "Ver detalhes"). */
export function TemaCard({
  id,
  eyebrow,
  pergunta,
  selo = null,
  children,
  fontes = null,
  fonteLinha = null,
  leis = [],
  href,
  rotuloDetalhe = "Ver detalhes",
}: TemaCardProps) {
  // Fontes oficiais mandam: a linha do portal só vale quando o card não cita fonte externa,
  // para a data de uma não aparecer sob o nome da outra.
  const rodapeDaFonte =
    fontes && fontes.length > 0
      ? { source: <FontesLinks fontes={fontes} />, laws: leis }
      : {
          source: fonteLinha?.source ?? null,
          dataUntil: fonteLinha?.dataUntil ?? null,
          verifiedOn: fonteLinha?.verifiedOn ?? null,
        };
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
        {...rodapeDaFonte}
        href={href}
        actionLabel={rotuloDetalhe}
        linkComponent={Link}
      />
    </article>
  );
}
