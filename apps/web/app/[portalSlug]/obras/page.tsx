import { CardRodape } from "@transparencia/ui";
import type { Metadata } from "next";
import { AvisoFonte, sourceLineProps } from "@/components/aviso-fonte";
import { LeiLink } from "@/components/lei-e-fonte";
import { ObrasCivicDisclaimer } from "@/components/obras/obras-civic-disclaimer";
import { ObrasInteractiveSection } from "@/components/obras/obras-interactive-section";
import { ObrasParadas, ObrasResposta } from "@/components/obras/obras-resposta";
import { ObrasValoresSection } from "@/components/obras/obras-valores-section";
import { formatExercisePeriod, PageHeader } from "@/components/page-header";
import { ParaFiscalizarSection } from "@/components/para-fiscalizar-section";
import { SectionWithHeader } from "@/components/section-with-header";
import { FONTES_OFICIAIS } from "@/lib/constants/fontes-oficiais";
import { createPortalMetadata } from "@/lib/metadata";
import { loadObrasData } from "./loader";
import { buildObrasViewModel } from "./view-model";

export const dynamic = "force-dynamic";

interface ObrasPageProps {
  params: Promise<{ portalSlug: string }>;
  searchParams: Promise<{ ano?: string; status?: string; busca?: string }>;
}

export async function generateMetadata({
  params,
}: ObrasPageProps): Promise<Metadata> {
  const { portalSlug } = await params;
  return createPortalMetadata("Obras Públicas", portalSlug, {
    description:
      "Acompanhamento e fiscalização cívica de obras públicas municipais, mapa interativo de impacto urbano, percentual de avanço físico e investimentos.",
    path: "/obras",
    keywords: [
      "obras públicas",
      "mapa de obras",
      "fiscalização de obras",
      "investimentos públicos",
      "obras municipais",
    ],
  });
}

export default async function ObrasPage({
  params,
  searchParams,
}: ObrasPageProps) {
  const { portalSlug } = await params;
  const resolvedSearchParams = await searchParams;

  const rawData = await loadObrasData(portalSlug, resolvedSearchParams);
  const viewModel = buildObrasViewModel(rawData);
  const { selectedYear, isCurrentYear, partialPeriod, kpis, seloFonte } =
    viewModel;
  const temObras = kpis.totalObras > 0;

  const rodape = (
    <CardRodape
      {...sourceLineProps(seloFonte)}
      source={
        <LeiLink
          label={FONTES_OFICIAIS.obrasgov.nome}
          url={FONTES_OFICIAIS.obrasgov.url}
        />
      }
    />
  );

  return (
    <div className="space-y-8 pb-12">
      <PageHeader
        title="Obras"
        lede="Quantas obras da cidade estão andando, quais estão paradas e quanto devem custar, segundo o cadastro do governo federal."
      >
        <AvisoFonte selo={seloFonte} />
      </PageHeader>

      <ObrasResposta
        resposta={viewModel.resposta}
        ano={selectedYear}
        eyebrow={formatExercisePeriod(
          selectedYear,
          isCurrentYear,
          partialPeriod,
        )}
        rodape={rodape}
      />

      {temObras && (
        <>
          <ObrasParadas
            paralisadas={kpis.paralisadas}
            ano={selectedYear}
            busca={viewModel.filtros.busca}
            rodape={rodape}
          />

          <div className="space-y-4">
            <ObrasInteractiveSection viewModel={viewModel} />
            {rodape}
          </div>

          <ObrasValoresSection kpis={kpis} rodape={rodape} />

          <ParaFiscalizarSection description="Para cobrar quem cuida do cadastro das obras.">
            <SectionWithHeader
              id="obras-sem-vinculo"
              title="Notou obra sem contrato ou licitação vinculados?"
              summary="Entenda de onde vêm os dados e peça a regularização"
            >
              <ObrasCivicDisclaimer
                municipioNome={viewModel.municipioNome}
                municipioUf={viewModel.municipioUf}
              />
            </SectionWithHeader>
          </ParaFiscalizarSection>
        </>
      )}
    </div>
  );
}
