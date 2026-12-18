import { ExternalLink } from "lucide-react";
import type { TextoAusencia } from "@/lib/rotulos-emendas-federais";

/** Texto da ausência de um dado; quando há link oficial, ele abre em outra aba (regra de leis e normas citadas). */
export function AusenciaTexto({ texto, ancora, href }: TextoAusencia) {
  const [antes, depois] = ancora ? texto.split(ancora) : [texto, ""];
  return (
    <span className="caption">
      {antes}
      {ancora && href && (
        <a href={href} target="_blank" rel="noopener noreferrer">
          {ancora}
          <ExternalLink className="ml-1 inline h-3 w-3" aria-hidden="true" />
        </a>
      )}
      {depois}
    </span>
  );
}
