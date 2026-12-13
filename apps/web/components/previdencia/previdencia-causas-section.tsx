import {
  CardRodape,
  DenseTable,
  fmtCompact,
  fmtCurrency,
  fmtPercent,
} from "@transparencia/ui";
import type { ReactNode } from "react";
import type { PrevidenciaPatrimonioHistoricoDiagnostico } from "@/app/[portalSlug]/previdencia/view-model";
import { LEGISLACAO, urlLegislacao } from "@/lib/constants/legislacao";
import { pickTense } from "@/lib/escopo-bloco";
import { percentualRepassadoTexto } from "@/lib/situacao-cidade";
import { SectionWithHeader } from "../section-with-header";

export interface AnnualActuarialTrend {
  ano: number;
  aporteExigido: number;
  aporteQuitado: number;
  taxaAdimplencia: number;
  amortizacaoDivida: number;
}

export interface PrevidenciaCausasSectionProps {
  ano: number;
  isCurrentYear: boolean;
  diagnostico: PrevidenciaPatrimonioHistoricoDiagnostico;
  trend: AnnualActuarialTrend[];
  /** Fonte do portal municipal, no formato único; as leis entram aqui. */
  fonte: ReactNode;
  dataUntil?: string | null;
  verifiedOn?: string | null;
}

const COLUNAS_SERIE = [
  { header: "Exercício", accessorKey: "ano" as const },
  {
    header: "Aporte reservado",
    accessorKey: "aporteExigido" as const,
    align: "right" as const,
    format: "currency" as const,
  },
  {
    header: "Aporte repassado",
    accessorKey: "aporteQuitado" as const,
    align: "right" as const,
    format: "currency" as const,
  },
  {
    header: "Parte repassada",
    accessorKey: "taxaAdimplencia" as const,
    align: "right" as const,
    format: "percent" as const,
  },
  {
    header: "Dívida amortizada",
    accessorKey: "amortizacaoDivida" as const,
    align: "right" as const,
    format: "currency" as const,
  },
];

const leiCf = {
  label: "Constituição, art. 40",
  url: urlLegislacao("constituicao", "art40"),
};
const leiAtuarial = {
  label: LEGISLACAO.lei9717.nome,
  url: LEGISLACAO.lei9717.url,
};
const leiRpps = {
  label: "LRF, art. 69",
  url: urlLegislacao("lrf", "art69"),
};

/** Valor zero não é informação: sem reservado ou sem repassado, o texto diz que não há registro. */
export function textoAporte(
  periodo: string,
  {
    totalAporteExigido: reservado,
    totalAporteQuitado: repassado,
  }: Pick<
    PrevidenciaPatrimonioHistoricoDiagnostico,
    "totalAporteExigido" | "totalAporteQuitado"
  >,
): string {
  if (reservado <= 0 && repassado <= 0) {
    return `${periodo}, não há registro de aporte atuarial reservado no orçamento nem repassado ao instituto.`;
  }
  if (reservado <= 0) {
    return `${periodo}, a Prefeitura repassou ${fmtCompact(repassado)} ao instituto, mas não há registro de aporte atuarial reservado no orçamento.`;
  }
  if (repassado <= 0) {
    return `${periodo}, a Prefeitura reservou ${fmtCompact(reservado)} no orçamento para o aporte atuarial, mas não há registro de repasse.`;
  }
  return `${periodo}, a Prefeitura reservou ${fmtCompact(reservado)} no orçamento para o aporte atuarial e repassou ${fmtCompact(repassado)}.`;
}

