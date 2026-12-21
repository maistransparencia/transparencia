"use client";

import {
  Badge,
  type Column,
  cn,
  corDoGrafico,
  DenseTable,
  fmtCompact,
  fmtCurrency,
  fmtPercent,
  SectionHeader,
} from "@transparencia/ui";
import { ExternalLink, Info } from "lucide-react";
import { type ReactNode, useId } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  PrevidenciaPatrimonioHistoricoExibicao,
  PrevidenciaPatrimonioHistoricoPonto,
} from "@/app/[portalSlug]/previdencia/view-model";
import { FONTES_OFICIAIS } from "@/lib/constants/fontes-oficiais";

export interface PrevidenciaPatrimonioHistoricoSectionProps {
  resumo: PrevidenciaPatrimonioHistoricoExibicao;
  selectedYear: number;
  className?: string;
  previdenciaSigla?: string;
  /** Linha de fonte no fim do bloco. */
  rodape?: ReactNode;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{
    value?: unknown;
    payload?: PrevidenciaPatrimonioHistoricoPonto;
  }>;
}

function formatVariacaoTooltip(ponto: PrevidenciaPatrimonioHistoricoPonto) {
  if (ponto.quebraSerieFlag) {
    return (
      <span className="text-mute font-semibold">N/D (Quebra de Série)</span>
    );
  }
  if (ponto.variacaoPatrimonioPct !== null) {
    const isPositive = ponto.variacaoPatrimonioPct >= 0;
    return (
      <span
        className={
          isPositive
            ? "text-ok-text font-semibold"
            : "text-danger-text font-semibold"
        }
      >
        {isPositive
          ? `+${fmtPercent(ponto.variacaoPatrimonioPct)}`
          : fmtPercent(ponto.variacaoPatrimonioPct)}
      </span>
    );
  }
  return <span className="text-mute2">--</span>;
}

function renderCustomTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }
  const ponto = payload[0]?.payload;
  if (!ponto) {
    return null;
  }

  const patrimonioStr =
    ponto.patrimonioFinanceiroTotal !== null
      ? fmtCurrency(ponto.patrimonioFinanceiroTotal)
      : "Não informado";

  return (
    <div className="border-line bg-page/95 pointer-events-none w-[220px] space-y-1 border p-2.5 text-xs backdrop-blur-xs sm:w-[250px]">
      <div className="border-line text-ink flex items-center justify-between border-b pb-1 font-semibold">
        <span>Exercício {ponto.ano}</span>
        {ponto.inconsistenciaDeclaracaoFlag && (
          <Badge
            variant="warning"
            className="shrink-0 px-1.5 py-0 text-xs whitespace-nowrap"
          >
            Inconsistência MSC
          </Badge>
        )}
      </div>
      <div className="flex items-baseline justify-between pt-0.5">
        <span className="text-mute2 text-xs">Patrimônio:</span>
        <span className="text-ink text-xs font-bold tabular-nums">
          {patrimonioStr}
        </span>
      </div>
      <div className="flex items-baseline justify-between">
        <span className="text-mute2 text-xs">Variação:</span>
        <span className="font-medium tabular-nums">
          {formatVariacaoTooltip(ponto)}
        </span>
      </div>
      {ponto.inconsistenciaDeclaracaoFlag && (
        <p className="bg-warn-fill/15 text-warn-text mt-1 rounded p-1.5 text-xs leading-tight">
          Aplicações financeiras omitidas pelo ente na remessa da MSC ao
          SICONFI.
        </p>
      )}
      {ponto.quebraSerieFlag && (
        <p className="bg-line2 text-mute mt-1 rounded p-1.5 text-xs leading-tight">
          {ponto.anoInconsistenciaAnterior
            ? `Série normalizada após omissão contábil de ${ponto.anoInconsistenciaAnterior}.`
            : "Série normalizada após omissão contábil anterior."}
        </p>
      )}
    </div>
  );
}

function renderVariacaoTabela(p: PrevidenciaPatrimonioHistoricoPonto) {
  if (p.quebraSerieFlag) {
    return <span className="text-mute font-semibold">N/D</span>;
  }
  if (p.variacaoPatrimonioPct === null) {
    return <span className="text-mute2">--</span>;
  }
  if (p.variacaoPatrimonioPct >= 0) {
    return (
      <span className="text-ok-text font-medium whitespace-nowrap">
        +{fmtPercent(p.variacaoPatrimonioPct)}
      </span>
    );
  }
  return (
    <span className="text-danger-text font-medium whitespace-nowrap">
      {fmtPercent(p.variacaoPatrimonioPct)}
    </span>
  );
}

