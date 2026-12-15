import type { RadarCivicoAlertaDTO, TipoAnomalia } from "@transparencia/db";

/** Temas que o Radar monitora; a Resposta diz em quantos temas ele compara a cidade com o próprio histórico. */
export const TIPOS_ANOMALIA_MONITORADOS = [
  "explosao_comissionados",
  "rombo_caixa",
  "pico_despesa_homologa",
  "concentracao_dispensa",
  "opacidade_gastos_genericos",
  "inadimplencia_aporte_rpps",
  "retencao_patronal_rpps",
  "inconsistencia_vinculo_pessoal",
  "dependencia_transferencias",
  "desidratacao_patrimonio_rpps",
  "despesa_pessoal_limite_lrf",
] as const satisfies readonly TipoAnomalia[];

/**
 * Tipos que o banco conhece mas que o Radar não mostra nem conta como tema. Um tipo novo
 * em `TipoAnomalia` precisa entrar aqui ou em `TIPOS_ANOMALIA_MONITORADOS`: o teste
 * `radar-url-tipos.spec.ts` falha enquanto isso não for decidido.
 */
export const TIPOS_ANOMALIA_NAO_MONITORADOS: readonly TipoAnomalia[] = [];

export interface BuildAlertaUrlOptions {
  portalSlug?: string;
  entidade?: string;
}

export type AlertaUrlInput = Pick<RadarCivicoAlertaDTO, "tipoAnomalia"> &
  Partial<Pick<RadarCivicoAlertaDTO, "portalSlug" | "ano">>;

interface AnomalyRouteConfig {
  path: string;
  anchor?: string;
}

function getAnomalyRouteConfig(tipoAnomalia: TipoAnomalia): AnomalyRouteConfig {
  switch (tipoAnomalia) {
    case "pico_despesa_homologa":
      return { path: "/despesas" };
    case "opacidade_gastos_genericos":
      return { path: "/despesas", anchor: "#gastos-em-outros" };
    case "explosao_comissionados":
      return { path: "/pessoal", anchor: "#regime" };
    case "inconsistencia_vinculo_pessoal":
      return { path: "/pessoal", anchor: "#regime" };
    case "despesa_pessoal_limite_lrf":
      return { path: "/pessoal" };
    case "rombo_caixa":
      return { path: "/orcamento", anchor: "#disponibilidade-caixa" };
    case "dependencia_transferencias":
      return { path: "/receitas" };
    case "inadimplencia_aporte_rpps":
      return { path: "/previdencia", anchor: "#atuarial" };
    case "retencao_patronal_rpps":
      return { path: "/previdencia", anchor: "#patronal" };
    case "desidratacao_patrimonio_rpps":
      return { path: "/previdencia", anchor: "#patrimonio" };
    case "concentracao_dispensa":
      return { path: "/licitacoes" };
    default:
      return { path: "" };
  }
}

/**
 * Constrói a URL canônica para navegação de alertas fiscais do Radar Cívico.
 */
export function buildAlertaUrl(
  alerta: AlertaUrlInput,
  opts?: BuildAlertaUrlOptions,
): string {
  const config = getAnomalyRouteConfig(alerta.tipoAnomalia);
  const optSlug = opts?.portalSlug?.trim();
  const alertSlug = alerta.portalSlug?.trim();
  const cleanSlug = (optSlug || alertSlug || "").replace(/^\/+|\/+$/g, "");

  const basePath = (() => {
    if (cleanSlug) {
      if (config.path) {
        return `/${cleanSlug}${config.path}`;
      }
      return `/${cleanSlug}`;
    }
    return config.path || "/";
  })();

  const queryParams: string[] = [];

  if (
    alerta.ano !== undefined &&
    alerta.ano !== null &&
    Number.isInteger(alerta.ano) &&
    alerta.ano > 0
  ) {
    queryParams.push(`ano=${alerta.ano}`);
  }

  const cleanEntidade = opts?.entidade?.trim();
  if (cleanEntidade) {
    queryParams.push(`entidade=${encodeURIComponent(cleanEntidade)}`);
  }

  const queryString = queryParams.length > 0 ? `?${queryParams.join("&")}` : "";
  const anchor = config.anchor ?? "";

  return `${basePath}${queryString}${anchor}`;
}