/** Itens recolhidos de "Para fiscalizar": as âncoras `#atuarial` e `#patronal` são o `id` do próprio item, que abre ao chegar por link. */
export function PrevidenciaCausasSection({
  ano,
  isCurrentYear,
  diagnostico,
  trend,
  fonte,
  dataUntil,
  verifiedOn,
}: PrevidenciaCausasSectionProps) {
  const anosDaSerie = trend.map((ponto) => ponto.ano);
  const intervaloDaSerie = (() => {
    if (anosDaSerie.length === 0) return null;
    const anoMin = Math.min(...anosDaSerie);
    const anoMax = Math.max(...anosDaSerie);
    return anoMin === anoMax ? `${anoMin}` : `${anoMin}–${anoMax}`;
  })();
  const periodo = pickTense(isCurrentYear, "Até agora", `Em ${ano}`);
  const rodape = (laws: { label: string; url: string }[]) => (
    <CardRodape
      source={fonte}
      laws={laws}
      dataUntil={dataUntil}
      verifiedOn={verifiedOn}
    />
  );

  return (
    <>
      <SectionWithHeader
        id="atuarial"
        title="Como o aporte atuarial evoluiu ano a ano?"
        summary="O que a Prefeitura reservou no orçamento e o que repassou, por exercício"
      >
        <div className="space-y-4">
          <div className="space-y-1">
            <p>{textoAporte(periodo, diagnostico)}</p>
            {diagnostico.hasDeficitAporte &&
            diagnostico.totalAporteQuitado > 0 ? (
              <p>
                Ficaram {fmtCompact(diagnostico.romboAporteNaoRepassado)} sem
                repasse registrado (
                {percentualRepassadoTexto(diagnostico.taxaAdimplenciaAporte)}{" "}
                repassado).
              </p>
            ) : null}
            <p className="caption">
              O valor reservado é o ponto de partida: não substitui o cálculo
              atuarial do instituto. Aporte sem repasse registrado é motivo para
              perguntar, não prova de erro.
            </p>
          </div>
          {trend.length > 0 ? (
            <div className="space-y-2">
              {intervaloDaSerie ? <h3>{intervaloDaSerie}</h3> : null}
              <DenseTable
                data={trend}
                columns={COLUNAS_SERIE}
                enableExportCsv={false}
                renderMobileRow={(item) => ({
                  resumo: (
                    <div className="space-y-0.5">
                      <strong>{item.ano}</strong>
                      <span className="caption numeric block">
                        Reservado {fmtCurrency(item.aporteExigido)} · Repassado{" "}
                        {fmtCurrency(item.aporteQuitado)}
                      </span>
                    </div>
                  ),
                  detalhes: (
                    <div className="space-y-1 pr-6">
                      <p className="caption">
                        Parte repassada: {fmtPercent(item.taxaAdimplencia, 0)}
                      </p>
                      <p className="caption">
                        Dívida amortizada: {fmtCurrency(item.amortizacaoDivida)}
                      </p>
                    </div>
                  ),
                })}
              />
            </div>
          ) : null}
          {rodape([leiAtuarial, leiRpps])}
        </div>
      </SectionWithHeader>

      <SectionWithHeader
        id="patronal"
        title={pickTense(
          isCurrentYear,
          "A parte da Prefeitura nas contribuições está sendo paga?",
          `A parte da Prefeitura nas contribuições foi paga em ${ano}?`,
        )}
        summary="Contribuição da Prefeitura conferida (liquidada) e paga no ano"
      >
        <div className="space-y-4">
          <div className="space-y-1">
            <p>
              {periodo}, a contribuição da Prefeitura conferida{" "}
              {pickTense(isCurrentYear, "é de", "foi de")}{" "}
              {fmtCompact(diagnostico.totalLiquidadoPatronal)} e a paga,{" "}
              {fmtCompact(diagnostico.totalPagoPatronal)}.
            </p>
            {diagnostico.hasRetencaoPatronal ? (
              <p>
                {fmtCompact(diagnostico.romboPatronalNaoRepassado)} foram
                conferidos e ainda não pagos, cerca de{" "}
                {fmtCompact(diagnostico.deficitMedioMensal)} por mês.
              </p>
            ) : (
              <p>Tudo o que foi conferido no ano já foi pago.</p>
            )}
            <p className="caption">
              Uma parte costuma ser paga no mês seguinte. Valor conferido e
              ainda não pago é motivo para perguntar, não prova de atraso.
            </p>
          </div>
          {rodape([leiCf])}
        </div>
      </SectionWithHeader>

      <SectionWithHeader
        id="base-servidores"
        title="Quantos servidores contribuem para o instituto?"
        summary="Servidores efetivos, temporários e comissionados"
      >
        <div className="space-y-4">
          <div className="space-y-1">
            <p>
              {periodo}, {pickTense(isCurrentYear, "são", "eram")}{" "}
              {diagnostico.servidoresEfetivos} servidores efetivos e{" "}
              {diagnostico.servidoresTemporariosComissionados} temporários ou
              comissionados
              {diagnostico.servidoresEfetivos > 0
                ? ` (${fmtPercent(diagnostico.razaoTemporariosEfetivosPct, 0)} do número de efetivos)`
                : ""}
              .
            </p>
            <p className="caption">
              Temporários e comissionados contribuem para o INSS, não para o
              instituto da cidade. Quanto menos efetivos, menos gente
              contribuindo para pagar as aposentadorias.
            </p>
          </div>
          {rodape([leiCf])}
        </div>
      </SectionWithHeader>
    </>
  );
}
