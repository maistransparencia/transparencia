import type { CardRodapeProps } from "@transparencia/ui";
import type { ContratosTceViewModel } from "@/app/[portalSlug]/licitacoes/view-model-tce";
import { SectionWithHeader } from "../section-with-header";
import { ComprasPncpLista } from "./compras-pncp-lista";

export interface ComprasMaioresSectionProps {
  maiores: ContratosTceViewModel["maiores"];
  maioresSemValor: boolean;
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
  totalNaTabela,
  compraEmDestaque,
  compraNaoEncontrada,
  sourceLine,
}: ComprasMaioresSectionProps) {
  const descricao = (() => {
    if (maioresSemValor) return "O valor não foi divulgado nestas compras.";
    return "As de maior valor estimado, isto é, o valor previsto antes da disputa. Não é o que foi pago, e os valores de compras diferentes não se somam.";
  })();
  return (
    <SectionWithHeader
      id="maiores-compras"
      title="Quais foram as maiores compras do ano?"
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
