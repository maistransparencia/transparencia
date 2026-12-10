import { getPortalConfig } from "@transparencia/db";
import {
  AlertBox,
  fmtCompact,
  fmtCurrency,
  fmtNumber,
  fmtPercent,
  Indicator,
  IndicatorPanel,
  SectionHeader,
} from "@transparencia/ui";
import { ChevronDown, ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import { ContratosServicosVigentesSection } from "@/components/contratos-servicos-vigentes-section";
import { HeroDoisValores } from "@/components/hero-dois-valores";
import { LicitacoesEmAndamentoSection } from "@/components/licitacoes-em-andamento-section";
import { LicitacoesSearchBar } from "@/components/licitacoes-search-bar";
import { LicitacoesTable } from "@/components/licitacoes-table";
import { LicitacoesTempoNaPagina } from "@/components/licitacoes-tempo-na-pagina";
import { formatExercisePeriod, PageHeader } from "@/components/page-header";
import { ParaFiscalizarSection } from "@/components/para-fiscalizar-section";
import {
  cidadeSemProvedorMunicipal,
  SecaoIndisponivel,
} from "@/components/secao-indisponivel";
import { SectionWithHeader } from "@/components/section-with-header";
import { TotaisDosEmpenhosPanel } from "@/components/totais-dos-empenhos-panel";
import { urlLegislacao } from "@/lib/constants/legislacao";
import { pickTense } from "@/lib/escopo-bloco";
import { createPortalMetadata } from "@/lib/metadata";
import { ContratosTcePage } from "./contratos-tce-page";
import { loadLicitacoesData } from "./loader";
import { loadContratosTceData } from "./loader-tce";
import { buildLicitacoesViewModel } from "./view-model";
import { buildContratosTceViewModel } from "./view-model-tce";

export const dynamic = "force-dynamic";

interface LicitacoesPageProps {
  params: Promise<{ portalSlug: string }>;
  searchParams: Promise<{
    ano?: string;
    entidades?: string;
    q?: string | string[];
  }>;
}

export async function generateMetadata({
  params,
}: LicitacoesPageProps): Promise<Metadata> {
  const { portalSlug } = await params;
  return createPortalMetadata("Licitações", portalSlug, {
    description:
      "Consulta e transparência dos processos licitatórios, contratos públicos e modalidades de contratação municipal.",
    path: "/licitacoes",
    keywords: [
      "licitações municipais",
      "contratos públicos",
      "pregão eletrônico",
      "concorrência",
      "dispensa de licitação",
      "inexigibilidade",
      "compras públicas",
    ],
  });
}

export default async function LicitacoesPage({
  params,
  searchParams,
}: LicitacoesPageProps) {
  const { portalSlug } = await params;
  const resolvedSearchParams = await searchParams;
  if (await cidadeSemProvedorMunicipal(portalSlug)) {
    const dadosTce = await loadContratosTceData(
      portalSlug,
      resolvedSearchParams,
    );
    // Falha da consulta do Tribunal de Contas: página neutra, sem 404.
    if (!dadosTce.tce) {
      return (
        <SecaoIndisponivel
          portalSlug={portalSlug}
          titulo="Licitações e contratos"
        />
      );
    }
    return (
      <ContratosTcePage
        viewModel={buildContratosTceViewModel({
          ...dadosTce,
          tce: dadosTce.tce,
        })}
      />
    );
  }
  const rawData = await loadLicitacoesData(portalSlug, resolvedSearchParams);
  const portalConfig = await getPortalConfig(portalSlug);
  const termoBruto = Array.isArray(resolvedSearchParams.q)
    ? resolvedSearchParams.q[0]
    : resolvedSearchParams.q;
  const termoInicial = termoBruto?.trim().slice(0, 100) || undefined;
  const viewModel = buildLicitacoesViewModel(rawData);

  const {
    selectedYear,
    isCurrentYear,
    partialPeriod,
    gaps,
    adesao,
    adesaoExterna,
    acimaLimiteGaps,
    limiteDispensaComprasServicos,
    fracionamentoVendorsMap,
    numCasosFracionamento,
    contratosServicosVigentes,
    licitacoesEmAndamento,
    licitacoesDerivadasDosEmpenhos,
    itensByLicitacao,
    alertaDispensa,
    taxaContratacaoDireta,
    hasAnomaliaDispensa,
    isFilteredByEntidade,
    quantidadeLicitacoesAtivas,
    quantidadeContratosVigentes,
    totalEmpenhadoContratosVigentes,
  } = viewModel;

  return (
    <div className="space-y-8 pb-10">
      <LicitacoesTempoNaPagina />
      {/* Header & Subtitle */}
      <PageHeader
        eyebrow={formatExercisePeriod(
          selectedYear,
          isCurrentYear,
          partialPeriod,
        )}
        title="Licitações e contratos"
        lede="O que a Prefeitura está comprando, de quem, e se houve disputa entre fornecedores."
      />

      <LicitacoesSearchBar
        portalSlug={portalSlug}
        ano={selectedYear}
        termoInicial={termoInicial}
      />

      <section className="space-y-6" data-testid="licitacoes-destaque">
        <HeroDoisValores
          primeiro={{
            testId: "licitacoes-destaque-ativas",
            pergunta: isCurrentYear
              ? "Quantas licitações estão ativas agora?"
              : `Quantas licitações estiveram ativas em ${selectedYear}?`,
            valor: fmtNumber(quantidadeLicitacoesAtivas),
            legenda: (() => {
              if (quantidadeLicitacoesAtivas > 0)
                return "licitações ativas, abertas ou em andamento";
              return isCurrentYear
                ? "nenhuma licitação ativa no momento"
                : `nenhuma licitação ativa em ${selectedYear}`;
            })(),
          }}
          segundo={{
            testId: "licitacoes-destaque-empenhado",
            pergunta: `${
              isCurrentYear ? "Quanto já foi reservado" : "Quanto foi reservado"
            } para pagar contratos vigentes em ${selectedYear}?`,
            valor:
              quantidadeContratosVigentes > 0
                ? fmtCompact(totalEmpenhadoContratosVigentes)
                : undefined,
            legenda:
              quantidadeContratosVigentes > 0
                ? `reservado (empenhado) em contratos vigentes em ${selectedYear}`
                : `sem contratos vigentes em ${selectedYear}`,
          }}
        />
      </section>

      <section className="space-y-6" data-testid="licitacoes-sem-disputa">
        <SectionHeader
          title={pickTense(
            isCurrentYear,
            "A Prefeitura compra sem licitação própria?",
            `A Prefeitura comprou sem licitação própria em ${selectedYear}?`,
          )}
          description={
            <>
              Comprar sem fazer a própria licitação é comum e muitas vezes
              legal: a lei permite compras pequenas, compras em que só um
              fornecedor atende e o uso do preço já disputado na licitação de
              outro órgão (a &ldquo;carona&rdquo; em ata de registro de preços).
              O ponto de atenção são os contratos{" "}
              <strong className="text-ink font-semibold">
                acima de {fmtCurrency(limiteDispensaComprasServicos)} sem
                licitação
              </strong>
              , que precisam de justificativa por escrito.
            </>
          }
        />
        <IndicatorPanel>
          <Indicator
            label="Comprado sem licitação própria"
            value={fmtPercent(taxaContratacaoDireta, 1)}
            note="do valor das compras do ano: dispensa, inexigibilidade, ata de outro órgão ou sem processo informado"
          />
          <Indicator
            label="Acima do limite, sem licitação"
            value={acimaLimiteGaps.length}
            tone={acimaLimiteGaps.length > 0 ? "warn" : "default"}
            note={`contratos acima de ${fmtCurrency(limiteDispensaComprasServicos)}`}
          />
          <Indicator label="Sem processo de licitação" value={gaps.length} />
          <Indicator
            label="Compras pela ata de outro órgão (carona)"
            value={adesao.quantidade}
          />
          <Indicator
            label="Pagamentos reservados por ata de outro órgão"
            value={adesaoExterna.quantidade}
          />
        </IndicatorPanel>

        {hasAnomaliaDispensa && (
          <div className="space-y-3">
            <AlertBox type="info" title="Muitas compras sem licitação própria">
              {isFilteredByEntidade
                ? `Nas entidades selecionadas em ${selectedYear}, boa parte do valor das compras foi feita sem licitação da própria Prefeitura.`
                : `Em ${selectedYear}, uma parte grande das compras da Prefeitura foi feita sem licitação própria. Isso é permitido em alguns casos, mas pede conferência.`}
            </AlertBox>
            <details className="group">
              <summary className="text-ink flex cursor-pointer items-center gap-2 text-sm font-semibold select-none">
                <ChevronDown
                  aria-hidden="true"
                  className="text-mute2 h-4 w-4 shrink-0 transition-transform group-open:rotate-180"
                />
                <span>Ver detalhes</span>
              </summary>
              <div className="text-ink mt-3 space-y-2 text-sm leading-relaxed">
                <p>
                  {isFilteredByEntidade
                    ? `Nas entidades selecionadas, ${fmtPercent(taxaContratacaoDireta, 1)} do valor apurado foi comprado sem licitação própria: por dispensa, inexigibilidade ou ata de outro órgão`
                    : `Compras sem licitação própria somam ${fmtPercent(taxaContratacaoDireta, 1)} do valor apurado em ${selectedYear}${
                        alertaDispensa?.valorObservado != null
                          ? ` e ${fmtPercent(alertaDispensa.valorObservado, 1)} dos processos`
                          : ""
                      }, por dispensa, inexigibilidade ou ata de outro órgão`}
                  {alertaDispensa?.valorEsperado != null
                    ? ` (média histórica de referência: ${fmtPercent(alertaDispensa.valorEsperado, 1)})`
                    : ""}
                  .
                </p>
                <p>
                  Cada caminho tem regras próprias na Lei Federal nº
                  14.133/2021:{" "}
                  <a
                    href={urlLegislacao("lei14133", "art74")}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Art. 74 da Lei Federal nº 14.133/2021 (Inexigibilidade)"
                    className="text-brand-text hover:text-ink inline-flex items-center gap-0.5 font-medium underline underline-offset-2"
                  >
                    Art. 74 (Inexigibilidade)
                    <ExternalLink
                      className="ml-0.5 inline h-3 w-3"
                      aria-hidden="true"
                    />
                  </a>
                  {", "}
                  <a
                    href={urlLegislacao("lei14133", "art75")}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Art. 75 da Lei Federal nº 14.133/2021 (Dispensa)"
                    className="text-brand-text hover:text-ink inline-flex items-center gap-0.5 font-medium underline underline-offset-2"
                  >
                    Art. 75 (Dispensa)
                    <ExternalLink
                      className="ml-0.5 inline h-3 w-3"
                      aria-hidden="true"
                    />
                  </a>
                  {" e "}
                  <a
                    href={urlLegislacao("lei14133", "art86")}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Art. 86 da Lei Federal nº 14.133/2021 (Adesão a Ata)"
                    className="text-brand-text hover:text-ink inline-flex items-center gap-0.5 font-medium underline underline-offset-2"
                  >
                    Art. 86 (Adesão a Ata)
                    <ExternalLink
                      className="ml-0.5 inline h-3 w-3"
                      aria-hidden="true"
                    />
                  </a>
                  .
                </p>
              </div>
            </details>
          </div>
        )}

        {numCasosFracionamento > 0 && (
          <AlertBox
            type="warning"
            title={`${numCasosFracionamento} ${numCasosFracionamento === 1 ? "caso" : "casos"} de compra que pode ter sido dividida`}
          >
            Fornecedores com 3 ou mais contratos perto do limite sem licitação,
            no mesmo órgão. Dividir uma compra grande em várias pequenas para
            fugir da licitação é proibido; aqui o padrão pede conferência, não
            prova irregularidade.
          </AlertBox>
        )}
      </section>

      {/* Section: Licitações Abertas e em Andamento */}
      <LicitacoesEmAndamentoSection
        licitacoes={licitacoesEmAndamento}
        itensByLicitacao={itensByLicitacao}
        portalSlug={portalSlug}
        ano={selectedYear}
        municipio={
          portalConfig
            ? {
                nome: portalConfig.displayName,
                uf: portalConfig.uf,
                codIbge: portalConfig.codIbge,
              }
            : undefined
        }
      />

      {/* Section: Contratos de Serviços Vigentes */}
      <ContratosServicosVigentesSection
        contratos={contratosServicosVigentes}
        portalSlug={portalSlug}
        ano={selectedYear}
      />

      {(acimaLimiteGaps.length > 0 ||
        licitacoesDerivadasDosEmpenhos.length > 0) && (
        <ParaFiscalizarSection description="Para conferir, caso a caso, as compras grandes sem licitação e os processos que só aparecem nos pagamentos.">
          {acimaLimiteGaps.length > 0 && (
            <SectionWithHeader
              id="acima-do-limite-sem-licitacao"
              title="Quais contratos passaram do limite sem licitação?"
              description={
                <>
                  Cada linha merece a leitura da justificativa oficial. Quando o
                  mesmo fornecedor aparece várias vezes com valores perto do
                  teto de {fmtCurrency(limiteDispensaComprasServicos)}, pode ser
                  uma compra grande dividida em partes.
                </>
              }
              summary={`${acimaLimiteGaps.length} ${acimaLimiteGaps.length === 1 ? "contrato" : "contratos"} acima de ${fmtCurrency(limiteDispensaComprasServicos)} sem licitação`}
            >
              <LicitacoesTable
                data={acimaLimiteGaps}
                fracionamentoVendors={fracionamentoVendorsMap}
              />
            </SectionWithHeader>
          )}

          {licitacoesDerivadasDosEmpenhos.length > 0 && (
            <SectionWithHeader
              id="compras-so-nos-empenhos-secao"
              title="Que compras foram pagas sem aparecer na lista de licitações?"
              description="A Prefeitura pagou compras de processos que não estão na lista de licitações publicada. Montamos a ficha de cada um a partir dos pagamentos reservados (empenhos). Pode ser só uma falha de publicação; vale consultar o processo."
              summary={`${licitacoesDerivadasDosEmpenhos.length} ${licitacoesDerivadasDosEmpenhos.length === 1 ? "processo" : "processos"} só nos empenhos`}
            >
              <div className="space-y-4">
                <TotaisDosEmpenhosPanel
                  licitacoes={licitacoesDerivadasDosEmpenhos}
                />
                <LicitacoesEmAndamentoSection
                  licitacoes={licitacoesDerivadasDosEmpenhos}
                  portalSlug={portalSlug}
                  ano={selectedYear}
                  sectionId="compras-so-nos-empenhos"
                  observarUrl={false}
                  hideHeader
                  municipio={
                    portalConfig
                      ? {
                          nome: portalConfig.displayName,
                          uf: portalConfig.uf,
                          codIbge: portalConfig.codIbge,
                        }
                      : undefined
                  }
                />
              </div>
            </SectionWithHeader>
          )}
        </ParaFiscalizarSection>
      )}
    </div>
  );
}
