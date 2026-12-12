import { fmtCompact, getPartialYearPeriod } from "@transparencia/ui";
import { lrfDividaEntrada } from "@/lib/divida-lrf";
import { buildSourceSeal } from "@/lib/frescor-fontes";
import { respostaExecucaoOrcamento } from "@/lib/situacao-cidade";
import type { loadOrcamentoData } from "./loader";

const FONTE_ORCAMENTO = "portal_municipal";

type OrcamentoRawData = Awaited<ReturnType<typeof loadOrcamentoData>>;

export function buildOrcamentoViewModel(raw: OrcamentoRawData) {
  const { summary, funcionalData } = raw;
  const hasEntityFilter = Boolean(
    raw.context.entidadesIds && raw.context.entidadesIds.length > 0,
  );

  const totalDotacao = summary.totalDotacao;
  const totalEmpenhado = summary.totalEmpenhado;
  const totalLiquidado = summary.totalLiquidado;
  const totalPago = summary.totalPago;

  const isCurrentYear = raw.context.isCurrentYear;
  const selectedYear = raw.context.selectedYear;
  const partialPeriod = getPartialYearPeriod(
    raw.portalConfig?.dataExtracaoDate ?? raw.portalConfig?.dataExtracao,
  );
  const resposta = respostaExecucaoOrcamento({
    totalPago,
    totalDotacao,
    isCurrentYear,
    selectedYear,
    partialPeriod,
    percentualPagoAnoAnterior: raw.execucaoAnoAnterior.percentualPago,
  });

  const funnelStages = [
    {
      name: "Orçamento autorizado",
      description:
        "o limite do que a Prefeitura pode gastar no ano, já com os ajustes",
      value: totalDotacao,
      formattedValue: fmtCompact(totalDotacao),
    },
    {
      name: "Reservado (empenhado)",
      description:
        "valor reservado para uma despesa, como contrato, compra ou folha",
      value: totalEmpenhado,
      formattedValue: fmtCompact(totalEmpenhado),
    },
    {
      name: "Entregue e conferido (liquidado)",
      description: "serviço ou produto já recebido e conferido",
      value: totalLiquidado,
      formattedValue: fmtCompact(totalLiquidado),
    },
    {
      name: "Pago",
      description: "dinheiro que já saiu do caixa",
      value: totalPago,
      formattedValue: fmtCompact(totalPago),
    },
  ];

  const funcMap: Record<string, number> = {};
  for (const item of funcionalData) {
    const fname = item.funcaoNome || "Outras funções";
    funcMap[fname] = (funcMap[fname] || 0) + (item.pago || item.empenhado || 0);
  }

  const funcItems = Object.entries(funcMap)
    .map(([funcao, valor]) => ({ funcao, valor }))
    .sort((a, b) => b.valor - a.valor);

  return {
    selectedYear,
    isCurrentYear,
    partialPeriod,
    items: raw.items,
    totalDotacao,
    totalEmpenhado,
    totalLiquidado,
    totalPago,
    resposta,
    seloFonte: buildSourceSeal(
      raw.frescorFontes,
      FONTE_ORCAMENTO,
      raw.portalSlug,
    ),
    funnelStages,
    funcItems,
    execucaoAnoAnterior: raw.execucaoAnoAnterior,
    restosPagosNoAno: raw.restosPagosNoAno,
    posicaoFinanceira: raw.posicaoFinanceira,
    evolucaoMensal: raw.evolucaoMensal,
    hasEntityFilter,
    // A dívida é do Executivo inteiro: com um órgão filtrado ela não se aplica.
    divida: hasEntityFilter ? null : lrfDividaEntrada(raw.lrfDivida),
  };
}
