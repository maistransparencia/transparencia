import { fmtCurrency, SectionHeader } from "@transparencia/ui";
import type { EmendaFederalLinha } from "@/app/[portalSlug]/emendas/view-model";
import {
  textoAutorNaoRegistrado,
  textoFinalidadeNaoRegistrada,
} from "@/lib/rotulos-emendas-federais";
import { AusenciaTexto } from "./ausencia-texto";

export interface EmendasMaioresSectionProps {
  maiores: EmendaFederalLinha[];
  /** Quantas emendas a lista completa tem; "Ver todas" só aparece se há mais que as mostradas. */
  totalDeEmendas: number;
  /** "M delas com dinheiro recebido em {ano}"; nulo quando a lista inteira recebeu. */
  quantidadeRecebidaTexto?: string | null;
  rodape: React.ReactNode;
}

/** Explicação "Quais emendas pesaram mais?": as maiores entre as que chegaram, com o autor da emenda à vista. */
export function EmendasMaioresSection({
  maiores,
  totalDeEmendas,
  quantidadeRecebidaTexto = null,
  rodape,
}: EmendasMaioresSectionProps) {
  if (maiores.length === 0) return null;
  return (
    <section
      id="emendas-maiores"
      className="space-y-4"
      data-testid="emendas-maiores"
    >
      <SectionHeader title="Quais emendas pesaram mais?" />
      <ul className="divide-line2 border-line2 divide-y border-t">
        {maiores.map((emenda) => (
          <li
            key={emenda.codigoEmenda}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-1 py-3"
            data-testid="emenda-maior-linha"
          >
            <p
              className="text-ink col-span-2 line-clamp-2 sm:col-span-1"
              title={emenda.finalidadeExibicao ?? undefined}
            >
              {emenda.finalidadeExibicao ?? (
                <AusenciaTexto
                  {...textoFinalidadeNaoRegistrada(emenda.tipoEmenda)}
                />
              )}
            </p>
            <p className="caption">
              {emenda.tipoRotulo} · Autor da emenda:{" "}
              {emenda.autorExibicao ?? (
                <AusenciaTexto
                  {...textoAutorNaoRegistrado(emenda.tipoEmenda)}
                />
              )}
            </p>
            <p className="numeric text-ink text-right font-bold sm:col-start-2 sm:row-span-2 sm:row-start-1">
              {fmtCurrency(emenda.recebidoFavorecido ?? 0)}
            </p>
          </li>
        ))}
      </ul>
      {rodape}
      {totalDeEmendas > maiores.length && (
        <p>
          <a
            href="#emendas-lista"
            className="text-brand-text underline underline-offset-2"
          >
            Ver todas as {totalDeEmendas} emendas
          </a>
          {quantidadeRecebidaTexto ? ` (${quantidadeRecebidaTexto})` : ""}
        </p>
      )}
    </section>
  );
}
