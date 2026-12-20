import type { TextoAusencia } from "@/lib/rotulos-emendas-federais";
import { LeiLink } from "../lei-e-fonte";

/** Texto da ausência de um dado; quando há link oficial, ele abre em outra aba (regra de leis e normas citadas). */
export function AusenciaTexto({ texto, ancora, href }: TextoAusencia) {
  const [antes, depois] = ancora ? texto.split(ancora) : [texto, ""];
  return (
    <span className="caption">
      {antes}
      {ancora && href && <LeiLink label={ancora} url={href} />}
      {depois}
    </span>
  );
}
