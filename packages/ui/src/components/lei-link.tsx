import { ExternalLink } from "lucide-react";

export interface LeiLinkProps {
  label: string;
  url: string;
  /** Leitura completa para leitor de tela (ex.: "Texto oficial da Lei ... no Planalto"). */
  ariaLabel?: string;
}

/** Link de lei ou de fonte oficial com ícone e nova aba (Regra 20). */
export function LeiLink({ label, url, ariaLabel }: LeiLinkProps) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={ariaLabel}
      className="text-brand-text inline-flex items-center gap-0.5 underline underline-offset-2"
    >
      {label}
      <ExternalLink className="h-3 w-3" aria-hidden="true" />
      {ariaLabel ? null : <span className="sr-only">(abre em nova aba)</span>}
    </a>
  );
}
