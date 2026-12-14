import { CardRodape, LeiLink } from "@transparencia/ui";
import type { Metadata } from "next";
import { AvisoFonte, sourceLineProps } from "@/components/aviso-fonte";
import { FarmaciaDireitoRemedios } from "@/components/farmacia/farmacia-direito-remedios";
import { FarmaciaIndicadores } from "@/components/farmacia/farmacia-indicadores";
import { FarmaciaIndiceAz } from "@/components/farmacia/farmacia-indice-az";
import { FarmaciaResposta } from "@/components/farmacia/farmacia-resposta";
import { FarmaciaResultados } from "@/components/farmacia/farmacia-resultados";
import { FarmaciaSentinelas } from "@/components/farmacia/farmacia-sentinelas";
import { FarmaciaSusSentinelaBanner } from "@/components/farmacia/farmacia-sus-sentinela-banner";
import { PageHeader } from "@/components/page-header";
import { ParaFiscalizarSection } from "@/components/para-fiscalizar-section";
import { SectionWithHeader } from "@/components/section-with-header";
import { ShowYourWorkButton } from "@/components/show-your-work-button";
import { FONTES_OFICIAIS } from "@/lib/constants/fontes-oficiais";
import { createPortalMetadata } from "@/lib/metadata";
import { type FarmaciaSearchParams, loadFarmaciaData } from "./loader";
import {
  buildFarmaciaViewModel,
  ID_SECAO_INDICE,
  LEI_FARMACIA_SUS_URL,
  LEI_ORGANICA_SAUDE_URL,
} from "./view-model";

export const dynamic = "force-dynamic";

interface FarmaciaPageProps {
  params: Promise<{ portalSlug: string }>;
  searchParams: Promise<FarmaciaSearchParams & { ano?: string | string[] }>;
}

export async function generateMetadata({
  params,
}: FarmaciaPageProps): Promise<Metadata> {
  const { portalSlug } = await params;
  return createPortalMetadata("Farmácia SUS", portalSlug, {
    description:
      "Veja em quais unidades de saúde da cidade o remédio aparece na lista de estoque enviada ao Ministério da Saúde. A Lei 14.654/2023 prevê a divulgação do estoque dos medicamentos.",
    path: "/farmacia",
    keywords: [
      "farmácia SUS",
      "estoque de medicamentos",
      "remédios no posto de saúde",
      "Lei 14.654/2023",
    ],
  });
}

const primeiroValor = (valor: string | string[] | undefined): string =>
  (Array.isArray(valor) ? valor[0] : valor) ?? "";

