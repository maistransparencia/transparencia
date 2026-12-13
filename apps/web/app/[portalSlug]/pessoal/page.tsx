import {
  AnswerBlock,
  CardRodape,
  fmtCompact,
  fmtNumber,
  fmtPercent,
  Indicator,
  IndicatorPanel,
  SectionHeader,
  ThresholdMeter,
} from "@transparencia/ui";
import { ChevronDown } from "lucide-react";
import type { Metadata } from "next";
import { AvisoFonte, sourceLineProps } from "@/components/aviso-fonte";
import { DecimoTerceiroCard } from "@/components/decimo-terceiro-card";
import { LeiLink } from "@/components/lei-e-fonte";
import { formatExercisePeriod, PageHeader } from "@/components/page-header";
import { ParaFiscalizarSection } from "@/components/para-fiscalizar-section";
import { PessoalRegimeSection } from "@/components/pessoal-regime-section";
import {
  DESCRICAO_DISTRIBUICAO_PROVENTOS,
  ProventosDistributionChart,
} from "@/components/proventos-distribution-chart";
import { cidadeSemProvedorMunicipal } from "@/components/secao-indisponivel";
import { SectionWithHeader } from "@/components/section-with-header";
import { ShowYourWorkButton } from "@/components/show-your-work-button";
import { VinculosReclassificados } from "@/components/vinculos-reclassificados";
import { FONTES_OFICIAIS } from "@/lib/constants/fontes-oficiais";
import { urlLegislacao } from "@/lib/constants/legislacao";
import {
  TEXTOS_DADO_A_CONFERIR,
  TEXTOS_PERIODO_OCULTO,
} from "@/lib/dado-a-conferir";
import { createSecaoMunicipalMetadata } from "@/lib/metadata";
import { loadPessoalData } from "./loader";
import { PessoalSemProvedor } from "./pessoal-sem-provedor";
import { buildPessoalViewModel } from "./view-model";

export const dynamic = "force-dynamic";

interface PessoalPageProps {
  params: Promise<{ portalSlug: string }>;
  searchParams: Promise<{ ano?: string; entidades?: string }>;
}

export async function generateMetadata({
  params,
}: PessoalPageProps): Promise<Metadata> {
  const { portalSlug } = await params;
  return createSecaoMunicipalMetadata("Pessoal", portalSlug, {
    description:
      "Informações sobre folha de pagamento municipal, despesas com pessoal, remunerações e distribuição por órgãos.",
    path: "/pessoal",
    keywords: [
      "folha de pagamento",
      "despesas com pessoal",
      "servidores públicos",
      "remuneração municipal",
      "gastos com pessoal",
    ],
  });
}

