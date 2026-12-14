import type { ReactNode } from "react";
import { cn } from "../utils/cn";
import { LeiLink, type LeiLinkProps } from "./lei-link";
import type { LinkComponent } from "./sidebar";

const LinkPadrao: LinkComponent = ({ href, className, children, ...rest }) => (
  <a href={href} className={className} {...rest}>
    {children}
  </a>
);

export interface CardRodapeProps {
  /** Nome da fonte; sem fonte, a linha mostra só as leis e a data. */
  source?: ReactNode | null;
  /** Leis citadas, na mesma linha depois da fonte; repetidas pela URL aparecem uma vez. */
  laws?: LeiLinkProps[];
  /** Até quando vão os números, em linguagem comum (ex.: "abril de 2026"). */
  dataUntil?: string | null;
  /** Dia em que o portal buscou a fonte; só aparece sem `dataUntil`. */
  verifiedOn?: string | null;
  /** Destino da ação; sem ele, a linha fica sem ação e sem filete. */
  href?: string;
  /** "Ver detalhes" por padrão; Obras e Caixa usam outros rótulos. */
  actionLabel?: string;
  /** Ação à direita no lugar do link de `href` (ex.: baixar CSV); mantém o filete e a altura de 44 px. */
  action?: ReactNode;
  /** No celular, empilha a fonte em cima e a ação embaixo (largura inteira); no desktop, a ação segue à direita. */
  stackOnMobile?: boolean;
  /** Rodapé de bloco estreito (hero em 7/5): respiro de 12 px acima e abaixo do filete, ação centrada na altura da linha e, no desktop, ação que pode quebrar em duas linhas à direita para a Fonte quebrar dentro da própria faixa. No celular vale `stackOnMobile`, com a ação em largura inteira de 44 px. */
  narrow?: boolean;
  linkComponent?: LinkComponent;
}

const dateText = (
  dataUntil: string | null | undefined,
  verifiedOn: string | null | undefined,
): string | null => {
  if (dataUntil) return `dados até ${dataUntil}`;
  if (verifiedOn) return `verificado em ${verifiedOn}`;
  return null;
};

/** Linha de fonte do portal: "Fonte: X · lei · data" à esquerda e a ação à direita, no fim de card, bloco ou modal. */
export function CardRodape({
  source = null,
  laws = [],
  dataUntil = null,
  verifiedOn = null,
  href,
  actionLabel = "Ver detalhes",
  action,
  stackOnMobile = false,
  narrow = false,
  linkComponent: Link = LinkPadrao,
}: CardRodapeProps) {
  const uniqueLaws = laws.filter(
    (law, index) => laws.findIndex((other) => other.url === law.url) === index,
  );
  const date = dateText(dataUntil, verifiedOn);
  const lawLinks = uniqueLaws.map((law) => <LeiLink key={law.url} {...law} />);
  // Sem fonte, as leis soltas não diriam ao cidadão o que são.
  const labeledLaws =
    !source && lawLinks.length > 0
      ? [
          <span key="base-legal">Base legal: {lawLinks[0]}</span>,
          ...lawLinks.slice(1),
        ]
      : lawLinks;
  const parts: ReactNode[] = [
    ...(source ? [<span key="fonte">Fonte: {source}</span>] : []),
    ...labeledLaws,
    ...(date
      ? [
          <span key="data" className="whitespace-nowrap">
            {date}
          </span>,
        ]
      : []),
  ];
  if (parts.length === 0 && !href && !action) return null;

  const line =
    parts.length > 0 ? (
      <p className="caption">
        {parts.map((part, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: partes fixas de uma linha
          <span key={index}>
            {index > 0 && " · "}
            {part}
          </span>
        ))}
      </p>
    ) : null;

  const acao = action ?? (
    <Link
      href={href ?? ""}
      className={cn(
        "text-brand-text focus-visible:outline-focus-ring inline-flex min-h-11 shrink-0 items-center text-sm font-semibold underline underline-offset-4 focus-visible:outline-2",
        narrow && "sm:text-right",
      )}
    >
      {actionLabel}
    </Link>
  );

  if (!href && !action) {
    return <footer data-testid="card-rodape">{line}</footer>;
  }

  return (
    <footer
      data-testid="card-rodape"
      className={cn(
        "border-line flex min-h-11 gap-3 border-t",
        stackOnMobile
          ? "flex-col items-start py-1 sm:flex-row sm:items-center sm:justify-between sm:py-0"
          : "items-center justify-between",
        narrow && "py-3 sm:py-3",
      )}
    >
      {line ?? <span />}
      {narrow ? (
        <span
          className={cn(
            "max-sm:flex max-sm:min-h-11 max-sm:w-full max-sm:items-center",
            parts.length > 0
              ? "sm:max-w-[55%] sm:text-balance"
              : "sm:whitespace-nowrap",
          )}
        >
          {acao}
        </span>
      ) : (
        acao
      )}
    </footer>
  );
}
