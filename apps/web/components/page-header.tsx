import type { ReactNode } from "react";
import { PageEyebrow } from "./page-eyebrow";

export interface PageHeaderProps {
  /** Período dos dados (ex.: "Exercício 2026 (parcial, jan–nov)"). */
  eyebrow?: ReactNode;
  /** Nome curto do tema; a pergunta vem nas seções. */
  title: ReactNode;
  /** Uma frase com o que a página responde, em largura de leitura. */
  lede?: ReactNode;
  /** Avisos logo abaixo do título (ex.: ano em andamento). */
  children?: ReactNode;
}

/** Topo das páginas de tema: eyebrow do período, `h1` curto e uma frase-guia. */
export function PageHeader({
  eyebrow,
  title,
  lede,
  children,
}: PageHeaderProps) {
  return (
    <header className="space-y-2">
      {eyebrow ? <PageEyebrow>{eyebrow}</PageEyebrow> : null}
      <h1>{title}</h1>
      {lede ? (
        <p className="text-mute2 max-w-measure leading-relaxed">{lede}</p>
      ) : null}
      {children}
    </header>
  );
}

/** "Exercício 2026" ou, no ano em andamento, "Exercício 2026 (parcial, jan–nov)". */
export const formatExercisePeriod = (
  ano: number,
  isCurrentYear: boolean,
  partialPeriod?: string | null,
): string =>
  isCurrentYear && partialPeriod
    ? `Exercício ${ano} (parcial, ${partialPeriod})`
    : `Exercício ${ano}`;
