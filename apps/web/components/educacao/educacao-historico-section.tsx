"use client";

import type { EtapaEnsino } from "@transparencia/db";
import {
  AlertBox,
  CardRodape,
  corDoGrafico,
  Indicator,
  IndicatorPanel,
  SegmentedButton,
} from "@transparencia/ui";
import { useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  AprendizadoEtapa,
  IdebEtapaHistorico,
  IdebHistoricoPonto,
} from "@/app/[portalSlug]/educacao/view-model";
import { LeiLink } from "@/components/lei-e-fonte";
import { FONTES_OFICIAIS } from "@/lib/constants/fontes-oficiais";
import {
  descreverVariacaoPontos,
  FraseClassificacao,
  formatarNota,
  VariacaoAoLado,
} from "./educacao-textos";

export interface EducacaoHistoricoSectionProps {
  historico: {
    anosIniciais: IdebEtapaHistorico;
    anosFinais: IdebEtapaHistorico;
  };
  aprendizado: {
    anosIniciais: AprendizadoEtapa;
    anosFinais: AprendizadoEtapa;
  };
  initialEtapa?: EtapaEnsino;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    name: string;
    value: number | null;
    color: string;
    payload: IdebHistoricoPonto;
  }>;
  label?: string | number;
}

const NOTA_INFORMATIVA_IDEB_URL = FONTES_OFICIAIS.notaInformativaIdeb2025.url;

const formatarSaeb = (valor: number | null) =>
  valor === null
    ? "—"
    : valor.toLocaleString("pt-BR", { minimumFractionDigits: 1 });

const ETAPAS: Array<{ etapa: EtapaEnsino; nome: string }> = [
  { etapa: "anosIniciais", nome: "Anos iniciais (1º ao 5º)" },
  { etapa: "anosFinais", nome: "Anos finais (6º ao 9º)" },
];

const formatarMedia = (valor: number | null) =>
  valor === null ? null : formatarNota(valor);

/** Variação da prova entre o ciclo anterior e o atual, com sinal em palavra e o ano de comparação. */
function tendenciaSaeb(
  atual: number | null,
  anterior: IdebHistoricoPonto | undefined,
  valorAnterior: number | null | undefined,
) {
  if (atual === null || anterior === undefined || !valorAnterior) {
    return undefined;
  }
  const pontos = Math.round((atual - valorAnterior) * 10) / 10;
  return {
    value: `${descreverVariacaoPontos(pontos)} desde ${anterior.ano}`,
    isPositive: pontos === 0 ? undefined : pontos > 0,
  };
}

function CustomIdebTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const ponto = payload[0]?.payload;

  return (
    <div className="border-line bg-page min-w-[200px] space-y-1.5 border p-3 text-xs">
      <div className="border-line text-ink flex justify-between border-b pb-1 font-serif text-sm font-bold">
        <span>IDEB {label}</span>
      </div>
      <div className="space-y-1 pt-1">
        {payload.map((item) => {
          if (item.value === null || item.value === undefined) return null;
          return (
            <div
              key={item.name}
              className="flex items-center justify-between gap-3"
            >
              <span className="text-mute flex items-center gap-1.5">
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                {item.name}:
              </span>
              <span className="text-ink font-bold">
                {item.value.toLocaleString("pt-BR", {
                  minimumFractionDigits: 1,
                  maximumFractionDigits: 1,
                })}
              </span>
            </div>
          );
        })}
      </div>
      {ponto && (
        <div className="border-line text-mute mt-2 space-y-0.5 border-t pt-2 text-xs">
          {ponto.saebLinguaPortuguesa !== null && (
            <div className="flex justify-between">
              <span>Saeb Português:</span>
              <span className="text-ink font-medium">
                {ponto.saebLinguaPortuguesa}
              </span>
            </div>
          )}
          {ponto.saebMatematica !== null && (
            <div className="flex justify-between">
              <span>Saeb Matemática:</span>
              <span className="text-ink font-medium">
                {ponto.saebMatematica}
              </span>
            </div>
          )}
          {ponto.taxaAprovacao !== null && (
            <div className="flex justify-between">
              <span>Taxa Aprovação:</span>
              <span className="text-ink font-medium">
                {ponto.taxaAprovacao}%
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function EducacaoHistoricoSection({
  historico,
  aprendizado,
  initialEtapa = "anosIniciais",
}: EducacaoHistoricoSectionProps) {
  const [activeEtapa, setActiveEtapa] = useState<EtapaEnsino>(initialEtapa);

  const currentHistorico =
    activeEtapa === "anosIniciais"
      ? historico.anosIniciais
      : historico.anosFinais;

  const etapaAtual =
    activeEtapa === "anosIniciais"
      ? aprendizado.anosIniciais
      : aprendizado.anosFinais;
  const chartData = currentHistorico.pontos;
  const pontoMaisRecente = currentHistorico.pontoMaisRecente;
  const pontoAnterior =
    pontoMaisRecente === null
      ? undefined
      : chartData[chartData.indexOf(pontoMaisRecente) - 1];
  const mediasDoAno = (() => {
    if (pontoMaisRecente === null) return null;
    const partes = [
      [currentHistorico.mediaEstadualLabel, pontoMaisRecente.mediaEstadual],
      [currentHistorico.mediaNacionalLabel, pontoMaisRecente.mediaNacional],
    ].flatMap(([rotulo, valor]) => {
      const nota = formatarMedia(valor as number | null);
      return nota === null ? [] : [`${rotulo}: ${nota}`];
    });
    return partes.length === 0
      ? null
      : `Em ${pontoMaisRecente.ano}, ${partes.join("; ")}.`;
  })();

  return (
    <div className="space-y-4">
      {/* Container do Gráfico Recharts: o seletor de etapa pertence ao gráfico, ao lado do título */}
      <div className="space-y-4">
        <div
          role="tablist"
          aria-label="Etapa de ensino"
          className="border-line grid grid-cols-2 border-b"
        >
          {ETAPAS.map(({ etapa, nome }) => {
            const dados = aprendizado[etapa];
            const ativa = activeEtapa === etapa;
            return (
              <SegmentedButton
                key={etapa}
                variant="tabs"
                size="md"
                active={ativa}
                onClick={() => setActiveEtapa(etapa)}
                className="-mb-px px-0 pr-2 text-left"
                data-testid={`aba-ideb-${etapa}`}
              >
                <span className="block text-sm">{nome}</span>
                <span
                  className={`stat-value-sm block ${ativa ? "" : "text-mute"}`}
                >
                  {dados.notaIdeb === null ? "—" : formatarNota(dados.notaIdeb)}
                  <VariacaoAoLado
                    variacao={dados.variacaoPontos}
                    texto={formatarNota(Math.abs(dados.variacaoPontos ?? 0))}
                  />
                </span>
              </SegmentedButton>
            );
          })}
        </div>

        <div className="text-mute flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium">
          <span className="flex items-center gap-1.5">
            <span className="bg-brand-fill h-2.5 w-2.5 rounded-full" />
            Rede municipal
          </span>
          <span className="flex items-center gap-1.5">
            <span className="border-warn-fill h-0.5 w-3 border-t-2 border-dotted" />
            {currentHistorico.mediaEstadualLabel}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="border-mute h-0.5 w-3 border-t-2 border-dashed" />
            {currentHistorico.mediaNacionalLabel}
          </span>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              accessibilityLayer={false}
              data={chartData}
              margin={{ top: 20, right: 10, left: -30, bottom: 10 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke={corDoGrafico("line")}
              />
              <XAxis
                dataKey="ano"
                stroke={corDoGrafico("mute")}
                fontSize={12}
                tickLine={false}
                axisLine={{ stroke: corDoGrafico("line") }}
              />
              <YAxis
                domain={[
                  (dataMin: number) =>
                    Math.max(
                      0,
                      Math.floor(Number.isFinite(dataMin) ? dataMin - 0.5 : 0),
                    ),
                  (dataMax: number) =>
                    Math.min(
                      10,
                      Math.ceil(Number.isFinite(dataMax) ? dataMax + 0.5 : 10),
                    ),
                ]}
                stroke={corDoGrafico("mute")}
                fontSize={12}
                tickLine={false}
                axisLine={false}
                tickFormatter={(val) =>
                  typeof val === "number" ? val.toFixed(1) : String(val)
                }
              />
              <Tooltip content={<CustomIdebTooltip />} />
              <Line
                type="monotone"
                dataKey="notaIdeb"
                name="Nota IDEB"
                stroke={corDoGrafico("brand")}
                strokeWidth={3}
                dot={{
                  r: 5,
                  fill: corDoGrafico("brand"),
                  strokeWidth: 2,
                  stroke: corDoGrafico("page"),
                }}
                activeDot={{
                  r: 7,
                  fill: corDoGrafico("brand"),
                  stroke: corDoGrafico("page"),
                  strokeWidth: 2,
                }}
                connectNulls
              />
              <Line
                type="monotone"
                dataKey="mediaNacional"
                name={currentHistorico.mediaNacionalLabel}
                stroke={corDoGrafico("mute")}
                strokeWidth={2}
                strokeDasharray="4 4"
                dot={{ r: 4, fill: corDoGrafico("mute") }}
                activeDot={{
                  r: 6,
                  fill: corDoGrafico("mute"),
                  stroke: corDoGrafico("page"),
                  strokeWidth: 2,
                }}
                connectNulls
              />
              <Line
                type="monotone"
                dataKey="mediaEstadual"
                name={currentHistorico.mediaEstadualLabel}
                stroke={corDoGrafico("warn")}
                strokeWidth={2}
                strokeDasharray="3 3"
                dot={{ r: 3, fill: corDoGrafico("warn") }}
                connectNulls
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {etapaAtual.classificacao && (
          <AlertBox type="info" className="text-sm">
            <span data-testid="classificacao-ideb">
              <FraseClassificacao
                classificacao={etapaAtual.classificacao}
                anoAnterior={etapaAtual.anoAnterior}
              />
            </span>
          </AlertBox>
        )}
      </div>

      {pontoMaisRecente && (
        <section
          aria-label="O que está por trás da nota"
          className="space-y-3"
          data-testid="ideb-detalhes"
        >
          <h3>{`O que está por trás da nota dos ${activeEtapa === "anosIniciais" ? "anos iniciais" : "anos finais"}?`}</h3>
          <IndicatorPanel columns={3} twoColumnsOnMobile size="sm">
            <Indicator
              label="Português"
              value={formatarSaeb(pontoMaisRecente.saebLinguaPortuguesa)}
              note={`prova do Saeb ${pontoMaisRecente.ano}`}
              trend={tendenciaSaeb(
                pontoMaisRecente.saebLinguaPortuguesa,
                pontoAnterior,
                pontoAnterior?.saebLinguaPortuguesa,
              )}
            />
            <Indicator
              label="Matemática"
              value={formatarSaeb(pontoMaisRecente.saebMatematica)}
              note={`prova do Saeb ${pontoMaisRecente.ano}`}
              trend={tendenciaSaeb(
                pontoMaisRecente.saebMatematica,
                pontoAnterior,
                pontoAnterior?.saebMatematica,
              )}
            />
            <Indicator
              label="Aprovação"
              value={
                pontoMaisRecente.taxaAprovacao === null
                  ? "—"
                  : `${pontoMaisRecente.taxaAprovacao.toLocaleString("pt-BR", { minimumFractionDigits: 1 })}%`
              }
              note={`alunos aprovados em ${pontoMaisRecente.ano}`}
              className="col-span-2 md:col-span-1"
            />
          </IndicatorPanel>
          <div className="caption space-y-1">
            <p>O Ideb junta as notas das provas com a aprovação dos alunos.</p>
            {mediasDoAno && <p>{mediasDoAno}</p>}
          </div>
        </section>
      )}

      <CardRodape
        source={
          <>
            <LeiLink
              label="Painel do IDEB, INEP"
              url={FONTES_OFICIAIS.ideb.url}
            />
            {" · "}
            <LeiLink
              label="Nota Informativa do Ideb, INEP"
              url={NOTA_INFORMATIVA_IDEB_URL}
            />
          </>
        }
      />
    </div>
  );
}