export default async function FarmaciaPage({
  params,
  searchParams,
}: FarmaciaPageProps) {
  const { portalSlug } = await params;
  const { ano, ...buscaParams } = await searchParams;
  const rawData = await loadFarmaciaData(portalSlug, buscaParams);
  const viewModel = buildFarmaciaViewModel(rawData);
  const conforme = viewModel.status === "conforme";

  // A lista de estoque é a de hoje: com o seletor em outro ano, a Resposta avisa.
  const anoSelecionado = Number.parseInt(primeiroValor(ano), 10);
  const notaPeriodo =
    Number.isFinite(anoSelecionado) &&
    anoSelecionado !== new Date().getFullYear()
      ? `Situação atual, não de ${anoSelecionado}.`
      : null;

  const planilha = (
    <ShowYourWorkButton
      portalSlug={portalSlug}
      tipo="estoque_farmacia"
      variante="link"
      rotulo="Baixar a lista de estoque (planilha CSV)"
    />
  );
  const rodape = (
    <CardRodape
      {...sourceLineProps(viewModel.seloFonte)}
      source={
        <LeiLink
          label={FONTES_OFICIAIS.bnafar.nome}
          url={FONTES_OFICIAIS.bnafar.url}
        />
      }
      action={conforme ? planilha : undefined}
      stackOnMobile
    />
  );
  // Sem unidade e sem remédio vencido, a Resposta já diz "Nenhuma": o bloco não repete.
  const temResultados =
    viewModel.unidades.length > 0 ||
    viewModel.medicamentosSemLoteValido.length > 0;
  const temParaFiscalizar =
    conforme &&
    (viewModel.indiceAz !== null || viewModel.indicadoresLotes.length > 0);

  return (
    <div className="space-y-8 pb-12">
      <PageHeader
        title="Farmácia SUS"
        lede="Veja em quais unidades de saúde da cidade o remédio aparece na lista de estoque enviada ao Ministério da Saúde."
      >
        <AvisoFonte selo={viewModel.seloFonte} />
      </PageHeader>

      <FarmaciaResposta
        resposta={viewModel.resposta}
        busca={viewModel.busca}
        action={viewModel.formAction}
        exemplos={viewModel.exemplos}
        hrefIndice={`${viewModel.formAction}#${ID_SECAO_INDICE}`}
        notaPeriodo={notaPeriodo}
        rodape={rodape}
      />

      {viewModel.status === "apagao" && (
        <FarmaciaSusSentinelaBanner
          leiUrl={LEI_FARMACIA_SUS_URL}
          leiOrganicaUrl={LEI_ORGANICA_SAUDE_URL}
          dataPosicaoMaisRecente={viewModel.dataPosicaoMaisRecente}
          requerimento={viewModel.requerimento}
          textoWhatsApp={viewModel.textoWhatsApp}
        />
      )}

      {conforme && viewModel.hasBusca && temResultados && (
        <FarmaciaResultados
          busca={viewModel.busca}
          resumo={viewModel.resumoBusca}
          unidades={viewModel.unidades}
          remedios={viewModel.remedios}
          semLoteValido={viewModel.medicamentosSemLoteValido}
          marcadores={viewModel.mapMarkers}
        />
      )}

      {conforme && (
        <FarmaciaSentinelas
          essenciais={viewModel.essenciais}
          categorias={viewModel.categoriasEssenciais}
          totalUnidadesAtivas={viewModel.totalUnidadesAtivas}
          resumo={
            <FarmaciaIndicadores
              indicadores={viewModel.indicadoresEssenciais}
            />
          }
        />
      )}

      {!viewModel.foraDaBaseNacional &&
        viewModel.status !== "sem_unidade_municipal" && (
          <FarmaciaDireitoRemedios />
        )}

      {temParaFiscalizar && (
        <ParaFiscalizarSection description="Para conferir a lista de estoque remédio por remédio.">
          {viewModel.indiceAz && (
            <SectionWithHeader
              id={ID_SECAO_INDICE}
              title="Quais remédios estão na lista, de A a Z?"
              summary="Índice de todos os remédios da lista, por letra"
            >
              <FarmaciaIndiceAz
                indice={viewModel.indiceAz}
                idSecao="indice-az"
              />
            </SectionWithHeader>
          )}
          {viewModel.indicadoresLotes.length > 0 && (
            <SectionWithHeader
              id="lotes-a-vencer"
              title="Há remédios com a validade perto do fim?"
              summary="Lotes que vencem nos próximos dias, segundo a lista"
            >
              <FarmaciaIndicadores indicadores={viewModel.indicadoresLotes} />
            </SectionWithHeader>
          )}
          <SectionWithHeader
            id="planilha-estoque"
            title="Posso baixar a lista de estoque inteira?"
            summary="Planilha com lote, quantidade informada e validade"
          >
            <div className="space-y-2">
              <p>
                A planilha traz o que cada unidade informou na lista mais
                recente, com lote, quantidade informada e validade quando
                existe. Se um remédio não aparece, isso não prova que faltou: a
                unidade pode não ter informado.
              </p>
              {planilha}
            </div>
          </SectionWithHeader>
        </ParaFiscalizarSection>
      )}
    </div>
  );
}
