import {
  getAnosComSiope,
  getEmendasEstaduais,
  getFontesEmendas,
  resumirFiscalizacaoEducacao,
} from "@transparencia/db";
import {
  CardRodape,
  fmtCompact,
  fmtPercent,
  Indicator,
  IndicatorPanel,
  SectionHeader,
} from "@transparencia/ui";
import type { Metadata } from "next";
import { buildFornecedoresLinhas } from "@/app/[portalSlug]/despesas/view-model";
import { buildEmendasFederaisViewModel } from "@/app/[portalSlug]/emendas/view-model";
import { buildEducacaoResumoCard } from "@/app/[portalSlug]/view-model";
import { respostaDoAnoSemProvedor } from "@/components/ano-da-secao-sem-provedor";
import { AvisoFonte, sourceLineProps } from "@/components/aviso-fonte";
import { DespesasFornecedoresSection } from "@/components/despesas-fornecedores-section";
import { EducacaoAprendizadoSection } from "@/components/educacao/educacao-aprendizado-section";
import { EducacaoContratosSection } from "@/components/educacao/educacao-contratos-section";
import { DestaqueMinimo } from "@/components/educacao/educacao-destaques";
import { EducacaoIndicadoresApoio } from "@/components/educacao/educacao-indicadores-apoio";
import { EducacaoMemoriaCalculo } from "@/components/educacao/educacao-memoria-calculo";
import { EducacaoOrigemRecursosSection } from "@/components/educacao/educacao-origem-recursos-section";
import { EducacaoResposta } from "@/components/educacao/educacao-resposta";
import { FONTE_SIOPE } from "@/components/educacao/educacao-textos";
import { EmendasSection } from "@/components/emendas-section";
import { EvolucaoAnual } from "@/components/evolucao-anual";
import { FiscalizacaoFederalArea } from "@/components/fiscalizacao-federal-area";
import { LeiLink, type LeiLinkProps } from "@/components/lei-e-fonte";
import { formatExercisePeriod, PageHeader } from "@/components/page-header";
import { ParaFiscalizarSection } from "@/components/para-fiscalizar-section";
import { cidadeSemProvedorMunicipal } from "@/components/secao-indisponivel";
import { SectionWithHeader } from "@/components/section-with-header";
import { TEXTOS_SEM_DADO_NO_ANO } from "@/lib/ano-padrao-secao";
import { FONTES_OFICIAIS } from "@/lib/constants/fontes-oficiais";
import {
  perguntaDaSerie,
  pickTense,
  tituloDoExercicio,
} from "@/lib/escopo-bloco";
import { createPortalMetadata } from "@/lib/metadata";
import { respostaEducacao } from "@/lib/situacao-cidade";
import { loadEducacaoData } from "./loader";
import { buildEducacaoViewModel } from "./view-model";

export const dynamic = "force-dynamic";

const leiDoMinimo = (minimo: {
  baseLegal: string | null;
  urlBaseLegal: string | null;
}): LeiLinkProps[] =>
  minimo.baseLegal && minimo.urlBaseLegal
    ? [{ label: minimo.baseLegal, url: minimo.urlBaseLegal }]
    : [];

interface EducacaoPageProps {
  params: Promise<{ portalSlug: string }>;
  searchParams: Promise<{
    ano?: string;
    etapa?: string;
    contratoNumero?: string;
    busca?: string;
    categoria?: string;
  }>;
}

export async function generateMetadata({
  params,
}: EducacaoPageProps): Promise<Metadata> {
  const { portalSlug } = await params;
  return createPortalMetadata("Educação Básica", portalSlug, {
    description:
      "A Prefeitura aplica o mínimo exigido em educação, quanto investe por aluno e se as crianças estão aprendendo (IDEB), com a origem do dinheiro e quem recebe.",
    path: "/educacao",
    keywords: [
      "educação",
      "IDEB",
      "SAEB",
      "merenda escolar PNAE",
      "transporte escolar PNATE",
    ],
  });
}

