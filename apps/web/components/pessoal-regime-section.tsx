"use client";

import type { PessoalRegimeMetricsDTO } from "@transparencia/db";
import {
  Badge,
  type BadgeVariant,
  cn,
  fmtCompact,
  fmtCurrency,
  fmtNumber,
  fmtPercent,
  SectionHeader,
  Tooltip,
} from "@transparencia/ui";
import type { ReactNode } from "react";
import { ShowYourWorkButton } from "./show-your-work-button";

export interface PessoalRegimeItem extends PessoalRegimeMetricsDTO {
  categoriaRegimeRotulo?: string;
  variacaoProfissionais?: number | null;
  variacaoFolha?: number | null;
}

export interface PessoalRegimeSectionProps {
  data: PessoalRegimeItem[];
  ano: number;
  portalSlug?: string;
  /** Indicadores de servidores logo abaixo da pergunta. */
  abertura?: ReactNode;
  /** Linha de fonte no fim do bloco. */
  rodape?: ReactNode;
  className?: string;
}

interface RegimeStyle {
  barBg: string;
  badgeVariant: BadgeVariant;
  dot: string;
  description: string;
}

export function getRegimeStyle(categoria: string): RegimeStyle {
  switch (categoria) {
    case "efetivo_concurso":
      return {
        barBg: "bg-ok-fill",
        badgeVariant: "success",
        dot: "bg-ok-fill",
        description: "Servidores estatutários concursados",
      };
    case "efetivo_comissao":
      return {
        barBg: "bg-brand-fill",
        badgeVariant: "accent",
        dot: "bg-brand-fill",
        description: "Concursados em liderança ou chefia",
      };
    case "comissionado":
      return {
        barBg: "bg-warn-fill",
        badgeVariant: "warning",
        dot: "bg-warn-fill",
        description: "Livre nomeação externa (confiança)",
      };
    case "contrato_temporario":
      return {
        barBg: "bg-mute2",
        badgeVariant: "default",
        dot: "bg-mute2",
        description: "Contratos temporários de interesse público",
      };
    case "agente_politico":
      return {
        barBg: "bg-ink",
        badgeVariant: "default",
        dot: "bg-ink",
        description: "Prefeito, secretários e dirigentes eletivos",
      };
    case "rpps_inativos":
      return {
        barBg: "bg-faint",
        badgeVariant: "default",
        dot: "bg-faint",
        description: "Aposentados e pensionistas do RPPS",
      };
    default:
      return {
        barBg: "bg-pill",
        badgeVariant: "default",
        dot: "bg-pill",
        description:
          "Vínculos excepcionais e provimentos atípicos no portal de origem",
      };
  }
}

const MESES_NOME: Record<number, string> = {
  1: "Janeiro",
  2: "Fevereiro",
  3: "Março",
  4: "Abril",
  5: "Maio",
  6: "Junho",
  7: "Julho",
  8: "Agosto",
  9: "Setembro",
  10: "Outubro",
  11: "Novembro",
  12: "Dezembro",
};

