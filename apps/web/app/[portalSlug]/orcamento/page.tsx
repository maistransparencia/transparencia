import {
  CardRodape,
  fmtCompact,
  SectionHeader,
  ThresholdMeter,
} from "@transparencia/ui";
import type { Metadata } from "next";
import { AvisoFonte, sourceLineProps } from "@/components/aviso-fonte";
import { ExecucaoOrgaosTable } from "@/components/execucao-orgaos-table";
import { FunnelExecucaoHorizontal } from "@/components/funil-execucao-horizontal";
import { GastoPorFuncaoBars } from "@/components/gasto-por-funcao-bars";
import { LeiLink } from "@/components/lei-e-fonte";
import { formatExercisePeriod, PageHeader } from "@/components/page-header";
import { ParaFiscalizarSection } from "@/components/para-fiscalizar-section";
import { SaldoCaixaEntidadesSection } from "@/components/saldo-caixa-entidades-section";
import { SecaoDivida } from "@/components/secao-divida";
import { cidadeSemProvedorMunicipal } from "@/components/secao-indisponivel";
import { SectionWithHeader } from "@/components/section-with-header";
import { ShowYourWorkButton } from "@/components/show-your-work-button";
import { FONTES_OFICIAIS } from "@/lib/constants/fontes-oficiais";
import { createSecaoMunicipalMetadata } from "@/lib/metadata";
import { loadOrcamentoData } from "./loader";
import { OrcamentoSemProvedor } from "./orcamento-sem-provedor";
import { buildOrcamentoViewModel } from "./view-model";

export const dynamic = "force-dynamic";

interface OrcamentoPageProps {
  params: Promise<{ portalSlug: string }>;
  searchParams: Promise<{ ano?: string; entidades?: string }>;
}

export async function generateMetadata({
  params,
}: OrcamentoPageProps): Promise<Metadata> {
  const { portalSlug } = await params;
  return createSecaoMunicipalMetadata("Orçamento", portalSlug, {
    description:
      "Acompanhamento da execução orçamentária municipal, dotação atualizada, empenho, liquidação e pagamento.",
    path: "/orcamento",
    keywords: [
      "execução orçamentária",
      "orçamento municipal",
      "dotação orçamentária",
      "empenhos",
      "contas públicas",
    ],
  });
}