function renderNotaMetodologica(p: PrevidenciaPatrimonioHistoricoPonto) {
  if (p.inconsistenciaDeclaracaoFlag) {
    return (
      <div className="flex flex-col items-start gap-1 py-0.5">
        <Badge
          variant="warning"
          className="shrink-0 px-2 py-0.5 text-xs whitespace-nowrap"
        >
          Inconsistência de Declaração na MSC
        </Badge>
        <span className="text-mute text-xs leading-snug">
          Aplicações financeiras omitidas na remessa ao SICONFI
        </span>
      </div>
    );
  }
  if (p.quebraSerieFlag) {
    const textoQuebra = p.anoInconsistenciaAnterior
      ? `Série normalizada após omissão contábil de ${p.anoInconsistenciaAnterior}`
      : "Série normalizada após omissão contábil anterior";
    return (
      <div className="flex flex-col items-start gap-1 py-0.5">
        <Badge
          variant="warning"
          className="shrink-0 px-2 py-0.5 text-xs whitespace-nowrap"
        >
          Quebra de Série Metodológica
        </Badge>
        <span className="text-mute text-xs leading-snug">{textoQuebra}</span>
      </div>
    );
  }
  return (
    <span className="text-mute2 text-xs">Declaração homologada regular</span>
  );
}

