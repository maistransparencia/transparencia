import { fmtNumber } from "@transparencia/ui";
import { ComprasMaioresSection } from "@/components/compras-pncp/compras-maiores-section";
import { ComprasPncpLista } from "@/components/compras-pncp/compras-pncp-lista";
import { ComprasResposta } from "@/components/compras-pncp/compras-resposta";
import { ComprasPncpErro } from "@/components/compras-pncp-erro";
import { ContratosTceSection } from "@/components/contratos-tce-section";
import { LicitacoesTempoNaPagina } from "@/components/licitacoes-tempo-na-pagina";
import { PageHeader } from "@/components/page-header";
import { ParaFiscalizarSection } from "@/components/para-fiscalizar-section";
import { SectionWithHeader } from "@/components/section-with-header";
import type { ContratosTceViewModel } from "./view-model-tce";

export interface ContratosTcePageProps {
  viewModel: ContratosTceViewModel;
}

/** `/licitacoes` de cidade sem provedor municipal: compras do ComprasGov e contratos do Tribunal de Contas, sem os marts municipais. */
export function ContratosTcePage({ viewModel }: ContratosTcePageProps) {
  const { pncp, resposta, comprasPncp } = viewModel;
  const temCompras = pncp !== null && !viewModel.semComprasPncp;
  const totalNaTabela = comprasPncp.length;
  return (
    <div className="space-y-8 pb-10">
      <LicitacoesTempoNaPagina />
      <PageHeader
        title="Licitações e contratos"
        lede="Esta cidade ainda não tem o portal da Prefeitura neste site. Aqui estão as compras publicadas no ComprasGov, o sistema de compras do governo federal, e os contratos declarados ao Tribunal de Contas do Estado."
      />
      {pncp === null || resposta === null ? (
        <ComprasPncpErro />
      ) : (
        <ComprasResposta
          resposta={resposta}
          pncp={pncp}
          selectedYear={viewModel.selectedYear}
          portalSlug={viewModel.portalSlug}
          ultimoAnoComCompras={viewModel.ultimoAnoComComprasPncp}
          primeiroAno={viewModel.primeiroAnoPncp}
        />
      )}
      {pncp !== null && viewModel.compraNaoEncontrada && !temCompras && (
        <p role="status" className="caption">
          Compra não encontrada. O link pode estar desatualizado.
        </p>
      )}
      {pncp !== null && temCompras && viewModel.maiores.length > 0 && (
        <ComprasMaioresSection
          maiores={viewModel.maiores}
          maioresSemValor={viewModel.maioresSemValor}
          somenteComprasgov={pncp.coberturaCompras === "somente_comprasgov"}
          totalNaTabela={totalNaTabela}
          compraEmDestaque={viewModel.compraEmDestaque}
          compraNaoEncontrada={viewModel.compraNaoEncontrada}
        />
      )}
      <ContratosTceSection viewModel={viewModel} />
      {pncp !== null && temCompras && (
        <ParaFiscalizarSection description="Para conferir caso a caso: a lista completa das compras publicadas no ComprasGov, com busca e planilha para baixar.">
          <SectionWithHeader
            id="todas-compras"
            title="Quais são todas as compras publicadas?"
            summary={`${fmtNumber(totalNaTabela)} ${totalNaTabela === 1 ? "compra" : "compras"}, com busca, ordem por coluna e planilha para baixar`}
            defaultOpen={viewModel.compraEmDestaque !== null}
          >
            {pncp.comprasTruncadas && (
              <p className="caption" data-testid="aviso-lista-compras-cortada">
                Esta lista mostra as {fmtNumber(totalNaTabela)} compras mais
                recentes de {viewModel.selectedYear}. No ano há{" "}
                {fmtNumber(pncp.totais.quantidadeCompras)} compras; para ver as
                demais, consulte o PNCP.
              </p>
            )}
            <ComprasPncpLista
              compras={comprasPncp}
              compraEmDestaque={viewModel.compraEmDestaque}
              compraNaoEncontrada={viewModel.compraNaoEncontrada}
              view="tabela"
              observarUrl={false}
            />
            <p className="caption">
              A busca por fornecedor só encontra compras já homologadas, isto é,
              com resultado aprovado e vencedor registrado.
            </p>
            <p className="caption">
              Abertura das propostas é quando começa a disputa. Dispensas e
              inexigibilidades não têm disputa, e por isso mostramos a data em
              que a compra foi publicada.
            </p>
          </SectionWithHeader>
        </ParaFiscalizarSection>
      )}
    </div>
  );
}
