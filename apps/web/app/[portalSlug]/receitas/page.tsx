import {
  CardRodape,
  fmtCompact,
  fmtDate,
  SectionHeader,
  ThresholdMeter,
} from "@transparencia/ui";
import { ArrowDown, ArrowUp } from "lucide-react";
import type { Metadata } from "next";
import { AvisoFonte, sourceLineProps } from "@/components/aviso-fonte";
import { CarrosChefeArrecadacao } from "@/components/carros-chefe-arrecadacao";
import { EmendasCard } from "@/components/emendas-card";
import { EmendasFederaisTable } from "@/components/emendas-federais-table";
import { EmendasSection } from "@/components/emendas-section";
import { LeiLink } from "@/components/lei-e-fonte";
import { formatExercisePeriod, PageHeader } from "@/components/page-header";
import { ParaFiscalizarSection } from "@/components/para-fiscalizar-section";
import { PrevistoVsArrecadadoOrigem } from "@/components/previsto-vs-arrecadado";
import { RadarAnomaliaCard } from "@/components/radar-anomalia-card";
import { secaoIndisponivelSemProvedor } from "@/components/secao-indisponivel";
import { SectionWithHeader } from "@/components/section-with-header";
import { FONTES_OFICIAIS } from "@/lib/constants/fontes-oficiais";
import { createSecaoMunicipalMetadata } from "@/lib/metadata";
import { loadReceitasData } from "./loader";
import { buildReceitasViewModel } from "./view-model";

export const dynamic = "force-dynamic";

interface ReceitasPageProps {
  params: Promise<{ portalSlug: string }>;
  searchParams: Promise<{ ano?: string; entidades?: string }>;
}

export async function generateMetadata({
  params,
}: ReceitasPageProps): Promise<Metadata> {
  const { portalSlug } = await params;
  return createSecaoMunicipalMetadata("Receitas", portalSlug, {
    description:
      "Consulta detalhada das fontes de receita municipal, arrecadação prevista vs. realizada, receitas extra-orçamentárias e repasses de emendas.",
    path: "/receitas",
    keywords: [
      "receitas municipais",
      "arrecadação",
      "fontes de receita",
      "receitas extra-orçamentárias",
      "emendas parlamentares",
      "impostos municipais",
    ],
  });
}

