import {
  calcularTaxaContratacaoDireta,
  contarLicitacoesAtivas,
  origemTaxaContratacaoDireta,
  somarEmpenhadoContratosVigentes,
} from "@transparencia/db";
import { getPartialYearPeriod } from "@transparencia/ui";
import { buildSourceSeal } from "@/lib/frescor-fontes";
import type { loadLicitacoesData } from "./loader";

/** Fonte de origem de contratos, empenhos e licitações em /licitacoes: o portal da Prefeitura. */
const FONTE_LICITACOES = "portal_municipal";

type LicitacoesRawData = Awaited<ReturnType<typeof loadLicitacoesData>>;

export function buildLicitacoesViewModel(raw: LicitacoesRawData) {
  const acimaLimiteGaps = raw.gaps.filter((g) => g.acimaLimite);

  const fracionamentoVendorsMap: Record<string, number> = {};
  for (const f of raw.anomalias.fracionamento) {
    fracionamentoVendorsMap[f.fornecedor] =
      (fracionamentoVendorsMap[f.fornecedor] || 0) + 1;
  }

  const limiteDispensaComprasServicos =
    raw.limiteDispensaComprasServicos ??
    raw.gaps?.find((g) => g.limiteDispensa && g.limiteDispensa > 0)
      ?.limiteDispensa ??
    0;

  const alertaDispensa =
    raw.alertasRadar?.find((a) => a.tipoAnomalia === "concentracao_dispensa") ??
    null;

  const totalGeralModalidades = (raw.modalidades || []).reduce(
    (acc, m) => acc + (m.valorTotal || 0),
    0,
  );

  const taxaContratacaoDireta = calcularTaxaContratacaoDireta(
    raw.modalidades || [],
    alertaDispensa,
  );

  const isFilteredByEntidade = (raw.context.entidadesIds?.length ?? 0) > 0;

  const hasAnomaliaDispensa = (() => {
    if (isFilteredByEntidade) {
      const threshold = alertaDispensa?.valorEsperado ?? 50;
      return totalGeralModalidades > 0 && taxaContratacaoDireta >= threshold;
    }
    return alertaDispensa !== null;
  })();

  const contratosServicosVigentes = raw.contratosServicosVigentes || [];
  const licitacoesEmAndamento = raw.licitacoesEmAndamento || [];

  return {
    quantidadeLicitacoesAtivas: contarLicitacoesAtivas(licitacoesEmAndamento),
    quantidadeContratosVigentes: contratosServicosVigentes.length,
    totalEmpenhadoContratosVigentes: somarEmpenhadoContratosVigentes(
      contratosServicosVigentes,
    ),
    selectedYear: raw.context.selectedYear,
    isCurrentYear: raw.context.isCurrentYear,
    isFilteredByEntidade,
    partialPeriod: getPartialYearPeriod(
      raw.portalConfig?.dataExtracaoDate ?? raw.portalConfig?.dataExtracao,
    ),
    gaps: raw.gaps,
    adesao: raw.adesao,
    adesaoExterna: raw.adesaoExterna,
    modalidades: raw.modalidades,
    acimaLimiteGaps,
    limiteDispensaComprasServicos,
    fracionamentoVendorsMap,
    numCasosFracionamento: Object.keys(fracionamentoVendorsMap).length,
    contratosServicosVigentes,
    top3ContratosVigentes: contratosServicosVigentes.slice(0, 3),
    licitacoesEmAndamento,
    licitacoesDerivadasDosEmpenhos: raw.licitacoesDerivadasDosEmpenhos || [],
    itensByLicitacao: raw.itensByLicitacao || {},
    alertaDispensa,
    taxaContratacaoDireta,
    taxaEhEstimativa:
      origemTaxaContratacaoDireta(raw.modalidades || [], alertaDispensa) ===
      "estimativa_dispensa",
    hasAnomaliaDispensa,
    seloFonte: buildSourceSeal(
      raw.frescorFontes ?? [],
      FONTE_LICITACOES,
      raw.portalSlug,
    ),
  };
}
