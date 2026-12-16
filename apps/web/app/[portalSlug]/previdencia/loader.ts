import {
  getHistoriaPrevidenciaMetrics,
  getPortalConfig,
  getPrevidenciaActuarialTrendMetrics,
  getPrevidenciaCadprevMetrics,
  getPrevidenciaEntidadesMetrics,
  getPrevidenciaNaturezaMetrics,
  getSiconfiPosicaoFinanceira,
} from "@transparencia/db";
import { createCachedDataLoader } from "@/lib/cache";
import {
  buildSourceSeal,
  loadSourceFreshnessOrEmpty,
} from "@/lib/frescor-fontes";
import { respostaPrevidencia } from "@/lib/situacao-cidade";

export const FONTE_PREVIDENCIA = "portal_municipal";
export const FONTE_CAIXA_PREVIDENCIA = "siconfi_msc";

export interface PrevidenciaSearchParams {
  ano?: string;
  empresa?: string;
}

export interface PrevidenciaContext {
  selectedYear: number;
  isCurrentYear: boolean;
}

export function parsePrevidenciaContext(
  searchParams?: PrevidenciaSearchParams,
): PrevidenciaContext {
  const currentYear = new Date().getFullYear();
  const parsed = searchParams?.ano ? Number(searchParams.ano) : currentYear;
  const selectedYear =
    Number.isInteger(parsed) && parsed > 1900 ? parsed : currentYear;

  return {
    selectedYear,
    isCurrentYear: selectedYear === currentYear,
  };
}

export interface ContribuintesInstituto {
  ano: number;
  total: number;
  mesReferencia: number;
  /** Folha do ano anterior, quando existe, para a régua de comparação. */
  anoAnterior: { ano: number; total: number; mesReferencia: number } | null;
}

type MetricasContribuintes = {
  servidoresContribuintesInstituto: number;
  mesReferenciaFolha: number | null;
} | null;

/** Sem folha no ano ou sem ninguém no regime próprio, não há bloco (devolve null). */
export function contribuintesDoInstituto(
  ano: number,
  atual: MetricasContribuintes,
  anterior: MetricasContribuintes,
): ContribuintesInstituto | null {
  if (
    !atual ||
    atual.servidoresContribuintesInstituto <= 0 ||
    atual.mesReferenciaFolha === null
  ) {
    return null;
  }
  const anoAnterior =
    anterior &&
    anterior.servidoresContribuintesInstituto > 0 &&
    anterior.mesReferenciaFolha !== null
      ? {
          ano: ano - 1,
          total: anterior.servidoresContribuintesInstituto,
          mesReferencia: anterior.mesReferenciaFolha,
        }
      : null;
  return {
    ano,
    total: atual.servidoresContribuintesInstituto,
    mesReferencia: atual.mesReferenciaFolha,
    anoAnterior,
  };
}

function requirePortalSlug(portalSlug: string): string {
  const normalized = portalSlug.trim();
  if (!normalized) {
    throw new Error("portalSlug vazio: o tenant deve ser informado.");
  }
  return normalized;
}