export default async function OrcamentoPage({
  params,
  searchParams,
}: OrcamentoPageProps) {
  const { portalSlug } = await params;
  const resolvedSearchParams = await searchParams;
  if (await cidadeSemProvedorMunicipal(portalSlug)) {
    return (
      <OrcamentoSemProvedor
        portalSlug={portalSlug}
        searchParams={resolvedSearchParams}
      />
    );
  }
  const rawData = await loadOrcamentoData(portalSlug, resolvedSearchParams);
  const viewModel = buildOrcamentoViewModel(rawData);

  const {
    selectedYear,
    isCurrentYear,
    partialPeriod,
    items,
    resposta,
    seloFonte,
    funnelStages,
    funcItems,
    restosPagosNoAno,
    divida,
  } = viewModel;

  const rodape = <CardRodape {...sourceLineProps(seloFonte)} />;
  // Caixa e dívida vêm do Tesouro Nacional (Siconfi), não do portal da Prefeitura.
  const rodapeSiconfi = (comCsvDoCaixa: boolean) => (
    <CardRodape
      stackOnMobile={comCsvDoCaixa}
      action={
        comCsvDoCaixa ? (
          <ShowYourWorkButton
            variante="link"
            rotulo={`Baixar o caixa por entidade de ${selectedYear} (planilha CSV)`}
            portalSlug={portalSlug}
            ano={selectedYear}
            tipo="saldo_caixa_siconfi"
            entidades="executivo"
            tituloContexto="Disponibilidade Financeira SICONFI"
          />
        ) : undefined
      }
      source={
        <>
          <LeiLink
            label={`${FONTES_OFICIAIS.siconfi.nome} (Tesouro Nacional)`}
            url={FONTES_OFICIAIS.siconfi.url}
          />
          , contas enviadas pela Prefeitura
        </>
      }
    />
  );

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={formatExercisePeriod(
          selectedYear,
          isCurrentYear,
          partialPeriod,
        )}
        title="Execução do orçamento"
        lede="Todo ano a Prefeitura tem um orçamento: o limite do que pode gastar. Aqui você vê quanto desse limite já foi reservado, entregue e pago, e quanto dinheiro há em caixa."
      >
        <AvisoFonte selo={seloFonte} />
      </PageHeader>

      <section className="space-y-4" data-testid="orcamento-destaque">
        <SectionHeader title={resposta.pergunta} />
        <div className="space-y-2">
          <p className="stat-value-lg text-brand-text">
            {resposta.temOrcamento ? resposta.totalPagoTexto : "—"}
          </p>
          {resposta.temOrcamento ? (
            <p className="caption">{resposta.rotuloPago}</p>
          ) : null}
        </div>
        {resposta.temOrcamento ? (
          <ThresholdMeter
            value={resposta.larguraBarra}
            label="Pago em relação ao orçamento autorizado"
            valueText={`${resposta.percentualTexto} do orçamento autorizado`}
          />
        ) : null}
        <div className="space-y-1">
          <p className="caption">{resposta.contexto}</p>
          {resposta.comparacaoAnoAnterior ? (
            <p className="caption" data-testid="orcamento-ano-anterior">
              {resposta.comparacaoAnoAnterior}
            </p>
          ) : null}
          {restosPagosNoAno > 0 ? (
            <p className="caption" data-testid="orcamento-restos-pagos">
              Fora desse percentual: {fmtCompact(restosPagosNoAno)} pagos em{" "}
              {selectedYear} por contas de anos anteriores (restos a pagar).
            </p>
          ) : null}
        </div>
        {rodape}
      </section>

      <SectionWithHeader
        id="orcamento-ao-pagamento"
        title="Até onde o orçamento já avançou?"
        description="Cada barra é um passo, do limite de gastos até o pagamento. Todas usam a mesma escala."
      >
        <FunnelExecucaoHorizontal stages={funnelStages} />
        {rodape}
      </SectionWithHeader>

      {funcItems.length > 0 && (
        <SectionWithHeader
          id="pago-por-area"
          title="Em que áreas a Prefeitura mais pagou?"
          description="Valor já pago em cada área de atuação, como saúde e educação."
        >
          <GastoPorFuncaoBars items={funcItems} />
          {rodape}
        </SectionWithHeader>
      )}

      {viewModel.posicaoFinanceira && (
        <div id="disponibilidade-caixa" className="scroll-mt-20 space-y-4">
          <SaldoCaixaEntidadesSection
            titulo="Quanto dinheiro a Prefeitura tem em caixa e nos bancos?"
            posicaoFinanceira={viewModel.posicaoFinanceira}
            evolucaoMensal={viewModel.evolucaoMensal}
            ano={selectedYear}
            portalSlug={portalSlug}
            hasEntityFilter={viewModel.hasEntityFilter}
          />
          {rodapeSiconfi(true)}
        </div>
      )}

      {divida && (
        <div id="divida" className="scroll-mt-20 space-y-4">
          <SecaoDivida divida={divida} />
          {rodapeSiconfi(false)}
        </div>
      )}

      {items.length > 0 && (
        <ParaFiscalizarSection description="Para conferir órgão por órgão: quanto cada secretaria e fundo recebeu de orçamento e quanto já reservou e pagou.">
          <SectionWithHeader
            id="execucao-por-orgao"
            title="Quanto cada secretaria e fundo recebeu e pagou?"
            summary={`${items.length} ${items.length === 1 ? "órgão" : "órgãos"}`}
          >
            <ExecucaoOrgaosTable items={items} />
            {rodape}
          </SectionWithHeader>
        </ParaFiscalizarSection>
      )}
    </div>
  );
}