export default async function EducacaoPage({
  params,
  searchParams,
}: EducacaoPageProps) {
  const { portalSlug } = await params;
  const resolvedSearchParams = await searchParams;
  if (await cidadeSemProvedorMunicipal(portalSlug)) {
    const resposta = respostaDoAnoSemProvedor({
      portalSlug,
      anos: await getAnosComSiope(portalSlug).catch(() => []),
      anoPedido: resolvedSearchParams.ano,
      outrosParametros: resolvedSearchParams,
      caminho: "educacao",
      titulo: "Educação",
      mensagem: TEXTOS_SEM_DADO_NO_ANO.educacao,
    });
    if (resposta) return resposta;
  }

  const rawData = await loadEducacaoData(portalSlug, resolvedSearchParams);
  const viewModel = buildEducacaoViewModel(rawData);
  const {
    selectedYear,
    isCurrentYear,
    partialPeriod,
    execucao,
    emendas,
    contratos,
  } = viewModel;
  const emendasEstaduais = await getEmendasEstaduais(
    portalSlug,
    selectedYear,
    "educacao",
  );
  const fontesEmendas = await getFontesEmendas(
    portalSlug,
    selectedYear,
    emendasEstaduais,
  );

  const emendasFederais = rawData.fiscalizacaoFederal?.emendas
    ? buildEmendasFederaisViewModel({
        portalSlug,
        selectedYear,
        emendas: rawData.fiscalizacaoFederal.emendas,
        favorecidos: rawData.fiscalizacaoFederal.favorecidos,
      })
    : null;

  const fornecedoresLinhas = buildFornecedoresLinhas(
    viewModel.topFornecedores,
    execucao.pagoSemPessoal,
  );
  const valorPagoTopFornecedores = fornecedoresLinhas.reduce(
    (total, fornecedor) => total + fornecedor.valorPago,
    0,
  );
  const concentracaoTopFornecedores = fornecedoresLinhas.reduce(
    (total, fornecedor) => total + fornecedor.percentualTotalPago,
    0,
  );

  const resumo = resumirFiscalizacaoEducacao({
    emendas,
    contratos,
    topFornecedores: viewModel.topFornecedores,
  });
  const pluralizar = (quantidade: number, singular: string, plural: string) =>
    `${quantidade} ${quantidade === 1 ? singular : plural}`;
  const resumoEmendas = `${pluralizar(resumo.emendas.quantidade, "emenda", "emendas")} · ${fmtCompact(resumo.emendas.totalAutorizado)} autorizados${emendasEstaduais.emendas.length > 0 ? ` · ${emendasEstaduais.emendas.length} do Estado` : ""}`;
  const resumoCategorias =
    resumo.contratos.quantidade > 0
      ? `${pluralizar(resumo.contratos.quantidade, "contrato vigente", "contratos vigentes")} em ${pluralizar(resumo.contratos.quantidadeCategorias, "tipo de gasto", "tipos de gasto")} · ${fmtCompact(resumo.contratos.valorTotalContratos)} contratados`
      : "Nenhum contrato vigente";
  const resumoContratos = `${pluralizar(resumo.contratos.quantidade, "contrato", "contratos")} · ${fmtCompact(resumo.contratos.valorTotalContratos)} contratados, sem contar acréscimos`;
  const resumoFornecedores = `${pluralizar(resumo.fornecedores.quantidade, "fornecedor", "maiores fornecedores")} · ${fmtCompact(resumo.fornecedores.totalPago)} pagos`;

  const resposta = respostaEducacao({
    educacaoResumo: buildEducacaoResumoCard(rawData.resumo, selectedYear),
    minimoEducacao: rawData.siope?.minimos.mde ?? null,
    ano: selectedYear,
    isCurrentYear,
  });
  const { seloFonte, minimosLegais } = viewModel;
  const rodape = <CardRodape {...sourceLineProps(seloFonte)} />;
  const rodapeSiope = (
    <CardRodape
      laws={[
        ...leiDoMinimo(minimosLegais.mde),
        ...leiDoMinimo(minimosLegais.fundebProfissionais),
      ]}
      source={<LeiLink label={FONTE_SIOPE} url={FONTES_OFICIAIS.siope.url} />}
    />
  );
  const anosDaSerie = viewModel.serieAnual.map((ponto) => ponto.ano);

  return (
    <div className="space-y-8 pb-12">
      <PageHeader
        title="Educação"
        lede="Quanto a Prefeitura investe em educação, se cumpre o mínimo exigido por lei e se as crianças estão aprendendo."
      >
        <AvisoFonte selo={seloFonte} />
      </PageHeader>

      <EducacaoResposta
        resposta={resposta}
        eyebrow={formatExercisePeriod(
          selectedYear,
          isCurrentYear,
          partialPeriod,
        )}
      />

      <EducacaoAprendizadoSection
        aprendizado={viewModel.aprendizado}
        historico={viewModel.historico}
        initialEtapa={viewModel.selectedEtapa}
      />

      <section
        id="minimo-educacao"
        aria-label="Mínimos exigidos em educação"
        data-testid="educacao-resumo-destaque"
        className="space-y-4"
      >
        <SectionHeader
          title="A Prefeitura aplica o mínimo exigido em educação?"
          description="A Constituição manda aplicar um mínimo da receita de impostos em ensino e destinar parte do Fundeb aos salários dos profissionais da educação. O mínimo é medido sobre o que a Prefeitura aplica, não sobre o que recebe."
        />
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          <DestaqueMinimo view={minimosLegais} kind="mde" />
          <DestaqueMinimo view={minimosLegais} kind="fundebProfissionais" />
        </div>
        {rodapeSiope}
      </section>

      <section id="valor-por-aluno" className="space-y-4">
        <SectionHeader
          title="Quanto a Prefeitura investe por aluno?"
          description="Valores em reais da época, sem correção pela inflação."
        />
        <EducacaoIndicadoresApoio
          valorPorAluno={viewModel.valorPorAluno}
          alunosRede={viewModel.alunosRede ?? null}
        />
        {rodapeSiope}
      </section>

      {viewModel.origemRecursos && (
        <EducacaoOrigemRecursosSection
          origemRecursos={viewModel.origemRecursos}
        />
      )}

      {!rawData.semPortalMunicipal && (
        <section id="evolucao-educacao" className="space-y-6">
          <SectionHeader
            title={perguntaDaSerie(
              "Quanto a Prefeitura reservou e pagou em educação a cada ano",
              anosDaSerie,
            )}
            description="Reservado e pago em educação, ano a ano. A diferença é o que ainda não saiu do caixa."
          />
          <EvolucaoAnual
            data={viewModel.serieAnual}
            selectedYear={selectedYear}
            partialYear={isCurrentYear ? selectedYear : undefined}
            mensagemVazia="Sem execução da educação registrada para comparar os anos."
          />
          <EducacaoMemoriaCalculo
            ano={selectedYear}
            isCurrentYear={isCurrentYear}
            partialPeriod={partialPeriod}
            execucao={execucao}
            portalUrl={viewModel.portalUrl}
          />
          {rodape}
        </section>
      )}

      {rawData.semPortalMunicipal ? (
        <FiscalizacaoFederalArea
          area="educação"
          selectedYear={selectedYear}
          emendas={emendasFederais}
        />
      ) : (
        <ParaFiscalizarSection
          description={`Para conferir ${emendas.lista.length > 0 ? "emenda por emenda, " : ""}contrato por contrato e fornecedor por fornecedor.`}
        >
          {(emendas.lista.length > 0 ||
            emendasEstaduais.situacao === "com_emendas") && (
            <EmendasSection
              id="emendas-educacao"
              resumo={resumoEmendas}
              ano={selectedYear}
              emendasStats={emendas}
              portalSlug={viewModel.portalSlug}
              titulo="Quais emendas chegaram para a educação"
              tituloEhPergunta
              descricao="Recursos que deputados e senadores destinaram à educação do município."
              emendasEstaduais={emendasEstaduais}
              fontes={fontesEmendas}
            />
          )}

          <EducacaoContratosSection
            contratos={contratos}
            totaisPorCategoria={viewModel.contratosResumo.totaisPorCategoria}
            initialContratoNumero={resolvedSearchParams.contratoNumero}
            resumoCategorias={resumoCategorias}
            resumoContratos={resumoContratos}
            portalSlug={viewModel.portalSlug}
            ano={selectedYear}
            isCurrentYear={isCurrentYear}
          />

          <SectionWithHeader
            id="fornecedores-educacao"
            title={`${tituloDoExercicio(
              pickTense(
                isCurrentYear,
                "Quem recebe o dinheiro da educação",
                "Quem recebeu o dinheiro da educação",
              ),
              selectedYear,
            )}?`}
            summary={
              fornecedoresLinhas.length > 0
                ? resumoFornecedores
                : "Sem pagamentos a fornecedores registrados"
            }
          >
            {fornecedoresLinhas.length > 0 ? (
              <>
                <IndicatorPanel columns={2}>
                  <Indicator
                    label={`Parte do total pago que foi para os ${fornecedoresLinhas.length} maiores fornecedores`}
                    value={fmtPercent(concentracaoTopFornecedores)}
                    note={`do que a Prefeitura pagou em educação em ${selectedYear}, sem contar salários`}
                  />
                  <Indicator
                    label={`Pago aos ${fornecedoresLinhas.length} maiores fornecedores`}
                    value={fmtCompact(valorPagoTopFornecedores)}
                    note={`de ${fmtCompact(execucao.pagoSemPessoal)} pagos em educação, sem contar salários`}
                  />
                </IndicatorPanel>
                <DespesasFornecedoresSection
                  fornecedores={fornecedoresLinhas}
                  portalSlug={portalSlug}
                  ano={selectedYear}
                  nota={null}
                />
              </>
            ) : (
              <p className="border-line text-mute border-y py-4">
                Sem pagamentos a fornecedores registrados para a educação em{" "}
                {selectedYear}.
              </p>
            )}
          </SectionWithHeader>
        </ParaFiscalizarSection>
      )}
    </div>
  );
}
