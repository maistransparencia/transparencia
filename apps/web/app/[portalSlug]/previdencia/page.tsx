import {
  CardRodape,
  DenseTable,
  fmtCurrency,
  fmtDate,
} from "@transparencia/ui";
import type { Metadata } from "next";
import nextDynamic from "next/dynamic";
import { AvisoFonte, sourceLineProps } from "@/components/aviso-fonte";
import { BarChartH } from "@/components/bar-chart-h";
import { LeiLink } from "@/components/lei-e-fonte";
import { formatExercisePeriod, PageHeader } from "@/components/page-header";
import { ParaFiscalizarSection } from "@/components/para-fiscalizar-section";
import { PrevidenciaCausasSection } from "@/components/previdencia/previdencia-causas-section";
import { PrevidenciaRepasseSection } from "@/components/previdencia/previdencia-repasse-section";
import { PrevidenciaResposta } from "@/components/previdencia/previdencia-resposta";
import { PrevidenciaActuarialRiskSection } from "@/components/previdencia-actuarial-risk-section";
import { PrevidenciaPatrimonioHistoricoSection } from "@/components/previdencia-patrimonio-historico-section";
import { PrevidenciaSaldoCaixaCard } from "@/components/previdencia-saldo-caixa-card";
import { cidadeSemProvedorMunicipal } from "@/components/secao-indisponivel";
import { SectionWithHeader } from "@/components/section-with-header";
import { FONTES_OFICIAIS } from "@/lib/constants/fontes-oficiais";
import { createPortalMetadata, getCachedPortalConfig } from "@/lib/metadata";
import { toSentenceCase } from "@/lib/sentence-case";
import { loadPrevidenciaData } from "./loader";
import { PrevidenciaSemProvedor } from "./previdencia-sem-provedor";
import { buildPrevidenciaViewModel } from "./view-model";

const PrevidenciaEntidadesDonut = nextDynamic(
  () =>
    import("@/components/previdencia-entidades-donut").then(
      (mod) => mod.PrevidenciaEntidadesDonut,
    ),
  {
    loading: () => <div className="bg-line2 h-[280px] w-full animate-pulse" />,
  },
);

export const dynamic = "force-dynamic";

interface PrevidenciaPageProps {
  params: Promise<{ portalSlug: string }>;
  searchParams: Promise<{ ano?: string; empresa?: string }>;
}

export async function generateMetadata({
  params,
}: PrevidenciaPageProps): Promise<Metadata> {
  const { portalSlug } = await params;
  const portalConfig = await getCachedPortalConfig(portalSlug);
  const isHabilitado = portalConfig?.previdencia?.habilitado !== false;
  const sigla = portalConfig?.previdencia?.sigla || "Previdência";
  const nome = portalConfig?.previdencia?.nome || "Previdência Municipal";

  if (!isHabilitado) {
    return createPortalMetadata("Previdência", portalSlug, {
      description:
        "O município não possui Regime Próprio de Previdência Social (RPPS) ativo ou municipalizado.",
      path: "/previdencia",
      keywords: ["previdência", "RPPS", "RGPS", "INSS"],
    });
  }

  return createPortalMetadata(`${sigla}`, portalSlug, {
    description: `Quanto a Prefeitura reservou e repassou ao fundo previdenciário municipal (${sigla} - ${nome}), contribuições patronais e dos servidores.`,
    path: "/previdencia",
    keywords: [
      sigla,
      nome,
      "previdência municipal",
      "fundo previdenciário",
      "contribuição previdenciária",
      "aporte atuarial",
      "RPPS",
    ],
  });
}