export default async function PessoalPage({
  params,
  searchParams,
}: PessoalPageProps) {
  const { portalSlug } = await params;
  const resolvedSearchParams = await searchParams;
  if (await cidadeSemProvedorMunicipal(portalSlug)) {
    return (
      <PessoalSemProvedor
        portalSlug={portalSlug}
        searchParams={resolvedSearchParams}
      />
    );
  }
  const rawData = await loadPessoalData(portalSlug, resolvedSearchParams);
  const viewModel = buildPessoalViewModel(rawData);
  const {
    selectedYear,
    isCurrentYear,
    partialPeriod,
    pctChefias,
    decimo13,
    distribuicaoProventos,
    regimeMetrics,
    totalDivergencias,
    servidoresDivergentes,
    currentYearRow,
    headerDescription,
    limitesLrfDescricao,
    totalServidores,
    servidoresTrend,
    folhaKpi,
    folhaTrend,
    barraLimitesLrf,
    notaFonteLrf,
    percentualExibido,
    perguntaLimite,
    mancheteLimite,
    seloFonte,
    dadoAConferirLrf,
    periodoOcultoLrf,
    periodosOcultos,
    rgf,
    periodoRgfRotulo,
    chefiasTrend,
    totalFolhaTrend,
  } = viewModel;
  const sourceLine = sourceLineProps(seloFonte);
  // Período a conferir não tem veredito: sem cor de alerta nem de marca.
  const toneDaManchete = (() => {
    if (dadoAConferirLrf) return "ink" as const;
    return folhaKpi.alert ? ("warn" as const) : ("brand" as const);
  })();
  const totalServidoresNaFaixa = distribuicaoProventos.reduce(
    (total, faixa) => total + faixa.count,
    0,
  );
  const mostrarProventos = totalServidoresNaFaixa > 0;
  const mostrarVinculos = totalDivergencias > 0;

  return (
    <div className="space-y-8 pb-10">
      <PageHeader title="Folha de pagamento" lede={headerDescription}>
        <AvisoFonte selo={seloFonte} />
        {periodosOcultos > 0 && (
          <p className="caption" data-testid="resumo-periodos-ocultos">
            {TEXTOS_PERIODO_OCULTO.resumo(periodosOcultos)}
          </p>
        )}
      </PageHeader>

      <section
        className="space-y-3"
        id="limite-pessoal"
        data-testid="pessoal-lrf-destaque"
      >
        <AnswerBlock
          eyebrow={formatExercisePeriod(
            selectedYear,
            isCurrentYear,
            partialPeriod,
          )}
          question={perguntaLimite}
          value={mancheteLimite}
          valueTone={toneDaManchete}
          measure={folhaKpi.title}
          finding={
            (dadoAConferirLrf && rgf) || folhaKpi.subtext || folhaTrend ? (
              <>
                {dadoAConferirLrf &&
                  !periodoOcultoLrf &&
                  rgf &&
                  periodoRgfRotulo && (
                    <span className="block">
                      {TEXTOS_DADO_A_CONFERIR.valoresEnviados(
                        fmtCompact(rgf.despesaPessoal12Meses),
                        fmtCompact(rgf.receitaCorrenteLiquidaAjustada),
                        periodoRgfRotulo,
                      )}
                    </span>
                  )}
                {(folhaKpi.subtext || folhaTrend) && (
                  <span className="flex flex-wrap gap-x-3">
                    {folhaKpi.subtext && <span>{folhaKpi.subtext}</span>}
                    {folhaTrend && (
                      <span
                        className={`font-semibold ${folhaTrend.isPositive ? "text-ok-text" : "text-danger-text"}`}
                      >
                        {folhaTrend.value}
                      </span>
                    )}
                  </span>
                )}
              </>
            ) : undefined
          }
          gauge={
            <div className="space-y-3">
              {barraLimitesLrf && !dadoAConferirLrf && (
                <ThresholdMeter
                  value={percentualExibido}
                  max={barraLimitesLrf.escalaMaxima}
                  bands={
                    barraLimitesLrf.exibirMarcadores
                      ? [
                          { from: 0, tone: "ok" },
                          { from: barraLimitesLrf.alerta, tone: "warn" },
                          { from: barraLimitesLrf.prudencial, tone: "danger" },
                        ]
                      : undefined
                  }
                  label="Gasto com pessoal sobre a receita"
                  valueText={`${fmtPercent(percentualExibido, 2)} da receita${barraLimitesLrf.exibirMarcadores ? `; limite de alerta de ${barraLimitesLrf.alertaTexto}; limite prudencial de ${barraLimitesLrf.prudencialTexto}; teto de ${barraLimitesLrf.tetoTexto}` : ""}`}
                />
              )}
              <p className="caption space-y-0.5">
                {barraLimitesLrf?.exibirMarcadores && (
                  <span className="flex flex-wrap items-center gap-x-4">
                    <span className="flex items-center gap-x-2">
                      <span
                        aria-hidden="true"
                        className="bg-ok-fill inline-block h-3 w-3"
                      />
                      Dentro do limite
                    </span>
                    <span className="flex items-center gap-x-2">
                      <span
                        aria-hidden="true"
                        className="bg-warn-fill inline-block h-3 w-3"
                      />
                      Alerta: a partir de {barraLimitesLrf.alertaTexto}
                    </span>
                    <span className="flex items-center gap-x-2">
                      <span
                        aria-hidden="true"
                        className="bg-danger-fill inline-block h-3 w-3"
                      />
                      Prudencial: a partir de {barraLimitesLrf.prudencialTexto}
                    </span>
                    <span>Teto: {barraLimitesLrf.tetoTexto}</span>
                  </span>
                )}
              </p>
            </div>
          }
          footer={
            <>
              {rgf && !dadoAConferirLrf && !periodoOcultoLrf ? (
                <div
                  className="panel space-y-3"
                  data-testid="pessoal-lrf-valores"
                >
                  <dl className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <dt className="eyebrow">
                        Gasto com pessoal em 12 meses ({periodoRgfRotulo})
                      </dt>
                      <dd className="stat-value">
                        {fmtCompact(rgf.despesaPessoal12Meses)}
                      </dd>
                    </div>
                    <div>
                      <dt className="eyebrow">
                        Receita-base do limite (receita corrente líquida
                        ajustada)
                      </dt>
                      <dd className="stat-value">
                        {fmtCompact(rgf.receitaCorrenteLiquidaAjustada)}
                      </dd>
                    </div>
                  </dl>
                  <p className="caption">
                    Este gasto é maior que a folha paga, mostrada logo abaixo,
                    porque a conta da lei é outra: soma os 12 meses até o fim do
                    período (não só os meses do ano) e inclui os encargos do
                    empregador, como a contribuição à previdência. A folha do
                    portal soma só os proventos brutos pagos aos servidores. Não
                    dá para abrir a diferença item a item com os dados
                    publicados.{" "}
                    <LeiLink
                      label="Lei de Responsabilidade Fiscal, art. 18"
                      url={urlLegislacao("lrf", "art18")}
                    />
                  </p>
                </div>
              ) : null}
              {rgf ? (
                <details className="group" data-testid="pessoal-lrf-detalhes">
                  <summary className="text-mute2 hover:text-ink flex min-h-11 cursor-pointer items-center gap-1 text-xs font-medium select-none">
                    Ver detalhes
                    <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" />
                  </summary>
                  <div className="caption space-y-1 pt-1">
                    <p>{notaFonteLrf}</p>
                    {limitesLrfDescricao ? (
                      <p>
                        A{" "}
                        <LeiLink
                          label="Lei de Responsabilidade Fiscal"
                          url={urlLegislacao("lrf", "art20")}
                        />{" "}
                        {limitesLrfDescricao}
                      </p>
                    ) : null}
                    {folhaTrend ? (
                      <p>
                        p.p. significa pontos percentuais, a diferença entre
                        dois percentuais. Por exemplo, de 40% para 46% são 6
                        p.p.
                      </p>
                    ) : null}
                  </div>
                </details>
              ) : (
                <div className="caption space-y-1">
                  <p>{notaFonteLrf}</p>
                  {limitesLrfDescricao ? (
                    <p>
                      A{" "}
                      <LeiLink
                        label="Lei de Responsabilidade Fiscal"
                        url={urlLegislacao("lrf", "art20")}
                      />{" "}
                      {limitesLrfDescricao}
                    </p>
                  ) : null}
                </div>
              )}
              {rgf ? (
                <CardRodape
                  source={
                    <>
                      <LeiLink
                        label={`${FONTES_OFICIAIS.siconfi.nome} (Tesouro Nacional)`}
                        url={FONTES_OFICIAIS.siconfi.url}
                      />
                      , Relatório de Gestão Fiscal
                    </>
                  }
                />
              ) : null}
            </>
          }
        />
      </section>

      <section
        id="total-pago"
        className="scroll-mt-20 space-y-3"
        data-testid="pessoal-destaque"
      >
        <SectionHeader
          title={
            isCurrentYear
              ? `Quanto a Prefeitura pagou em folha em ${selectedYear} até agora?`
              : `Quanto a Prefeitura pagou em folha em ${selectedYear}?`
          }
        />
        <div className="space-y-1">
          <p className="stat-value">{fmtCompact(currentYearRow.totalFolha)}</p>
          <p className="caption flex flex-wrap gap-x-3">
            <span>
              {isCurrentYear
                ? `Salários e vantagens pagos aos servidores no período (${partialPeriod || "até agora"}), antes dos descontos.`
                : "Salários e vantagens pagos aos servidores no ano, antes dos descontos."}
            </span>
            {!isCurrentYear && totalFolhaTrend && (
              <span>{totalFolhaTrend.value}</span>
            )}
          </p>
          {rgf ? (
            <p className="caption">
              Não é a conta do limite da lei: ela soma 12 meses e inclui
              encargos do empregador (veja o quadro acima).
            </p>
          ) : null}
        </div>
        <CardRodape {...sourceLine} />
      </section>

      <PessoalRegimeSection
        data={regimeMetrics}
        ano={selectedYear}
        abertura={
          <>
            <IndicatorPanel>
              <Indicator
                label="Chefias ocupadas por concursados"
                value={pctChefias !== null ? fmtPercent(pctChefias) : "N/D"}
                note="das funções de chefia do município são de servidores concursados"
                trend={chefiasTrend}
              />
              <Indicator
                label="Total de servidores"
                value={fmtNumber(totalServidores)}
                note="no quadro de pessoal, por regime jurídico"
                trend={servidoresTrend}
              />
            </IndicatorPanel>
            {chefiasTrend ? (
              <p className="caption">
                p.p. significa pontos percentuais, a diferença entre dois
                percentuais. Por exemplo, de 40% para 46% são 6 p.p.
              </p>
            ) : null}
          </>
        }
        rodape={
          <CardRodape
            {...sourceLine}
            stackOnMobile
            action={
              <ShowYourWorkButton
                variante="link"
                rotulo={`Baixar servidores por tipo de vínculo de ${selectedYear} (planilha CSV)`}
                portalSlug={portalSlug}
                ano={selectedYear}
                tipo="pessoal_regime"
                tituloContexto="Regimes e Vínculos Funcionais"
              />
            }
          />
        }
      />

      {decimo13 ? (
        <DecimoTerceiroCard decimo13={decimo13} sourceLine={sourceLine} />
      ) : (
        <div
          id="decimo-terceiro"
          className="border-line text-mute2 scroll-mt-20 border-y py-6 text-center text-sm"
        >
          Sem dados de 13º salário para {selectedYear}.
        </div>
      )}

      {(mostrarProventos || mostrarVinculos) && (
        <ParaFiscalizarSection description="Para conferir caso a caso: quanto ganham os servidores por faixa e quais vínculos foram reclassificados.">
          {mostrarProventos && (
            <SectionWithHeader
              id="proventos-por-faixa"
              title="Quanto ganham os servidores, por faixa?"
              description={DESCRICAO_DISTRIBUICAO_PROVENTOS}
              summary={`${fmtNumber(totalServidoresNaFaixa)} servidores, em ${distribuicaoProventos.length} faixas de proventos`}
            >
              <ProventosDistributionChart data={distribuicaoProventos} />
              <CardRodape {...sourceLine} />
            </SectionWithHeader>
          )}
          {mostrarVinculos && (
            <SectionWithHeader
              id="vinculos-reclassificados"
              title="Quais servidores têm o vínculo reclassificado?"
              summary={`${fmtNumber(totalDivergencias)} ${totalDivergencias === 1 ? "servidor" : "servidores"}, com busca e planilha para baixar`}
            >
              <VinculosReclassificados
                ano={selectedYear}
                totalDivergencias={totalDivergencias}
                servidoresDivergentes={servidoresDivergentes}
              />
              <CardRodape {...sourceLine} />
            </SectionWithHeader>
          )}
        </ParaFiscalizarSection>
      )}
    </div>
  );
}
