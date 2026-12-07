import type { ReactNode } from "react";
import type { LinkComponent } from "./sidebar";

const LinkPadrao: LinkComponent = ({ href, className, children, ...rest }) => (
  <a href={href} className={className} {...rest}>
    {children}
  </a>
);

export interface CardRodapeProps {
  /** Nome da fonte; `null` omite a linha "Fonte" (cards sem fonte, como Arrecadação). */
  fonte?: ReactNode | null;
  href: string;
  /** "Ver detalhes" por padrão; Obras e Caixa usam outros rótulos. */
  rotulo?: string;
  linkComponent?: LinkComponent;
}

/** Rodapé do card de tema: fonte à esquerda, link de detalhe à direita, 44 px de altura. */
export function CardRodape({
  fonte = null,
  href,
  rotulo = "Ver detalhes",
  linkComponent: Link = LinkPadrao,
}: CardRodapeProps) {
  return (
    <footer className="border-line flex min-h-11 items-center justify-between gap-3 border-t">
      {fonte ? <p className="caption">Fonte: {fonte}</p> : <span />}
      <Link
        href={href}
        className="text-brand-text focus-visible:outline-focus-ring inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4 focus-visible:outline-2"
      >
        {rotulo}
      </Link>
    </footer>
  );
}
