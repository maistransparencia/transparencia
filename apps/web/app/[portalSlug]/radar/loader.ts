import {
  getEntidades,
  getPortalConfig,
  getRadarCivicoAlertas,
  portalSemProvedorMunicipal,
} from "@transparencia/db";
import { createCachedDataLoader } from "@/lib/cache";
import { loadSourceFreshnessOrEmpty } from "@/lib/frescor-fontes";

export interface RadarSearchParams {
  ano?: string;
  entidades?: string;
}

export interface RadarContext {
  selectedYear: number;
  currentYear: number;
  isCurrentYear: boolean;
}

/** `?ano` inválido ou ausente cai no exercício corrente, como nas outras páginas. */
export function parseRadarContext(
  searchParams: RadarSearchParams,
): RadarContext {
  const currentYear = new Date().getFullYear();
  const parsed = searchParams.ano ? Number(searchParams.ano) : currentYear;
  const selectedYear =
    Number.isInteger(parsed) && parsed > 1900 ? parsed : currentYear;
  return {
    selectedYear,
    currentYear,
    isCurrentYear: selectedYear === currentYear,
  };
}

export function requirePortalSlug(portalSlug: string): string {
  const normalized = portalSlug.trim();
  if (!normalized) {
    throw new Error("portalSlug vazio: o tenant deve ser informado.");
  }
  return normalized;
}

async function fetchRawRadarCoreData(portalSlug: string) {
  const tenantSlug = requirePortalSlug(portalSlug);
  const [portalConfig, entidades, alertas, frescorFontes] = await Promise.all([
    getPortalConfig(tenantSlug),
    getEntidades(tenantSlug),
    getRadarCivicoAlertas(tenantSlug),
    loadSourceFreshnessOrEmpty(tenantSlug),
  ]);

  return {
    portalSlug: tenantSlug,
    portalConfig,
    entidades,
    alertas,
    frescorFontes,
    /** Primeiro ano com dados do portal: antes dele o Radar não analisou nada. */
    anoInicial: portalConfig?.anoInicial ?? null,
    /** O Radar usa dados da própria Prefeitura: sem provedor municipal não dá para dizer se há ou não alertas. */
    semProvedorMunicipal:
      portalConfig !== null && portalSemProvedorMunicipal(portalConfig),
  };
}

const loadCachedRadarCoreData = createCachedDataLoader(
  fetchRawRadarCoreData,
  "radar",
);

export async function loadRadarData(
  portalSlug: string,
  searchParams: RadarSearchParams = {},
) {
  const tenantSlug = requirePortalSlug(portalSlug);
  const core = await loadCachedRadarCoreData(tenantSlug);

  return {
    ...core,
    context: parseRadarContext(searchParams),
    entidade: searchParams.entidades,
  };
}

export async function fetchRawRadarData(
  portalSlug: string,
  searchParams: RadarSearchParams = {},
) {
  const tenantSlug = requirePortalSlug(portalSlug);
  const core = await fetchRawRadarCoreData(tenantSlug);

  return {
    ...core,
    context: parseRadarContext(searchParams),
    entidade: searchParams.entidades,
  };
}

export type RawRadarData = Awaited<ReturnType<typeof loadRadarData>>;
