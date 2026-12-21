import { CardRodape, fmtDate } from "@transparencia/ui";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AvisoFonte, sourceLineProps } from "@/components/aviso-fonte";
import { EmendasMaioresSection } from "@/components/emendas/emendas-maiores-section";
import { EmendasPagoUniaoSection } from "@/components/emendas/emendas-pago-uniao-section";
import { EmendasParaFiscalizar } from "@/components/emendas/emendas-para-fiscalizar";
import { EmendasQuemRecebeuSection } from "@/components/emendas/emendas-quem-recebeu-section";
import { EmendasResposta } from "@/components/emendas/emendas-resposta";
import { LeiLink } from "@/components/lei-e-fonte";
import { formatExercisePeriod, PageHeader } from "@/components/page-header";
import {
  cidadeSemProvedorMunicipal,
  SecaoIndisponivel,
} from "@/components/secao-indisponivel";
import { FONTES_OFICIAIS } from "@/lib/constants/fontes-oficiais";
import { createPortalMetadata } from "@/lib/metadata";
import { parseLicitacoesContext } from "../licitacoes/loader";
import { loadEmendasFederaisData } from "./loader";
import { buildEmendasFederaisViewModel } from "./view-model";

export const dynamic = "force-dynamic";

interface EmendasPageProps {
  params: Promise<{ portalSlug: string }>;
  searchParams: Promise<{ ano?: string }>;
}

export async function generateMetadata({
  params,
}: EmendasPageProps): Promise<Metadata> {
  const { portalSlug } = await params;
  return createPortalMetadata("Emendas federais", portalSlug, {
    description:
      "Quanto dinheiro de emendas parlamentares federais chegou à cidade e para quem, segundo o Portal da Transparência da União.",
    path: "/emendas",
    keywords: ["emendas parlamentares", "emendas federais", "transferências"],
  });
}

/** Existe para qualquer cidade com emendas federais carregadas; sem nenhuma, volta para a página da cidade. */
export default async function EmendasPage({
  params,
  searchParams,
}: EmendasPageProps) {
  const { portalSlug } = await params;
  const titulo = "Emendas federais";
  const { selectedYear, isCurrentYear } = parseLicitacoesContext(
    await searchParams,
  );
  const dados = await loadEmendasFederaisData(portalSlug, selectedYear, {
    isCurrentYear,
  });
  // Falha da consulta principal: página neutra, sem 404.
  if (!dados.emendas || !dados.resposta) {
    return <SecaoIndisponivel portalSlug={portalSlug} titulo={titulo} />;
  }
  // Ano sem pagamento só vale a página se a cidade tem emendas em outros anos.
  if (dados.emendas.totais.quantidadeEmendas === 0) {
    const todosOsAnos = await loadEmendasFederaisData(portalSlug);
    if (!todosOsAnos.emendas?.totais.quantidadeEmendas) {
      redirect(`/${portalSlug}`);
    }
  }
  const semProvedor = await cidadeSemProvedorMunicipal(portalSlug);
  const viewModel = buildEmendasFederaisViewModel({
    ...dados,
    emendas: dados.emendas,
  });
  const { resposta } = dados;
  const { emendas, seloFonte } = viewModel;
  const rodape = (
    <CardRodape
      {...sourceLineProps(seloFonte)}
      source={
        <LeiLink
          label={FONTES_OFICIAIS.cguEmendas.nome}
          url={FONTES_OFICIAIS.cguEmendas.url}
        />
      }
      dataUntil={emendas.dataArquivo ? fmtDate(emendas.dataArquivo) : null}
    />
  );
  return (
    <div className="space-y-8 pb-10">
      <PageHeader
        title={titulo}
        lede={
          semProvedor
            ? "Quanto dinheiro de emendas federais chegou à cidade, e de quem foi a emenda. Esta cidade ainda não tem o portal da Prefeitura neste site: os dados vêm do Portal da Transparência da União."
            : "Quanto dinheiro de emendas federais chegou à cidade, e de quem foi a emenda, segundo o Portal da Transparência da União."
        }
      >
        <AvisoFonte selo={seloFonte} />
      </PageHeader>

      <EmendasResposta
        resposta={resposta}
        eyebrow={formatExercisePeriod(
          selectedYear,
          viewModel.isCurrentYear,
          viewModel.partialPeriod,
        )}
        avisoConferencia={emendas.avisoConferencia}
        rodape={rodape}
      />

      {!viewModel.semEmendas && (
        <>
          <EmendasMaioresSection
            maiores={viewModel.maiores}
            totalDeEmendas={emendas.totais.quantidadeEmendas}
            quantidadeRecebidaTexto={viewModel.quantidadeRecebidaTexto}
            rodape={rodape}
          />
          <EmendasQuemRecebeuSection
            entes={viewModel.entesMunicipais}
            rodape={rodape}
          />
          <EmendasPagoUniaoSection
            pagoEmenda={emendas.totais.pagoEmenda}
            semRecebido={viewModel.semRecebido}
            ano={viewModel.selectedYear}
            rodape={rodape}
          />
          <EmendasParaFiscalizar viewModel={viewModel} rodape={rodape} />
        </>
      )}
    </div>
  );
}
