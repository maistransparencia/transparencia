import { AlertBox, CardRodape } from "@transparencia/ui";
import type { Metadata } from "next";
import Link from "next/link";
import { AvisoFonte, sourceLineProps } from "@/components/aviso-fonte";
import { formatExercisePeriod, PageHeader } from "@/components/page-header";
import { ParaFiscalizarSection } from "@/components/para-fiscalizar-section";
import { RadarAvisosLista } from "@/components/radar-avisos-lista";
import { RadarResposta } from "@/components/radar-resposta";
import { SectionWithHeader } from "@/components/section-with-header";
import { createPortalMetadata } from "@/lib/metadata";
import { loadRadarData, type RadarSearchParams } from "./loader";
import { buildRadarViewModel } from "./view-model";

export const dynamic = "force-dynamic";

interface RadarPageProps {
  params: Promise<{ portalSlug: string }>;
  searchParams: Promise<RadarSearchParams>;
}

export async function generateMetadata({
  params,
}: RadarPageProps): Promise<Metadata> {
  const { portalSlug } = await params;
  return createPortalMetadata("Radar Cívico", portalSlug, {
    description:
      "Avisos sobre valores que fugiram do padrão da própria cidade nas contas da Prefeitura. Cada aviso é um indício para conferir, não uma acusação.",
    path: "/radar",
    keywords: [
      "radar cívico",
      "avisos das contas públicas",
      "gastos públicos",
      "controle social",
    ],
  });
}

export default async function RadarPage({
  params,
  searchParams,
}: RadarPageProps) {
  const { portalSlug } = await params;
  const rawData = await loadRadarData(portalSlug, await searchParams);
  const viewModel = buildRadarViewModel(rawData);
  const {
    portalName,
    selectedYear,
    isCurrentYear,
    partialPeriod,
    seloFonte,
    resposta,
    cards,
    anosAnteriores,
    semDadosMunicipais,
    totalTemasMonitorados,
  } = viewModel;

  const eyebrow = formatExercisePeriod(
    selectedYear,
    isCurrentYear,
    partialPeriod,
  );

  if (semDadosMunicipais) {
    return (
      <div className="space-y-8 pb-12">
        <PageHeader
          title="Radar Cívico"
          lede={`O que merece um olhar mais atento nas contas de ${portalName}? Cada aviso é um indício para você conferir, não uma acusação.`}
        />
        <AlertBox type="info" title="Ainda não analisamos esta cidade">
          O Radar usa dados da própria Prefeitura, que ainda não estão neste
          site. Por isso não dá para dizer se há ou não avisos. Veja o que já
          temos de {portalName}:{" "}
          <Link href={`/${portalSlug}/saude`}>Saúde</Link>,{" "}
          <Link href={`/${portalSlug}/educacao`}>Educação</Link> e{" "}
          <Link href={`/${portalSlug}/licitacoes`}>Licitações</Link>.
        </AlertBox>
      </div>
    );
  }

  const rodape = (
    <CardRodape
      {...sourceLineProps(seloFonte)}
      source={
        seloFonte
          ? `Radar Cívico: comparação com o histórico da cidade. ${seloFonte.descricao}`
          : "Radar Cívico: comparação com o histórico da cidade"
      }
    />
  );

  return (
    <div className="space-y-8 pb-12">
      <PageHeader
        title="Radar Cívico"
        lede={`Valores das contas de ${portalName} que fugiram do padrão da própria cidade. Cada aviso é um indício para você conferir, não uma acusação.`}
      >
        <AvisoFonte selo={seloFonte} />
      </PageHeader>

      <RadarResposta resposta={resposta} eyebrow={eyebrow} rodape={rodape} />

      {cards.length > 0 && (
        <SectionWithHeader
          id="avisos-do-ano"
          title={`Quais avisos apareceram em ${selectedYear}?`}
          description="Abra um aviso para ver os dados oficiais. Em “Ver detalhes” estão os números e a base legal."
        >
          <RadarAvisosLista cards={cards} origem="radar_pagina" />
        </SectionWithHeader>
      )}

      <ParaFiscalizarSection description="Avisos de outros anos e como o Radar decide avisar.">
        {anosAnteriores.map((anterior) => (
          <SectionWithHeader
            key={anterior.ano}
            id={`ano-${anterior.ano}`}
            title={`Quais avisos apareceram em ${anterior.ano}?`}
            summary={anterior.resumo}
          >
            <RadarAvisosLista cards={anterior.cards} origem="radar_historico" />
          </SectionWithHeader>
        ))}
        <SectionWithHeader
          id="como-o-radar-decide"
          title="Como o Radar decide avisar?"
          summary={`Compara a cidade com o próprio histórico em ${totalTemasMonitorados} temas`}
        >
          <div className="space-y-2">
            <p>
              O Radar compara cada tema das contas da Prefeitura com o que a
              própria cidade registrou nos anos anteriores. Quando um valor foge
              desse padrão, ele vira um aviso.
            </p>
            <p>
              Um aviso é um indício para conferir, não uma acusação: há motivos
              normais para um valor mudar. Alguns avisos usam um limite fixo. O
              aviso diz qual é e se ele vem da lei ou é um critério do próprio
              Radar.
            </p>
            <p>
              Mais avisos não quer dizer gestão pior, e nenhum aviso não prova
              que as contas estão corretas.
            </p>
          </div>
        </SectionWithHeader>
      </ParaFiscalizarSection>
    </div>
  );
}
