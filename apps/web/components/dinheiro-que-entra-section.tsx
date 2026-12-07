import type { DecimoTerceiroGrupoCodigo } from "@transparencia/db";
import { BarraSegmentada, fmtCompact, fmtCurrency } from "@transparencia/ui";
import { ROTULO_GRUPO_DECIMO_TERCEIRO } from "./decimo-terceiro-grupos";
import { TemaCard } from "./tema-card";

export interface DinheiroQueEntraGrupo {
  grupo: DecimoTerceiroGrupoCodigo;
  pago: number;
}

export interface DinheiroQueEntraSectionProps {
  pago: number;
  semPagamento: boolean;
  /** Quem recebeu o valor pago; vazio omite a barra. */
  grupos: DinheiroQueEntraGrupo[];
  /** Seção do 13º em `/pessoal`, com o ano ativo. */
  decimoTerceiroDetailUrl: string;
}

const TOM_GRUPO: Record<DecimoTerceiroGrupoCodigo, "ok" | "brand"> = {
  ativos: "ok",
  inativos_pensionistas: "brand",
};

/** Card sazonal: o 13º dos servidores, pago acumulado no ano, sem data de pagamento. */
export function DinheiroQueEntraSection({
  pago,
  semPagamento,
  grupos,
  decimoTerceiroDetailUrl,
}: DinheiroQueEntraSectionProps) {
  const mostraBarra = !semPagamento && grupos.length > 0;
  return (
    <TemaCard
      id="dinheiro-que-entra"
      eyebrow="13º salário"
      pergunta="Quanto do 13º a Prefeitura já pagou este ano?"
      selo={
        semPagamento
          ? { tom: "neutro", texto: "Sem informação de pagamento" }
          : null
      }
      href={decimoTerceiroDetailUrl}
    >
      <p className="stat-value">
        {semPagamento ? "—" : fmtCompact(pago)}
        <span className="caption ml-2 font-sans font-normal">
          {semPagamento
            ? "sem pagamento registrado até agora"
            : "pagos no ano, inclusive parcelas antes de novembro"}
        </span>
      </p>
      {mostraBarra ? (
        <BarraSegmentada
          label="13º pago, por grupo de beneficiários"
          segmentos={grupos
            .filter((item) => item.pago > 0)
            .map((item) => ({
              rotulo: ROTULO_GRUPO_DECIMO_TERCEIRO[item.grupo],
              quantidade: item.pago,
              quantidadeTexto: fmtCompact(item.pago),
              tom: TOM_GRUPO[item.grupo],
            }))}
        />
      ) : null}
      {grupos.length > 0 && !semPagamento ? (
        <span className="sr-only">
          {grupos
            .map(
              (item) =>
                `${ROTULO_GRUPO_DECIMO_TERCEIRO[item.grupo]}: ${fmtCurrency(item.pago)}`,
            )
            .join("; ")}
        </span>
      ) : null}
      <p className="caption">
        O 13º de servidores e aposentados vira renda no comércio da cidade.
        Ainda não temos a data de cada pagamento.
      </p>
    </TemaCard>
  );
}