export default async function PrevidenciaPage({
  params,
  searchParams,
}: PrevidenciaPageProps) {
  const { portalSlug } = await params;
  const sParams = await searchParams;
  if (await cidadeSemProvedorMunicipal(portalSlug)) {
    return (
      <PrevidenciaSemProvedor portalSlug={portalSlug} searchParams={sParams} />
    );
  }
  const rawData = await loadPrevidenciaData(portalSlug, sParams);
  const viewModel = buildPrevidenciaViewModel(rawData);
  const {
    selectedYear,
    isCurrentYear,
    partialPeriod,
    previdencia,
    naturezaCols,
    naturezaChartData,
    previdenciaSigla,
    previdenciaNome,
    portalConfig,
    seloFonte,
    seloCaixa,
    resposta,
  } = viewModel;
  const eyebrow = formatExercisePeriod(
    selectedYear,
    isCurrentYear,
    partialPeriod,
  );

  if (
    portalConfig?.previdencia &&
    portalConfig.previdencia.habilitado === false
  ) {
    return (
      <div className="space-y-8 pb-12">
        <PageHeader
          eyebrow={eyebrow}
          title="Previdência"
          lede="Como a Prefeitura cuida da aposentadoria dos servidores."
        />
        <section className="panel space-y-2">
          <h2>Este município não tem instituto próprio de aposentadoria</h2>
          <p>
            Os servidores contribuem, em regra, para o INSS (Regime Geral de
            Previdência Social), que é federal. Por isso não há um instituto
            municipal para acompanhar nesta página.
          </p>
        </section>
      </div>
    );
  }

  const safeSigla = previdenciaSigla.toLowerCase().replace(/[^a-z0-9_-]/g, "_");
  const temDados = previdencia.totalPago > 0 || previdencia.totalLiquidado > 0;
  const rodapePortal = (laws: { label: string; url: string }[] = []) => (
    <CardRodape {...sourceLineProps(seloFonte)} laws={laws} />
  );
  const fonteCaixa = {
    ...sourceLineProps(seloCaixa),
    source: (
      <LeiLink
        label={FONTES_OFICIAIS.siconfi.nome}
        url={FONTES_OFICIAIS.siconfi.url}
      />
    ),
  };
  const rodapeCaixa = <CardRodape {...fonteCaixa} />;

  return (
    <div className="space-y-8 pb-12">
      <PageHeader
        title="Previdência"
        lede={`Quanto a Prefeitura repassa ao ${previdenciaNome} (${previdenciaSigla}) e quanto dinheiro o instituto tem guardado para pagar aposentadorias.`}
      >
        <AvisoFonte selo={seloFonte} />
      </PageHeader>

      <PrevidenciaResposta
        resposta={resposta}
        eyebrow={eyebrow}
        rodape={rodapePortal()}
      />

      <PrevidenciaSaldoCaixaCard
        posicaoFinanceira={viewModel.posicaoFinanceira}
        ano={selectedYear}
        isCurrentYear={isCurrentYear}
        portalSlug={portalSlug}
        previdenciaSigla={previdenciaSigla}
        fonte={fonteCaixa}
      />

      {viewModel.patrimonioHistoricoResumo.serie.length > 0 && (
        <PrevidenciaPatrimonioHistoricoSection
          resumo={viewModel.patrimonioHistoricoResumo}
          selectedYear={selectedYear}
          previdenciaSigla={previdenciaSigla}
          rodape={rodapeCaixa}
        />
      )}

      {temDados && (
        <PrevidenciaRepasseSection
          ano={selectedYear}
          isCurrentYear={isCurrentYear}
          totalLiquidado={previdencia.totalLiquidado}
          totalPago={previdencia.totalPago}
          rodape={rodapePortal()}
        >
          {previdencia.entidades.length > 0 && (
            <PrevidenciaEntidadesDonut
              data={previdencia.entidades}
              ano={selectedYear}
              previdenciaSigla={previdenciaSigla}
            />
          )}
          {naturezaChartData.length > 0 && (
            <div className="space-y-2">
              <h3>Para onde foi o dinheiro</h3>
              <BarChartH data={naturezaChartData} />
            </div>
          )}
        </PrevidenciaRepasseSection>
      )}

      <PrevidenciaActuarialRiskSection
        ano={selectedYear}
        cadprev={previdencia.cadprevParcelamentos}
        previdenciaSigla={previdenciaSigla}
        rodape={rodapePortal()}
      />

      <ParaFiscalizarSection description="Para conferir os números do instituto e cobrar quem cuida deles.">
        {previdencia.natureza.length > 0 && (
          <SectionWithHeader
            id="lancamentos"
            title="Onde foi cada lançamento do dinheiro repassado?"
            summary="Tabela com cada registro contábil do ano"
          >
            <div className="space-y-4">
              <DenseTable
                data={previdencia.natureza.map((item) => ({
                  ...item,
                  descricao: `${item.elemento} - ${item.descricao}`,
                }))}
                columns={naturezaCols}
                searchableKeys={["descricao", "elemento", "destino"]}
                pageSize={10}
                sortable
                exportFilename={`lancamentos_contabeis_${safeSigla}_${selectedYear}.csv`}
                hideCsvOnMobile
                renderMobileRow={(item) => ({
                  resumo: (
                    <div className="space-y-0.5">
                      <strong>{item.destino}</strong>
                      <span className="caption block">
                        {item.dataEmpenho ? fmtDate(item.dataEmpenho) : "—"}
                      </span>
                      <span className="numeric block">
                        Pago {fmtCurrency(item.pago)}
                      </span>
                    </div>
                  ),
                  detalhes: (
                    <div className="space-y-1 pr-6">
                      <p className="caption">
                        {toSentenceCase(item.descricao)}
                      </p>
                      <p className="caption numeric">
                        Empenhado: {fmtCurrency(item.empenhado)}
                      </p>
                    </div>
                  ),
                })}
              />
              {rodapePortal()}
            </div>
          </SectionWithHeader>
        )}
        <PrevidenciaCausasSection
          ano={selectedYear}
          isCurrentYear={isCurrentYear}
          diagnostico={viewModel.patrimonioHistoricoResumo.diagnostico}
          trend={previdencia.actuarialTrend}
          fonte={seloFonte?.descricao}
          dataUntil={seloFonte?.dadosAte}
          verifiedOn={seloFonte?.dataVerificacao}
        />
      </ParaFiscalizarSection>
    </div>
  );
}
