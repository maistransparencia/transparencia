import {
  CardRodape,
  DenseTable,
  fmtCompact,
  fmtPercent,
} from "@transparencia/ui";
import type { ReactNode } from "react";
import type { PrevidenciaPatrimonioHistoricoDiagnostico } from "@/app/[portalSlug]/previdencia/view-model";
import { LEGISLACAO, urlLegislacao } from "@/lib/constants/legislacao";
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
    header: "Aporte pedido (estimativa)",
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

/** Itens recolhidos de "Para fiscalizar": as âncoras `#atuarial` e `#patronal` são o `id` do próprio item, que abre ao chegar por link. */
export function PrevidenciaCausasSection({
  ano,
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
        title="Como o aporte do cálculo atuarial evoluiu ano a ano?"
        summary="O que o cálculo pede e o que a Prefeitura repassou, por exercício"
      >
        <div className="space-y-4">
          <div className="space-y-1">
            <p>
              Em {ano}, o cálculo atuarial pede{" "}
              {fmtCompact(diagnostico.totalAporteExigido)} e a Prefeitura
              repassou {fmtCompact(diagnostico.totalAporteQuitado)}.
            </p>
            {diagnostico.hasDeficitAporte ? (
              <p>
                Ficaram {fmtCompact(diagnostico.romboAporteNaoRepassado)} sem
                repasse registrado (
                {fmtPercent(diagnostico.taxaAdimplenciaAporte, 0)} repassado).
              </p>
            ) : null}
            <p className="caption">
              O valor pedido é uma estimativa do próprio instituto, não um valor
              medido. Aporte sem repasse registrado é motivo para perguntar ao
              instituto, não prova de erro.
            </p>
          </div>
          {trend.length > 0 ? (
            <div className="space-y-2">
              {intervaloDaSerie ? <h3>{intervaloDaSerie}</h3> : null}
              <DenseTable
                data={trend}
                columns={COLUNAS_SERIE}
                enableExportCsv={false}
              />
            </div>
          ) : null}
          {rodape([leiAtuarial, leiRpps])}
        </div>
      </SectionWithHeader>

      <SectionWithHeader
        id="patronal"
        title="A parte da Prefeitura nas contribuições está sendo paga?"
        summary="Contribuição da Prefeitura conferida (liquidada) e paga no ano"
      >
        <div className="space-y-4">
          <div className="space-y-1">
            <p>
              Em {ano}, a contribuição da Prefeitura conferida foi de{" "}
              {fmtCompact(diagnostico.totalLiquidadoPatronal)} e a paga, de{" "}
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
              Em {ano}, são {diagnostico.servidoresEfetivos} servidores efetivos
              e {diagnostico.servidoresTemporariosComissionados} temporários ou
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
