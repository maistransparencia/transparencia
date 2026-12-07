import type { ReactNode } from "react";
import { cn } from "../utils/cn";
import type { LinkComponent } from "./sidebar";
import { type TomVereditoUi, VereditoBadge } from "./veredito-badge";

const LinkPadrao: LinkComponent = ({ href, className, children, ...rest }) => (
  <a href={href} className={className} {...rest}>
    {children}
  </a>
);

export interface ResumoLinhaProps {
  /** Âncora do card do tema (`#id`) ou página de detalhe. */
  href: string;
  tema: string;
  tom: TomVereditoUi;
  /** Texto do veredito (ex.: "Acima do limite prudencial"). */
  veredito: string;
  /** Mesmo valor que o card do tema mostra. */
  valor: ReactNode;
  linkComponent?: LinkComponent;
}

/** Linha do resumo da cidade: a linha inteira é um link de pelo menos 60 px. */
export function ResumoLinha({
  href,
  tema,
  tom,
  veredito,
  valor,
  linkComponent: Link = LinkPadrao,
}: ResumoLinhaProps) {
  return (
    <Link
      href={href}
      className={cn(
        "border-line hover:bg-line2 focus-visible:outline-focus-ring flex min-h-15 w-full items-center justify-between gap-3 border-b py-2 focus-visible:outline-2",
      )}
    >
      <span className="flex min-w-0 flex-col items-start gap-1">
        <span className="text-ink text-sm font-semibold">{tema}</span>
        <VereditoBadge tom={tom}>{veredito}</VereditoBadge>
      </span>
      <span className="stat-value-sm shrink-0">{valor}</span>
    </Link>
  );
}
