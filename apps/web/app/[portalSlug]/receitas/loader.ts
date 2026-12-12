import {
  emendasEstaduaisVazio,
  emendasStatsVazio,
  getComparacaoReceitaEstadual,
  getEmendasCadastroMunicipio,
  getEmendasEstaduais,
  getEmendasFederais,
  getEmendasReceitas,
  getEntidades,
  getFontesEmendas,
  getFontesReceitaMetrics,
  getPortalConfig,
  getRadarCivicoAlertas,
  getReceitaExtraOrcamentariaOrigem,
} from "@transparencia/db";
import { notFound } from "next/navigation";
import { createCachedDataLoader } from "@/lib/cache";
import { loadSourceFreshnessOrEmpty } from "@/lib/frescor-fontes";

export interface ReceitasSearchParams {
  ano?: string;
  entidades?: string;
}

export interface ReceitasContext {
  selectedYear: number;
  isCurrentYear: boolean;
  entidadesIds?: string[];
}

export function parseReceitasContext(
  searchParams: ReceitasSearchParams,
): ReceitasContext {
  const currentYear = new Date().getFullYear();
  const selectedYear = searchParams.ano
    ? Number(searchParams.ano)
    : currentYear;
  const entidadesIds = searchParams.entidades
    ? searchParams.entidades.split(",").filter(Boolean)
    : undefined;

  return {
    selectedYear,
    isCurrentYear: selectedYear === currentYear,
    entidadesIds,
  };
}

function requirePortalSlug(portalSlug: string): string {
  const normalized = portalSlug.trim();
  if (!normalized) {
    throw new Error("portalSlug vazio: o tenant deve ser informado.");
  }
  return normalized;
}

async function resolveEmpresaIds(
  portalSlug: string,
  entidadesIds?: string[],
): Promise<string[]> {
  if (entidadesIds && entidadesIds.length > 0) {
    return entidadesIds;
  }

  const entidades = await getEntidades(portalSlug);
  return entidades.map((entidade) => entidade.id).filter(Boolean);
}

function requireEmpresaIdsForMetrics(empresaIds: string[]): string[] {
  // Portal sem entidades não tem provedor municipal: esta página não existe para ele.
  if (empresaIds.length === 0) {
    notFound();
  }
  return empresaIds;
}

function mapFontesMetricToLegacy(
  fontes: NonNullable<Awaited<ReturnType<typeof getFontesReceitaMetrics>>>,
  totalPctChange: number | null,
) {
  const receitaPropria = fontes.receitaPropriaArrecadado;
  const transferenciasUniao = fontes.transferenciasUniaoArrecadado;
  const transferenciasEstado = fontes.transferenciasEstadoArrecadado;
  const total = fontes.totalArrecadado;

  const pctPropriaPrevisto =
    fontes.totalPrevisto > 0
      ? (fontes.receitaPropriaPrevisto / fontes.totalPrevisto) * 100
      : 0;

  return {
    ano: fontes.ano,
    receitaPropria,
    transferenciasUniao,
    transferenciasEstado,
    receitaExtraOrcamentariaArrecadado:
      fontes.receitaExtraOrcamentariaArrecadado,
    total,
    pctPropria: fontes.pctPropria,
    pctPropriaPrevisto,
    alertaDependencia: fontes.alertaDependencia,
    receitaPropriaPrevisto: fontes.receitaPropriaPrevisto,
    receitaPropriaArrecadado: fontes.receitaPropriaArrecadado,
    transferenciasUniaoPrevisto: fontes.transferenciasUniaoPrevisto,
    transferenciasUniaoArrecadado: fontes.transferenciasUniaoArrecadado,
    transferenciasEstadoPrevisto: fontes.transferenciasEstadoPrevisto,
    transferenciasEstadoArrecadado: fontes.transferenciasEstadoArrecadado,
    totalPrevisto: fontes.totalPrevisto,
    totalArrecadado: fontes.totalArrecadado,
    totalPctChange,
    fpmArrecadado: fontes.fpmArrecadado,
    icmsArrecadado: fontes.icmsArrecadado,
    issIptuArrecadado: fontes.issIptuArrecadado,
  };
}

async function fetchRawReceitasData(
  portalSlug: string,
  searchParams: ReceitasSearchParams,
) {
  const tenantSlug = requirePortalSlug(portalSlug);
  const context = parseReceitasContext(searchParams);
  const { selectedYear, entidadesIds } = context;

  const empresaIds = requireEmpresaIdsForMetrics(
    await resolveEmpresaIds(tenantSlug, entidadesIds),
  );

  const [
    fonteAtual,
    fonteAnterior,
    portalConfig,
    radarAlertas,
    origemExtra,
    frescorFontes,
    emendasFederais,
  ] = await Promise.all([
    getFontesReceitaMetrics(tenantSlug, selectedYear, empresaIds),
    getFontesReceitaMetrics(tenantSlug, selectedYear - 1, empresaIds),
    getPortalConfig(tenantSlug),
    getRadarCivicoAlertas(tenantSlug, { ano: selectedYear }),
    getReceitaExtraOrcamentariaOrigem(
      tenantSlug,
      selectedYear,
      empresaIds,
    ).catch(() => []),
    loadSourceFreshnessOrEmpty(tenantSlug),
    // Falha sozinha: a tabela de emendas some, o resto da página segue.
    getEmendasFederais({ portalSlug: tenantSlug, ano: selectedYear }).catch(
      () => null,
    ),
  ]);

  // A lista de emendas do cadastro falha sozinha: a seção some, o resto da página segue.
  const [emendasCadastro, emendasEstaduais, comparacaoReceitaEstadual] =
    await Promise.all([
      getEmendasCadastroMunicipio(tenantSlug, selectedYear).catch(
        () => emendasStatsVazio,
      ),
      getEmendasEstaduais(tenantSlug, selectedYear).catch(
        () => emendasEstaduaisVazio,
      ),
      getComparacaoReceitaEstadual(tenantSlug, selectedYear).catch(() => null),
    ]);

  // Falha sozinha: o bloco de emendas some, o resto da página segue.
  const emendasReceitas = fonteAtual
    ? await getEmendasReceitas({
        portalSlug: tenantSlug,
        ano: selectedYear,
        programado: fonteAtual,
        estaduais: emendasEstaduais,
        comparacaoEstadual: comparacaoReceitaEstadual,
      }).catch(() => null)
    : null;
  const fontesEmendas = await getFontesEmendas(
    tenantSlug,
    selectedYear,
    emendasEstaduais,
  ).catch(() => []);

  const totalPctChange =
    fonteAtual && fonteAnterior && fonteAnterior.totalArrecadado > 0
      ? ((fonteAtual.totalArrecadado - fonteAnterior.totalArrecadado) /
          fonteAnterior.totalArrecadado) *
        100
      : null;

  return {
    portalSlug: tenantSlug,
    context,
    portalConfig,
    fonte: fonteAtual
      ? mapFontesMetricToLegacy(fonteAtual, totalPctChange)
      : undefined,
    radarAlertas,
    origemExtra,
    frescorFontes,
    emendasFederais,
    emendasReceitas,
    emendasCadastro,
    emendasEstaduais,
    comparacaoReceitaEstadual,
    fontesEmendas,
  };
}

export const loadReceitasData = createCachedDataLoader(
  fetchRawReceitasData,
  "receitas",
);
