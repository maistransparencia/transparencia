import type { Metadata } from "next";
import { AberturaHome } from "@/components/abertura-home";
import { DinheiroPublicoSection } from "@/components/dinheiro-publico-section";
import { DinheiroQueEntraSection } from "@/components/dinheiro-que-entra-section";
import { MaisDetalhesSection } from "@/components/mais-detalhes-section";
import { OrcamentoPagoSection } from "@/components/orcamento-pago-section";
import { RemediosCard } from "@/components/remedios-card";
import { ResumoCidadeSection } from "@/components/resumo-cidade-section";
import { SaldoCaixaResumoCard } from "@/components/saldo-caixa-resumo-card";
import { SituacaoCidadeSection } from "@/components/situacao-cidade-section";
import { createPortalMetadata } from "@/lib/metadata";
import { loadVisaoGeralData } from "./loader";
import { buildVisaoGeralViewModel } from "./view-model";

export const dynamic = "force-dynamic";

interface VisaoGeralPageProps {
  params: Promise<{ portalSlug: string }>;
  searchParams: Promise<{ ano?: string; entidades?: string }>;
}

export async function generateMetadata({
  params,
}: VisaoGeralPageProps): Promise<Metadata> {
  const { portalSlug } = await params;
  return createPortalMetadata("Visão Geral", portalSlug, {
    description:
      "Visão geral da posição fiscal e financeira do município, incluindo arrecadação, despesas e saldo orçamentário.",
    path: "",
    keywords: [
      "posição fiscal",
      "visão geral",
      "contas públicas",
      "execução orçamentária",
    ],
  });
}

export default async function VisaoGeralPage({
  params,
  searchParams,
}: VisaoGeralPageProps) {
  const { portalSlug } = await params;
  const resolvedSearchParams = await searchParams;

  const rawData = await loadVisaoGeralData(portalSlug, resolvedSearchParams);
  const viewModel = buildVisaoGeralViewModel(rawData);

  return (
    <div className="bg-page space-y-12 md:space-y-16">
      {/* A abertura fica colada à primeira seção (32px), que é a resposta à pergunta do título. */}
      <div className="space-y-8">
        <AberturaHome
          title={viewModel.openingTitle}
          lead={viewModel.openingLead}
          periodLabel={viewModel.periodLabel}
          somenteFederalEstadual={viewModel.somenteFederalEstadual}
          metodologiaHref={`/${portalSlug}/metodologia`}
        />

        <RemediosCard
          ano={viewModel.selectedYear}
          isCurrentYear={viewModel.isCurrentYear}
          farmaciaStatus={viewModel.farmaciaStatus}
          farmaciaDataPosicao={viewModel.farmaciaDataPosicao}
          farmaciaDetailUrl={viewModel.farmaciaDetailUrl}
          farmaciaIndiceUrl={viewModel.farmaciaIndiceUrl}
          farmaciaRequerimento={viewModel.farmaciaRequerimento}
          farmaciaTextoWhatsApp={viewModel.farmaciaTextoWhatsApp}
          farmaciaExemplos={viewModel.farmaciaExemplos}
        />

        <ResumoCidadeSection grupos={viewModel.resumoCidade} />

        <SituacaoCidadeSection
          title={viewModel.situacaoTitle}
          vereditos={viewModel.resumoCidade.flatMap((grupo) => grupo.linhas)}
          ano={viewModel.selectedYear}
          isCurrentYear={viewModel.isCurrentYear}
          minimoSaude={viewModel.minimoSaude}
          resumoObras={viewModel.resumoObras}
          educacaoResumo={viewModel.educacaoResumo}
          minimoEducacao={viewModel.minimoEducacao}
          saudeDetailUrl={viewModel.saudeDetailUrl}
          obrasDetailUrl={viewModel.obrasDetailUrl}
          educacaoDetailUrl={viewModel.educacaoDetailUrl}
          lrfPessoal={viewModel.lrfPessoal}
          lrfDivida={viewModel.lrfDivida}
          orcamentoDividaUrl={viewModel.orcamentoDividaUrl}
          lrfDetailUrl={viewModel.lrfDetailUrl}
          emendasResumo={viewModel.emendasResumo}
          emendasDetailUrl={viewModel.emendasDetailUrl}
          licitacoesHome={viewModel.licitacoesHome}
          licitacoesDetailUrl={viewModel.licitacoesDetailUrl}
          licitacoesFonteLinha={viewModel.licitacoesFonteLinha}
          obrasMarkers={viewModel.obrasMiniMapMarkers}
          obrasCenter={viewModel.obrasMapCenter}
        />
      </div>

      {viewModel.somenteFederalEstadual ? null : (
        <section aria-labelledby="dinheiro-titulo" className="space-y-8">
          <h2 id="dinheiro-titulo" className="sr-only">
            Dinheiro da Prefeitura
          </h2>
          {viewModel.decimoTerceiroHome ? (
            <DinheiroQueEntraSection {...viewModel.decimoTerceiroHome} />
          ) : null}

          <DinheiroPublicoSection
            arrecadadoTitle={viewModel.arrecadadoTitle}
            totalArrecadado={viewModel.totalArrecadado}
            previstoTotal={viewModel.previstoTotal}
            percentualPrevisto={viewModel.realizationPercent}
            receitasDetailUrl={viewModel.receitasDetailUrl}
          />

          <OrcamentoPagoSection
            pagoTitle={viewModel.pagoTitle}
            {...viewModel.execucaoPaga}
            posicaoFinanceira={viewModel.posicaoFinanceira}
            ano={viewModel.selectedYear}
            orcamentoDetailUrl={viewModel.orcamentoDetailUrl}
            hasEntityFilter={viewModel.hasEntityFilter}
          />
        </section>
      )}

      {viewModel.somenteFederalEstadual &&
      viewModel.posicaoFinanceira &&
      viewModel.posicaoFinanceira.entidades.length > 0 ? (
        <section aria-label="Caixa e bancos">
          <SaldoCaixaResumoCard
            posicaoFinanceira={viewModel.posicaoFinanceira}
            ano={viewModel.selectedYear}
            detailUrl={viewModel.caixaDetailUrl}
          />
        </section>
      ) : null}

      {viewModel.detailShortcuts.length > 0 ? (
        <MaisDetalhesSection
          shortcuts={viewModel.detailShortcuts}
          avisoPortalMunicipalHref={
            viewModel.somenteFederalEstadual
              ? `/${portalSlug}/receitas`
              : undefined
          }
        />
      ) : null}
    </div>
  );
}
