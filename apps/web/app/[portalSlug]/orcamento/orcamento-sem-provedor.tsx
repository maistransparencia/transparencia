import {
  getAnosComCaixaSiconfi,
  getAvisoRgfAusente,
  getRgfDividaPorAno,
  getSiconfiEvolucaoMensal,
  getSiconfiPosicaoFinanceira,
} from "@transparencia/db";
import { CardRodape } from "@transparencia/ui";
import { redirect } from "next/navigation";
import { AvisoRgfAusente } from "@/components/aviso-rgf-ausente";
import { LeiLink } from "@/components/lei-e-fonte";
import { formatExercisePeriod, PageHeader } from "@/components/page-header";
import { SaldoCaixaEntidadesSection } from "@/components/saldo-caixa-entidades-section";
import { SecaoDivida } from "@/components/secao-divida";
import {
  SecaoIndisponivel,
  SecaoSemDadoNoAno,
} from "@/components/secao-indisponivel";
import {
  resolverAnoDaSecao,
  TEXTOS_SEM_DADO_NO_ANO,
  urlDaSecaoNoAno,
} from "@/lib/ano-padrao-secao";
import { FONTES_OFICIAIS } from "@/lib/constants/fontes-oficiais";
import { lrfDividaEntrada } from "@/lib/divida-lrf";
import { utcReferenceDate } from "@/lib/frescor-fontes";

export interface OrcamentoSemProvedorProps {
  portalSlug: string;
  searchParams: { ano?: string; entidades?: string };
}

/** Cidade sem portal municipal: só o caixa que a Prefeitura enviou ao Tesouro (SICONFI). */
export async function OrcamentoSemProvedor({
  portalSlug,
  searchParams,
}: OrcamentoSemProvedorProps) {
  const anos = await getAnosComCaixaSiconfi(portalSlug);
  const escolha = resolverAnoDaSecao({
    anoPedido: searchParams.ano,
    anos,
    anoCorrente: new Date().getFullYear(),
  });
  if (escolha.tipo === "sem_dado") {
    return <SecaoIndisponivel portalSlug={portalSlug} titulo="Orçamento" />;
  }
  if (escolha.tipo === "redirecionar") {
    redirect(
      urlDaSecaoNoAno({
        portalSlug,
        caminho: "orcamento",
        ano: escolha.ano,
        searchParams,
      }),
    );
  }
  if (escolha.tipo === "sem_dado_no_ano") {
    return (
      <SecaoSemDadoNoAno
        portalSlug={portalSlug}
        titulo="Orçamento"
        mensagem={TEXTOS_SEM_DADO_NO_ANO.caixa(escolha.ano)}
        ultimoAno={escolha.ultimoAno}
        caminho="orcamento"
      />
    );
  }
  const selectedYear = escolha.ano;
  const [posicaoFinanceira, evolucaoMensal, dividaPorAno, avisoRgfAusente] =
    await Promise.all([
      getSiconfiPosicaoFinanceira(portalSlug, selectedYear).catch(() => null),
      getSiconfiEvolucaoMensal(portalSlug, selectedYear).catch(() => null),
      getRgfDividaPorAno({ years: [selectedYear], portalSlug }).catch(
        () => null,
      ),
      getAvisoRgfAusente(portalSlug, utcReferenceDate(), selectedYear).catch(
        () => null,
      ),
    ]);
  const divida = lrfDividaEntrada(dividaPorAno?.get(selectedYear));

  if (!posicaoFinanceira || posicaoFinanceira.entidades.length === 0) {
    return <SecaoIndisponivel portalSlug={portalSlug} titulo="Orçamento" />;
  }

  return (
    <div className="space-y-8 pb-10">
      <PageHeader
        eyebrow={formatExercisePeriod(selectedYear, false)}
        title="Caixa e dívida"
        lede="Quanto dinheiro a Prefeitura tem em caixa e se ela deve mais do que tem. A execução do orçamento vem do portal da cidade e ainda não está aqui."
      />
      <div id="disponibilidade-caixa" className="scroll-mt-20">
        <SaldoCaixaEntidadesSection
          titulo="Quanto dinheiro a Prefeitura tem em caixa e nos bancos?"
          posicaoFinanceira={posicaoFinanceira}
          evolucaoMensal={evolucaoMensal}
          ano={selectedYear}
        />
      </div>
      {divida && (
        <div id="divida" className="space-y-4">
          <AvisoRgfAusente texto={avisoRgfAusente} />
          <SecaoDivida divida={divida} />
        </div>
      )}
      <p className="caption">
        A execução do orçamento (empenhado, liquidado, pago) vem do portal da
        cidade e ainda não está aqui.
      </p>
      <CardRodape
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
    </div>
  );
}
