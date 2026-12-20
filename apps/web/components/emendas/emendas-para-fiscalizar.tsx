import { fmtCurrency } from "@transparencia/ui";
import type { EmendasFederaisViewModel } from "@/app/[portalSlug]/emendas/view-model";
import { DetalhesRecolhiveis } from "@/components/detalhes-recolhiveis";
import { EmendasFederaisTable } from "@/components/emendas-federais-table";
import { ParaFiscalizarSection } from "@/components/para-fiscalizar-section";
import { SectionWithHeader } from "@/components/section-with-header";

export interface EmendasParaFiscalizarProps {
  viewModel: EmendasFederaisViewModel;
  rodape: React.ReactNode;
}

/** Fim de `/emendas`: a lista completa com busca, convênios e empresas, e a nota de critérios. */
export function EmendasParaFiscalizar({
  viewModel,
  rodape,
}: EmendasParaFiscalizarProps) {
  const {
    emendas,
    linhas,
    favorecidos,
    quantidadeEmendasTexto,
    quantidadeRecebidaTexto,
  } = viewModel;
  const { totais, rotulos } = emendas;
  return (
    <ParaFiscalizarSection description="Para conferir cada emenda, quem recebeu e de onde vem cada número.">
      <SectionWithHeader
        id="emendas-lista"
        title="Quais são todas as emendas da cidade?"
        summary={`Lista com ${quantidadeEmendasTexto}${quantidadeRecebidaTexto ? ` (${quantidadeRecebidaTexto})` : ""}, busca, autor e quem recebeu`}
      >
        <div className="space-y-4">
          <p className="caption">
            Emenda é recurso previsto em lei. O portal mostra para onde o
            dinheiro foi; quem quiser conferir, pode perguntar à Prefeitura.
          </p>
          <EmendasFederaisTable
            emendas={linhas}
            rotuloRecebido={rotulos.recebidoFavorecido}
            rotuloPago={rotulos.pagoEmenda}
            rotuloNaoInformado={rotulos.naoInformadoPorMunicipio}
          />
          <DetalhesRecolhiveis rotulo="Por que os números não batem">
            <p>
              O recebido soma os pagamentos feitos a quem recebeu na cidade, no
              mês em que o dinheiro foi pago, mesmo anos depois da emenda. O
              pago vem do registro da emenda na União, que usa outro critério:
              pode ser R$ 0,00 mesmo quando a cidade já recebeu, e em emenda de
              vários municípios ele não aparece. Por isso os dois números não
              batem e não se somam.
            </p>
            <p>
              {rotulos.recebidoOutrosFavorecidos}:{" "}
              {fmtCurrency(totais.recebidoOutrosFavorecidos)}
              {favorecidos
                ? ` em ${favorecidos.totais.quantidadeFornecedores} ${favorecidos.totais.quantidadeFornecedores === 1 ? "repasse" : "repasses"} a empresas e entidades. Clique no número da emenda na lista para ver quem recebeu.`
                : ". A lista de empresas e entidades não pôde ser carregada agora."}
            </p>
            <p>{emendas.notaConciliacao}</p>
          </DetalhesRecolhiveis>
          {rodape}
        </div>
      </SectionWithHeader>
    </ParaFiscalizarSection>
  );
}