export function PessoalRegimeSection({
  data,
  ano,
  portalSlug,
  abertura,
  rodape,
  className = "",
}: PessoalRegimeSectionProps) {
  const mesTexto = (() => {
    const mesRef = data?.[0]?.mesReferencia;
    if (mesRef && MESES_NOME[mesRef]) {
      return `${MESES_NOME[mesRef]} de ${ano}`;
    }
    return `exercício de ${ano}`;
  })();

  if (!data || data.length === 0) {
    return (
      <section
        aria-label="Quantos servidores a Prefeitura tem e de que tipo?"
        className={cn("space-y-4", className)}
      >
        <SectionHeader
          title="Quantos servidores a Prefeitura tem e de que tipo?"
          eyebrow="Consolidado Municipal"
          description={`Sem dados de regime funcional disponíveis para o exercício de ${ano}.`}
        />
        {abertura}
        {rodape}
      </section>
    );
  }

  const totalProfissionais = data.reduce(
    (acc, item) => acc + item.totalProfissionais,
    0,
  );
  const totalFolha = data.reduce((acc, item) => acc + item.totalProventos, 0);

  return (
    <section
      id="regime"
      aria-label="Quantos servidores a Prefeitura tem e de que tipo?"
      className={cn("space-y-6", className)}
    >
      <SectionHeader
        eyebrow="Consolidado Municipal"
        title="Quantos servidores a Prefeitura tem e de que tipo?"
        description={`Como os ${fmtNumber(totalProfissionais)} servidores se dividem por tipo de vínculo com a prefeitura e quanto cada grupo recebe. A folha de ${mesTexto} soma ${fmtCompact(totalFolha)}.`}
      />

      {abertura}

      {/* Barra de Distribuição Visual Proporcional do Quadro */}
      <div className="space-y-1">
        <div className="caption flex items-center justify-between">
          <span className="font-medium">Proporção no Quadro de Pessoal</span>
          <span>Total: {fmtNumber(totalProfissionais)} servidores</span>
        </div>

        <div
          className="flex h-3 w-full gap-px"
          role="progressbar"
          aria-valuenow={100}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Distribuição do quadro por regime funcional"
        >
          {(() => {
            const activeItems = data.filter(
              (item) => item.percentualProfissionais > 0,
            );
            let accumulatedPct = 0;
            return activeItems.map((item, index) => {
              const style = getRegimeStyle(item.categoriaRegime);
              const rotulo = item.categoriaRegimeRotulo || item.categoriaRegime;
              const isFirst = index === 0;
              const isLast = index === activeItems.length - 1;
              const centerPct =
                accumulatedPct + item.percentualProfissionais / 2;
              accumulatedPct += item.percentualProfissionais;

              const alignmentClasses = (() => {
                if (centerPct > 65 || isLast) {
                  return "right-0 left-auto translate-x-0";
                }
                if (centerPct < 35 || isFirst) {
                  return "left-0 translate-x-0";
                }
                return "left-1/2 -translate-x-1/2";
              })();

              return (
                <Tooltip
                  key={item.categoriaRegime}
                  position="top"
                  className="h-full items-stretch"
                  style={{ width: `${item.percentualProfissionais}%` }}
                  contentClassName={cn(
                    "border-line bg-page w-56 p-2.5",
                    alignmentClasses,
                  )}
                  content={
                    <div className="space-y-1 text-xs">
                      <div className="text-ink flex items-center gap-1.5 font-semibold">
                        <span
                          className={`h-2 w-2 rounded-sm ${style.dot}`}
                          aria-hidden="true"
                        />
                        <span>{rotulo}</span>
                      </div>
                      <div className="text-mute flex items-center justify-between gap-3">
                        <span>{fmtPercent(item.percentualProfissionais)}</span>
                        <span className="text-ink font-medium">
                          {fmtNumber(item.totalProfissionais)} servidores
                        </span>
                      </div>
                    </div>
                  }
                >
                  <button
                    type="button"
                    aria-label={`${rotulo}: ${fmtPercent(
                      item.percentualProfissionais,
                    )} (${fmtNumber(item.totalProfissionais)} servidores)`}
                    className={`block h-full w-full transition-all ${style.barBg} focus-visible:ring-focus-ring cursor-pointer hover:brightness-110 focus:outline-none focus-visible:ring-2`}
                  />
                </Tooltip>
              );
            });
          })()}
        </div>
      </div>

      {/* Grid de Cards de Cada Categoria de Regime */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {data.map((item) => {
          const style = getRegimeStyle(item.categoriaRegime);
          const rotulo = item.categoriaRegimeRotulo || item.categoriaRegime;

          return (
            <div
              key={item.categoriaRegime}
              className="panel flex flex-col justify-between border-0! border-t-[3px]! px-0! py-4! sm:px-4!"
            >
              <div>
                {/* Header do Card com Rótulo e Badge */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`h-2.5 w-2.5 rounded-sm ${style.dot}`}
                      aria-hidden="true"
                    />
                    <h3>{rotulo}</h3>
                  </div>
                  <Badge variant={style.badgeVariant}>
                    {fmtPercent(item.percentualProfissionais)}
                  </Badge>
                </div>

                <p className="caption mt-1">{style.description}</p>

                {/* Métricas Principais: Profissionais e Proventos */}
                <div className="border-line2 mt-4 space-y-2 border-t pt-3">
                  <div className="flex items-baseline justify-between">
                    <span className="caption">Servidores</span>
                    <div className="flex items-baseline gap-1.5">
                      {item.variacaoProfissionais !== null &&
                        item.variacaoProfissionais !== undefined && (
                          <span
                            className="bg-line2 text-mute2 shrink-0 rounded-sm px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap"
                            title={`Variação de ${item.variacaoProfissionais > 0 ? `+${item.variacaoProfissionais}%` : `${item.variacaoProfissionais}%`} vs ${ano - 1}`}
                          >
                            {item.variacaoProfissionais > 0
                              ? `+${item.variacaoProfissionais}%`
                              : `${item.variacaoProfissionais}%`}{" "}
                            vs {ano - 1}
                          </span>
                        )}
                      <span className="text-ink text-sm font-semibold">
                        {fmtNumber(item.totalProfissionais)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-baseline justify-between">
                    <span className="caption">Folha Mensal</span>
                    <div className="flex items-baseline gap-1.5">
                      {item.variacaoFolha !== null &&
                        item.variacaoFolha !== undefined && (
                          <span
                            className="bg-line2 text-mute2 shrink-0 rounded-sm px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap"
                            title={`Variação de ${item.variacaoFolha > 0 ? `+${item.variacaoFolha}%` : `${item.variacaoFolha}%`} vs ${ano - 1}`}
                          >
                            {item.variacaoFolha > 0
                              ? `+${item.variacaoFolha}%`
                              : `${item.variacaoFolha}%`}{" "}
                            vs {ano - 1}
                          </span>
                        )}
                      <span
                        className="text-ink text-sm font-semibold"
                        title={fmtCurrency(item.totalProventos)}
                      >
                        {fmtCompact(item.totalProventos)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-baseline justify-between">
                    <span className="caption">Média por servidor</span>
                    <span className="text-ink text-sm font-semibold">
                      {fmtCompact(item.proventoMedio)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Footer do Card: Impacto na Folha Total */}
              <div className="border-line2 mt-3 flex items-center justify-between border-t pt-2.5 text-xs">
                <span className="caption">Parcela da folha mensal</span>
                <span className="text-ink font-medium">
                  {fmtPercent(item.percentualFolha)} da folha
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {portalSlug ? (
        <ShowYourWorkButton
          variante="link"
          rotulo={`Baixar servidores por tipo de vínculo de ${ano} (planilha CSV)`}
          legenda="Traz, para cada tipo de vínculo, o número de servidores e quanto a folha paga."
          portalSlug={portalSlug}
          ano={ano}
          tipo="pessoal_regime"
          tituloContexto="Regimes e Vínculos Funcionais"
        />
      ) : null}
      {rodape}
    </section>
  );
}