export function PrevidenciaPatrimonioHistoricoSection({
  resumo,
  selectedYear,
  className = "",
  previdenciaSigla = "RPPS",
  rodape,
}: PrevidenciaPatrimonioHistoricoSectionProps) {
  const gradientId = useId();
  const serie = resumo.serie;
  const anoMin = serie.length > 0 ? serie[0].ano : undefined;
  const anoMax = serie.length > 0 ? serie[serie.length - 1].ano : undefined;
  const intervaloDaSerie = (() => {
    if (!anoMin || !anoMax) return "Série histórica";
    return anoMin === anoMax ? `${anoMin}` : `${anoMin}–${anoMax}`;
  })();

  const colunasSerie: Column<PrevidenciaPatrimonioHistoricoPonto>[] = [
    {
      header: "Exercício",
      accessorKey: "ano",
      renderCell: (ponto) => (
        <span className="flex items-center gap-1.5 font-semibold">
          {ponto.ano}
          {ponto.ano === resumo.anoPico && (
            <Badge variant="accent" className="px-1.5 py-0">
              Maior valor
            </Badge>
          )}
        </span>
      ),
    },
    {
      header: "Patrimônio declarado",
      accessorKey: "patrimonioFinanceiroTotal",
      align: "right",
      isSerifNumeric: true,
      renderCell: (ponto) =>
        ponto.patrimonioFinanceiroTotal !== null
          ? fmtCurrency(ponto.patrimonioFinanceiroTotal)
          : "--",
    },
    {
      header: "Variação interanual",
      align: "right",
      renderCell: renderVariacaoTabela,
    },
    {
      header: "Nota metodológica STN",
      renderCell: renderNotaMetodologica,
      className: "whitespace-normal",
    },
  ];

  const chartData = serie.map((p) => ({
    ...p,
    patrimonio: p.patrimonioFinanceiroTotal ?? 0,
  }));

  const anosComInconsistencia = serie
    .filter((p) => p.inconsistenciaDeclaracaoFlag)
    .map((p) => p.ano);
  const anosComQuebra = serie
    .filter((p) => p.quebraSerieFlag)
    .map((p) => p.ano);
  const temInconsistenciaNaSerie =
    anosComInconsistencia.length > 0 || anosComQuebra.length > 0;

  const anosInconsistenciaTexto = (() => {
    if (anosComInconsistencia.length === 1) {
      return `No exercício de ${anosComInconsistencia[0]}`;
    }
    if (anosComInconsistencia.length > 1) {
      return `Nos exercícios de ${anosComInconsistencia.join(", ")}`;
    }
    return "Em exercícios anteriores";
  })();

  const anosQuebraTexto = (() => {
    if (anosComQuebra.length === 1) {
      return `em ${anosComQuebra[0]}`;
    }
    if (anosComQuebra.length > 1) {
      return `nos exercícios de ${anosComQuebra.join(", ")}`;
    }
    return "no exercício subsequente";
  })();

  return (
    <section
      id="patrimonio"
      aria-label={`Trajetória do Patrimônio Financeiro da Previdência (${previdenciaSigla})`}
      className={cn("space-y-6", className)}
    >
      <SectionHeader
        title="O dinheiro guardado está crescendo ou diminuindo?"
        description={`${intervaloDaSerie}: quanto o instituto tinha guardado em cada ano, segundo as contas que a Prefeitura enviou ao Tesouro Nacional. Uma queda não prova erro: instituto antigo costuma usar a reserva para pagar aposentadorias.`}
      />

      <dl className="panel panel-brand grid grid-cols-1 gap-6 sm:grid-cols-3">
        <div className="space-y-1">
          <dt className="eyebrow">Maior valor guardado</dt>
          <dd className="stat-value">{fmtCompact(resumo.patrimonioPico)}</dd>
          <dd className="caption">
            {resumo.anoPico > 0
              ? `Em ${resumo.anoPico}`
              : "Sem ano de referência"}
          </dd>
        </div>
        <div className="space-y-1">
          <dt className="eyebrow">Último valor</dt>
          <dd className="stat-value">{fmtCompact(resumo.patrimonioAtual)}</dd>
          <dd className="caption">
            Frente ao maior valor
            {resumo.variacaoPicoPct !== null && (
              <>
                {": "}
                <span
                  className={
                    resumo.variacaoPicoPct >= 0
                      ? "text-ok-text font-semibold"
                      : "text-danger-text font-semibold"
                  }
                >
                  {fmtPercent(resumo.variacaoPicoPct)}
                </span>
              </>
            )}
          </dd>
        </div>
        <div className="space-y-1">
          <dt className="eyebrow">Variação média por ano</dt>
          <dd className="stat-value">
            {`${fmtCompact(resumo.queimaMediaAnual)}/ano`}
          </dd>
          <dd className="caption">
            {resumo.anoPico > 0
              ? `Estimativa: queda desde ${resumo.anoPico}, dividida pelos anos`
              : "Estimativa da queda por ano"}
          </dd>
        </div>
      </dl>

      {/* Gráfico de Área Interativo (Recharts) */}
      <div className="border-line space-y-4 border-t pt-4 sm:space-y-5">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-mute text-xs">
              Dinheiro em bancos e aplicações (R$ milhões)
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-mute flex items-center gap-1 font-medium">
              <span
                className="bg-brand-fill inline-block h-2.5 w-2.5"
                aria-hidden="true"
              />
              Total guardado
            </span>
          </div>
        </div>

        {chartData.length > 0 && (
          <div className="h-[210px] w-full pt-1 sm:h-[280px] sm:pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor={corDoGrafico("brand")}
                      stopOpacity={0.35}
                    />
                    <stop
                      offset="95%"
                      stopColor={corDoGrafico("brand")}
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke={corDoGrafico("line")}
                />
                <XAxis
                  dataKey="ano"
                  tick={{ fill: corDoGrafico("mute"), fontSize: 12 }}
                  axisLine={{ stroke: corDoGrafico("line") }}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(val: number) => {
                    if (val === 0) return "0";
                    return `${(val / 1_000_000).toFixed(0)}M`;
                  }}
                  tick={{ fill: corDoGrafico("mute"), fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  width={48}
                />
                <Tooltip
                  content={renderCustomTooltip}
                  position={{ y: 0 }}
                  allowEscapeViewBox={{ x: false, y: false }}
                />
                <Area
                  type="monotone"
                  dataKey="patrimonio"
                  stroke={corDoGrafico("brand")}
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill={`url(#${gradientId})`}
                  activeDot={{
                    r: 6,
                    stroke: corDoGrafico("page"),
                    strokeWidth: 2,
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}

        <DenseTable
          data={serie}
          columns={colunasSerie}
          rowKey="ano"
          hideSearch
          enableExportCsv={false}
          rowClassName={(ponto) =>
            ponto.ano === selectedYear ? "bg-brand-fill/15" : undefined
          }
          renderMobileRow={(ponto) => ({
            resumo: (
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink flex items-center gap-1.5 font-semibold">
                  {ponto.ano}
                  {ponto.ano === resumo.anoPico && (
                    <Badge variant="accent" className="px-1.5 py-0">
                      Maior valor
                    </Badge>
                  )}
                </span>
                <span className="numeric text-xs">
                  {ponto.patrimonioFinanceiroTotal !== null
                    ? fmtCurrency(ponto.patrimonioFinanceiroTotal)
                    : "--"}
                </span>
              </div>
            ),
            detalhes: (
              <div className="space-y-1 pr-6">
                <p className="caption">
                  Variação interanual: {renderVariacaoTabela(ponto)}
                </p>
                {renderNotaMetodologica(ponto)}
              </div>
            ),
          })}
        />

        {/* Mini-Banner Informativo de Transparência Metodológica */}
        {temInconsistenciaNaSerie && (
          <div className="border-brand-fill bg-brand-fill/15 text-ink flex items-start gap-3 border-l-[3px] px-4 py-3 text-xs">
            <Info
              className="text-brand-text mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="text-ink font-semibold">
                Transparência Metodológica e Integridade da Matriz de Saldos
                Contábeis (SICONFI / STN)
              </p>
              <p className="text-mute leading-relaxed">
                O patrimônio financeiro da previdência consolida a
                disponibilidade em caixa estrita somada às aplicações
                financeiras declaradas pelo ente no SICONFI.{" "}
                {anosInconsistenciaTexto}, a remessa da MSC omitiu a carteira de
                investimentos do fundo, gerando aparente retração abrupta e
                consequente quebra de série metodológica {anosQuebraTexto}. O
                portal mantém os dados factuais públicos, assinalando a omissão
                e suprimindo variações percentuais distorcidas para não
                comprometer a análise da série histórica.
              </p>
              <div className="pt-1">
                <a
                  href={FONTES_OFICIAIS.siconfi.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-brand-text inline-flex items-center gap-1 font-medium underline"
                >
                  <span>
                    Acessar portal SICONFI / Secretaria do Tesouro Nacional
                  </span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  <span className="sr-only">(abre em nova aba)</span>
                </a>
              </div>
            </div>
          </div>
        )}
      </div>

      {rodape}
    </section>
  );
}

// Aliases para compatibilidade retroativa
export type CapremPatrimonioHistoricoSectionProps =
  PrevidenciaPatrimonioHistoricoSectionProps;
export const CapremPatrimonioHistoricoSection =
  PrevidenciaPatrimonioHistoricoSection;
