import type { SiconfiPosicaoFinanceiraDTO } from "@transparencia/db";
import { ThresholdMeter } from "@transparencia/ui";
import type { RespostaExecucaoOrcamento } from "@/lib/situacao-cidade";
import { SaldoCaixaResumoCard } from "./saldo-caixa-resumo-card";
import { TemaCard } from "./tema-card";

export interface OrcamentoPagoSectionProps {
  resposta: RespostaExecucaoOrcamento;
  posicaoFinanceira?: SiconfiPosicaoFinanceiraDTO | null;
  ano: number;
  orcamentoDetailUrl: string;
  hasEntityFilter: boolean;
}

/** Despesa do ano: quanto do orçamento autorizado já foi pago, mais o card do caixa. Sem selo e sem linha de fonte. */
export function OrcamentoPagoSection({
  resposta,
  posicaoFinanceira,
  ano,
  orcamentoDetailUrl,
  hasEntityFilter,
}: OrcamentoPagoSectionProps) {
  return (
    <>
      <TemaCard
        id="orcamento-pago"
        eyebrow="Despesa"
        pergunta={resposta.pergunta}
        href={orcamentoDetailUrl}
      >
        {resposta.temOrcamento ? (
          <>
            <p className="stat-value">
              {resposta.totalPagoTexto}
              <span className="caption ml-2 font-sans font-normal">
                {resposta.rotuloPago}
              </span>
            </p>
            <ThresholdMeter
              value={resposta.larguraBarra}
              label="Pago em relação ao orçamento autorizado"
              valueText={`${resposta.percentualTexto} do orçamento autorizado`}
            />
            <div className="space-y-1">
              <p className="caption">{resposta.contexto}</p>
              {resposta.comparacaoAnoAnterior ? (
                <p className="caption">{resposta.comparacaoAnoAnterior}</p>
              ) : null}
            </div>
          </>
        ) : (
          <p className="caption">{resposta.contexto}</p>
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
