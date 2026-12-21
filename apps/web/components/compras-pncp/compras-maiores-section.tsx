import type { CardRodapeProps } from "@transparencia/ui";
import type { ContratosTceViewModel } from "@/app/[portalSlug]/licitacoes/view-model-tce";
import { SectionWithHeader } from "../section-with-header";
import { ComprasPncpLista } from "./compras-pncp-lista";

export interface ComprasMaioresSectionProps {
  maiores: ContratosTceViewModel["maiores"];
  maioresSemValor: boolean;
  /** Cobertura só do ComprasGov: a lista é um subconjunto das compras da cidade e o texto diz isso. */
  somenteComprasgov: boolean;
  /** Compras na tabela completa (até o corte). */
  totalNaTabela: number;
  compraEmDestaque: ContratosTceViewModel["compraEmDestaque"];
  compraNaoEncontrada: boolean;
  sourceLine?: Pick<CardRodapeProps, "source" | "dataUntil" | "verifiedOn">;
}

/** As maiores compras do ano em linhas; a tabela completa fica em "Para fiscalizar". */
export function ComprasMaioresSection({
  maiores,
  maioresSemValor,
  somenteComprasgov,
  totalNaTabela,
  compraEmDestaque,
  compraNaoEncontrada,
  sourceLine,
}: ComprasMaioresSectionProps) {
  const descricao = (() => {
    if (maioresSemValor) return "O valor não foi divulgado nestas compras.";
    const entre = somenteComprasgov
      ? " entre as compras publicadas no ComprasGov"
      : "";
    return `As de maior valor estimado${entre}. É o valor previsto antes da disputa, não o que foi pago, e valores de compras diferentes não se somam. Compras anuladas ou revogadas ficam de fora.`;
  })();
  return (
    <SectionWithHeader
      id="maiores-compras"
      title={
        maioresSemValor
          ? "Quais são as compras mais recentes do ano?"
          : "Quais foram as maiores compras do ano?"
      }
      description={descricao}
    >
      <ComprasPncpLista
        compras={maiores}
        compraEmDestaque={compraEmDestaque}
        compraNaoEncontrada={compraNaoEncontrada}
        view="lista"
        fullTableHref="#todas-compras"
        totalNaTabela={totalNaTabela}
        sourceLine={sourceLine}
      />
    </SectionWithHeader>
  );
}