async function fetchRawPrevidenciaData(
  portalSlug: string,
  searchParams: PrevidenciaSearchParams,
) {
  const tenantSlug = requirePortalSlug(portalSlug);
  const context = parsePrevidenciaContext(searchParams);

  const [
    previdenciaMetrics,
    entidadesMetrics,
    naturezaMetrics,
    actuarialTrend,
    cadprevParcelamentos,
    portalConfig,
    posicaoFinanceira,
    frescorFontes,
    previdenciaAnoAnterior,
  ] = await Promise.all([
    getHistoriaPrevidenciaMetrics(tenantSlug, context.selectedYear),
    getPrevidenciaEntidadesMetrics(tenantSlug, context.selectedYear),
    getPrevidenciaNaturezaMetrics(tenantSlug, context.selectedYear),
    getPrevidenciaActuarialTrendMetrics(tenantSlug),
    getPrevidenciaCadprevMetrics(tenantSlug, context.selectedYear),
    getPortalConfig(tenantSlug),
    getSiconfiPosicaoFinanceira(tenantSlug, context.selectedYear),
    loadSourceFreshnessOrEmpty(tenantSlug),
    getHistoriaPrevidenciaMetrics(tenantSlug, context.selectedYear - 1),
  ]);

  const totalEmpenhado = previdenciaMetrics?.totalEmpenhado ?? 0;
  const totalLiquidado = previdenciaMetrics?.totalLiquidado ?? 0;
  const totalPago = previdenciaMetrics?.totalPago ?? 0;
  const totalAporteExigido = previdenciaMetrics?.totalAporteExigido ?? 0;
  const totalAporteQuitado = previdenciaMetrics?.totalAporteQuitado ?? 0;
  const totalEmpenhadoPatronal =
    previdenciaMetrics?.totalEmpenhadoPatronal ?? 0;
  const totalLiquidadoPatronal =
    previdenciaMetrics?.totalLiquidadoPatronal ?? 0;
  const totalPagoPatronal = previdenciaMetrics?.totalPagoPatronal ?? 0;
  const totalAmortizacaoDivida =
    previdenciaMetrics?.totalAmortizacaoDivida ?? 0;
  const totalCaspPlanoSaude = previdenciaMetrics?.totalCaspPlanoSaude ?? 0;

  const romboAporteNaoRepassado = Math.max(
    0,
    totalAporteExigido - totalAporteQuitado,
  );
  const romboPatronalNaoRepassado = Math.max(
    0,
    totalLiquidadoPatronal - totalPagoPatronal,
  );
  const taxaAdimplenciaAporte =
    totalAporteExigido > 0
      ? (totalAporteQuitado / totalAporteExigido) * 100
      : 100;
  const currentYear = new Date().getFullYear();
  const mesesDecorridos =
    context.selectedYear < currentYear
      ? 12
      : Math.max(1, new Date().getMonth() + 1);
  const deficitMedioMensal =
    romboPatronalNaoRepassado > 0
      ? romboPatronalNaoRepassado / mesesDecorridos
      : 0;

  const currTrend = actuarialTrend.find((t) => t.ano === context.selectedYear);
  const prevTrend = actuarialTrend.find(
    (t) => t.ano === context.selectedYear - 1,
  );
  const prevAmort = prevTrend?.amortizacaoDivida ?? 0;
  const currAmort = currTrend?.amortizacaoDivida ?? totalAmortizacaoDivida;
  const variacaoAmortizacaoPct = (() => {
    if (prevAmort > 0) {
      return ((currAmort - prevAmort) / prevAmort) * 100;
    }
    if (currAmort > 0) {
      return 100;
    }
    return 0;
  })();

  const previdencia = {
    entidades: entidadesMetrics,
    natureza: naturezaMetrics,
    cadprevParcelamentos,
    actuarialTrend,
    totalEmpenhado,
    totalLiquidado,
    totalPago,
    taxaExecucao: totalEmpenhado > 0 ? totalPago / totalEmpenhado : 0,
    totalAporteAtuarial: totalAporteExigido,
    totalDividaResgatada: totalAmortizacaoDivida,
    totalCaspPlanoSaude,
    actuarialRisk: {
      totalAporteExigido,
      totalAporteQuitado,
      romboAporteNaoRepassado,
      taxaAdimplenciaAporte,
      totalEmpenhadoPatronal,
      totalLiquidadoPatronal,
      totalPagoPatronal,
      romboPatronalNaoRepassado,
      deficitMedioMensal,
      totalAmortizacaoDivida,
      variacaoAmortizacaoPct,
    },
  };

  const contribuintesInstituto = contribuintesDoInstituto(
    context.selectedYear,
    previdenciaMetrics,
    previdenciaAnoAnterior,
  );

  const siglaInstituto = portalConfig?.previdencia?.sigla?.trim() || "RPPS";

  return {
    context,
    portalConfig,
    previdencia,
    caprem: previdencia,
    posicaoFinanceira,
    contribuintesInstituto,
    /** Calculada aqui, no servidor: o view-model é importado por componente de cliente. */
    resposta: respostaPrevidencia({
      escopo: "aporte",
      selectedYear: context.selectedYear,
      isCurrentYear: context.isCurrentYear,
      siglaInstituto,
      totalAporteExigido,
      totalAporteQuitado,
      totalPago,
      totalPagoAnoAnterior:
        (previdenciaAnoAnterior?.totalPago ?? 0) > 0
          ? (previdenciaAnoAnterior?.totalPago ?? null)
          : null,
    }),
    seloFonte: buildSourceSeal(frescorFontes, FONTE_PREVIDENCIA, tenantSlug),
    seloCaixa: buildSourceSeal(
      frescorFontes,
      FONTE_CAIXA_PREVIDENCIA,
      tenantSlug,
    ),
    portalSlug: tenantSlug,
  };
}

export const loadPrevidenciaData = createCachedDataLoader(
  fetchRawPrevidenciaData,
  "previdencia",
);
