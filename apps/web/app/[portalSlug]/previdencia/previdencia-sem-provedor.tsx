import {
  getAnosComCaixaSiconfi,
  getPrevidenciaPatrimonioHistoricoMetrics,
  getSiconfiPosicaoFinanceira,
} from "@transparencia/db";
import { CardRodape } from "@transparencia/ui";
import { redirect } from "next/navigation";
import { LeiLink } from "@/components/lei-e-fonte";
import { formatExercisePeriod, PageHeader } from "@/components/page-header";
import { PrevidenciaResposta } from "@/components/previdencia/previdencia-resposta";
import { PrevidenciaPatrimonioHistoricoSection } from "@/components/previdencia-patrimonio-historico-section";
import { PrevidenciaSaldoCaixaCard } from "@/components/previdencia-saldo-caixa-card";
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
import { respostaPrevidencia } from "@/lib/situacao-cidade";
import { buildPatrimonioHistoricoBase } from "./view-model";

export interface PrevidenciaSemProvedorProps {
  portalSlug: string;
  searchParams: { ano?: string; empresa?: string };
}

/** Cidade sem portal municipal: o RPPS aparece pelo caixa que a Prefeitura enviou ao Tesouro (SICONFI). */
export async function PrevidenciaSemProvedor({
  portalSlug,
  searchParams,
}: PrevidenciaSemProvedorProps) {
  const anos = await getAnosComCaixaSiconfi(portalSlug);
  const anoCorrente = new Date().getFullYear();
  const escolha = resolverAnoDaSecao({
    anoPedido: searchParams.ano,
    anos,
    anoCorrente,
  });
  if (escolha.tipo === "sem_dado") {
    return <SecaoIndisponivel portalSlug={portalSlug} titulo="Previdência" />;
  }
  if (escolha.tipo === "redirecionar") {
    redirect(
      urlDaSecaoNoAno({
        portalSlug,
        caminho: "previdencia",
        ano: escolha.ano,
        searchParams,
      }),
    );
  }
  if (escolha.tipo === "sem_dado_no_ano") {
    return (
      <SecaoSemDadoNoAno
        portalSlug={portalSlug}
        titulo="Previdência"
        mensagem={TEXTOS_SEM_DADO_NO_ANO.caixaPrevidencia(escolha.ano)}
        ultimoAno={escolha.ultimoAno}
        caminho="previdencia"
      />
    );
  }
  const selectedYear = escolha.ano;
  const isCurrentYear = selectedYear === anoCorrente;
  const [posicaoFinanceira, patrimonioHistorico] = await Promise.all([
    getSiconfiPosicaoFinanceira(portalSlug, selectedYear).catch(() => null),
    getPrevidenciaPatrimonioHistoricoMetrics(portalSlug).catch(() => []),
  ]);

  if (!posicaoFinanceira || posicaoFinanceira.previdencia.length === 0) {
    return <SecaoIndisponivel portalSlug={portalSlug} titulo="Previdência" />;
  }

  const saldoCaixa =
    posicaoFinanceira.previdencia[0]?.saldoCaixaBancos ??
    posicaoFinanceira.totalCaixaPrevidencia;
  const resposta = respostaPrevidencia({
    escopo: "caixa",
    selectedYear,
    isCurrentYear,
    saldoCaixa,
  });
  const fonteCaixa = {
    source: (
      <LeiLink
        label={FONTES_OFICIAIS.siconfi.nome}
        url={FONTES_OFICIAIS.siconfi.url}
      />
    ),
  };
  const rodape = <CardRodape {...fonteCaixa} />;

  return (
    <div className="space-y-8 pb-12">
      <PageHeader
        title="Previdência"
        lede="Quanto dinheiro o instituto de aposentadoria dos servidores tem guardado."
      />
      <PrevidenciaResposta
        resposta={resposta}
        eyebrow={formatExercisePeriod(selectedYear, isCurrentYear)}
        rodape={rodape}
      />
      <PrevidenciaSaldoCaixaCard
        posicaoFinanceira={posicaoFinanceira}
        ano={selectedYear}
        isCurrentYear={isCurrentYear}
        portalSlug={portalSlug}
        fonte={fonteCaixa}
      />
      {patrimonioHistorico.length > 0 ? (
        <PrevidenciaPatrimonioHistoricoSection
          resumo={buildPatrimonioHistoricoBase(
            patrimonioHistorico.map((ponto) => ({
              ano: ponto.ano,
              patrimonioFinanceiroTotal: ponto.patrimonioTotal,
              inconsistenciaDeclaracaoFlag: ponto.inconsistenciaDeclaracaoFlag,
              variacaoPatrimonioAbs: ponto.variacaoAbs,
              variacaoPatrimonioPct: ponto.variacaoPct,
            })),
            selectedYear,
          )}
          selectedYear={selectedYear}
          rodape={rodape}
        />
      ) : null}
    </div>
  );
}
