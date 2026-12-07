import type { SiconfiPosicaoFinanceiraDTO } from "@transparencia/db";
import { fmtCompact, fmtPercent, ThresholdMeter } from "@transparencia/ui";
import { SaldoCaixaResumoCard } from "./saldo-caixa-resumo-card";
import { TemaCard } from "./tema-card";

export interface OrcamentoPagoSectionProps {
  pagoTitle: string;
  totalPago: number;
  totalDotacao: number;
  percentualPago: number;
  anoEmAndamento: boolean;
  anoAnterior: number;
  percentualPagoAnoAnterior: number | null;
  posicaoFinanceira?: SiconfiPosicaoFinanceiraDTO | null;
  ano: number;
  orcamentoDetailUrl: string;
  hasEntityFilter: boolean;
}

/** Despesa do ano: quanto do orçamento autorizado já foi pago, mais o card do caixa. Sem selo e sem linha de fonte. */
export function OrcamentoPagoSection({
  pagoTitle,
  totalPago,
  totalDotacao,
  percentualPago,
  anoEmAndamento,
  anoAnterior,
  percentualPagoAnoAnterior,
  posicaoFinanceira,
  ano,
  orcamentoDetailUrl,
  hasEntityFilter,
}: OrcamentoPagoSectionProps) {
  const larguraBarra = Math.min(100, Math.max(0, percentualPago));

  return (
    <>
      <TemaCard
        id="orcamento-pago"
        eyebrow="Despesa"
        pergunta="Quanto do orçamento a Prefeitura já pagou?"
        href={orcamentoDetailUrl}
      >
        {totalDotacao > 0 ? (
          <>
            <p className="stat-value">
              {fmtCompact(totalPago)}
              <span className="caption ml-2 font-sans font-normal">
                {pagoTitle.toLowerCase()}
              </span>
            </p>
            <ThresholdMeter
              value={larguraBarra}
              label="Pago em relação ao orçamento autorizado"
              valueText={`${fmtPercent(percentualPago, 0)} do orçamento autorizado`}
            />
            <p className="caption">
              {fmtPercent(percentualPago, 0)} dos {fmtCompact(totalDotacao)} que
              a Prefeitura foi autorizada a gastar em {ano}.
              {anoEmAndamento
                ? " Ano em andamento: os pagamentos se acumulam até dezembro."
                : ""}
            </p>
            {percentualPagoAnoAnterior !== null ? (
              <p className="caption">
                Para comparar: em {anoAnterior}, o ano inteiro terminou com{" "}
                {percentualPagoAnoAnterior}% do orçamento pago.
              </p>
            ) : null}
          </>
        ) : (
          <p className="caption">
            Ainda não há orçamento autorizado registrado para {ano}.
          </p>
        )}
      </TemaCard>

      <SaldoCaixaResumoCard
        posicaoFinanceira={posicaoFinanceira}
        ano={ano}
        detailUrl={`${orcamentoDetailUrl}#disponibilidade-caixa`}
        rotuloDetalhe="Ver por entidade"
        hasEntityFilter={hasEntityFilter}
      />
    </>
  );
}