export default async function ReceitasPage({
  params,
  searchParams,
}: ReceitasPageProps) {
  const { portalSlug } = await params;
  const resolvedSearchParams = await searchParams;
  const secaoIndisponivel = await secaoIndisponivelSemProvedor(
    portalSlug,
    "Receitas",
    "o dinheiro que entra nos cofres da Prefeitura",
  );
  if (secaoIndisponivel) return secaoIndisponivel;
  const rawData = await loadReceitasData(portalSlug, resolvedSearchParams);
  const viewModel = buildReceitasViewModel(rawData);

  const {
    selectedYear,
    isCurrentYear,
    partialPeriod,
    rec,
    totalArr,
    resposta,
    origensData,
    entradasForaOrcamento,
    emendasFederais,
    emendasReceitas,
    emendasCadastro,
    emendasEstaduais,
    comparacaoReceitaEstadual,
    fontesEmendas,
    comparacaoArrecadacao,
    cardDependencia,
    seloFonte,
  } = viewModel;

  const temEmendasCadastradas =
    emendasCadastro.lista.length > 0 ||
    emendasEstaduais.situacao === "com_emendas";
  const resumoEmendasCadastradas = `${emendasCadastro.lista.length} ${emendasCadastro.lista.length === 1 ? "emenda" : "emendas"} · ${fmtCompact(emendasCadastro.totalAutorizado)} programados${emendasEstaduais.emendas.length > 0 ? ` · ${emendasEstaduais.emendas.length} do Estado` : ""}`;

  const rodape = <CardRodape {...sourceLineProps(seloFonte)} />;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={formatExercisePeriod(
          selectedYear,
          isCurrentYear,
          partialPeriod,
        )}
        title="Receitas"
        lede="Quanto dinheiro entrou nos cofres da Prefeitura e de onde ele veio, comparado com o que estava previsto na Lei Orçamentária Anual (LOA)."
      >
        <AvisoFonte selo={seloFonte} />
      </PageHeader>

      <section className="space-y-4" data-testid="receitas-destaque">
        <SectionHeader title={resposta.pergunta} />
        <div className="space-y-2">
          <p className="stat-value-lg text-brand-text">{resposta.totalTexto}</p>
          <p className="caption space-y-0.5">
            <span className="block">{resposta.periodo}</span>
            {comparacaoArrecadacao && (
              <span className="flex items-center gap-1">
                {comparacaoArrecadacao.direcao === "alta" && (
                  <ArrowUp
                    className="h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                )}
                {comparacaoArrecadacao.direcao === "queda" && (
                  <ArrowDown
                    className="h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                )}
                {comparacaoArrecadacao.texto}
              </span>
            )}
          </p>
        </div>

        {resposta.temPrevisao && (
          <div className="space-y-2">
            <p className="flex flex-wrap items-baseline justify-between gap-x-4 text-sm font-semibold tabular-nums">
              <span>Já arrecadado: {resposta.percentualTexto} do previsto</span>
              <span>Previsto para o ano: {resposta.previstoTexto}</span>
            </p>
            <ThresholdMeter
              value={resposta.larguraBarra}
              label="Quanto da previsão já foi arrecadado"
              valueText={`${resposta.percentualTexto} da previsão arrecadados`}
            />
          </div>
        )}
        <p className="caption">{resposta.contexto}</p>
        {rodape}
      </section>

      <SectionWithHeader
        id="origem-do-dinheiro"
        title="De onde veio o dinheiro?"
        description="A barra inteira é o valor previsto. A parte colorida é o que já entrou. Todas usam a mesma escala, então dá para comparar."
      >
        <PrevistoVsArrecadadoOrigem items={origensData} />
        <p className="caption" data-testid="nota-receita-propria">
          Receita própria é estimativa do portal: o total arrecadado menos os
          repasses da União e do Estado. Não é um número informado pela
          Prefeitura.
        </p>
        {rodape}
      </SectionWithHeader>

      <div className="space-y-4">
        <CarrosChefeArrecadacao
          fpm={rec.fpmArrecadado || 0}
          icms={rec.icmsArrecadado || 0}
          issIptu={rec.issIptuArrecadado || 0}
          totalArrecadado={totalArr}
        />
        {rodape}
      </div>

      <SectionWithHeader
        id="emendas-parlamentares"
        title="Quanto veio de emendas parlamentares?"
      >
        {emendasReceitas && <EmendasCard emendas={emendasReceitas} />}
        {emendasFederais && (
          <p className="text-sm">
            <a href="#emendas-federais-receitas" className="underline">
              Ver emendas, uma a uma
            </a>
          </p>
        )}
        {rodape}
      </SectionWithHeader>

      {cardDependencia && (
        <SectionWithHeader
          id="dependencia-de-repasses"
          title="A Prefeitura depende de repasses de outros governos?"
        >
          <RadarAnomaliaCard
            card={cardDependencia}
            funnelSource="receitas_anomalia"
          />
          {rodape}
        </SectionWithHeader>
      )}

      {(entradasForaOrcamento || emendasFederais || temEmendasCadastradas) && (
        <ParaFiscalizarSection description="Para conferir caso a caso: as emendas federais recebidas e o dinheiro que passou pelo caixa sem ser da Prefeitura.">
          {emendasFederais && (
            <SectionWithHeader
              id="emendas-federais-receitas"
              title={`Que emendas federais chegaram à cidade em ${selectedYear}?`}
              summary={`${emendasFederais.emendas.totais.quantidadeEmendas} ${emendasFederais.emendas.totais.quantidadeEmendas === 1 ? "emenda" : "emendas"} · ${fmtCompact(emendasFederais.emendas.totais.recebidoFavorecido)} recebidos pela Prefeitura e pelos fundos`}
            >
              <EmendasFederaisTable
                emendas={emendasFederais.linhas}
                rotuloRecebido={
                  emendasFederais.emendas.rotulos.recebidoFavorecido
                }
                rotuloPago={emendasFederais.emendas.rotulos.pagoEmenda}
                rotuloNaoInformado={
                  emendasFederais.emendas.rotulos.naoInformadoPorMunicipio
                }
              />
              <p className="caption">
                A tabela mostra só emendas federais, segundo o Portal da
                Transparência da União. As emendas estaduais ficam de fora: o
                valor mostrado acima junta federais e estaduais.
              </p>
              <CardRodape
                source={
                  <LeiLink
                    label={FONTES_OFICIAIS.cguEmendas.nome}
                    url={FONTES_OFICIAIS.cguEmendas.url}
                  />
                }
                dataUntil={
                  emendasFederais.emendas.dataArquivo
                    ? fmtDate(emendasFederais.emendas.dataArquivo)
                    : null
                }
              />
            </SectionWithHeader>
          )}
          {temEmendasCadastradas && (
            <EmendasSection
              id="emendas-cadastradas-receitas"
              resumo={resumoEmendasCadastradas}
              ano={selectedYear}
              emendasStats={emendasCadastro}
              portalSlug={portalSlug}
              titulo="Emendas cadastradas pela Prefeitura"
              descricao="Quais emendas parlamentares a Prefeitura registrou, de qualquer área? São valores programados: podem ainda não ter chegado ao caixa."
              emendasEstaduais={emendasEstaduais}
              comparacaoReceitaEstadual={comparacaoReceitaEstadual}
              fontes={fontesEmendas}
              tamanhoPagina={10}
              semConferenciaNaReceita
            />
          )}
          {entradasForaOrcamento && (
            <SectionWithHeader
              id="entradas-fora-do-orcamento"
              title="Que dinheiro passou pelo caixa sem ser da Prefeitura?"
              summary={`${fmtCompact(entradasForaOrcamento.arrecadado)} que passaram pelo caixa, com a origem de cada parte`}
            >
              <PrevistoVsArrecadadoOrigem items={[entradasForaOrcamento]} />
              {rodape}
            </SectionWithHeader>
          )}
        </ParaFiscalizarSection>
      )}
    </div>
  );
}
