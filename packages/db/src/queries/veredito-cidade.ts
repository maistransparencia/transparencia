import type { ResultadoMinimoLegal } from "./educacao-siope-metrics";
import type { StatusLrfPessoal } from "./pessoal-metrics";
import type { ResultadoSaudeMinimo } from "./saude-minimo-constitucional";

export type TomVeredito = "ok" | "warn" | "danger" | "neutro";
export type GrupoVeredito = "atencao" | "em_dia" | "acompanhar";

/** Ordem dos temas na página: define o desempate dentro de cada grupo. */
export const TEMAS_VEREDITO = [
  "saude",
  "obras",
  "ideb",
  "minimo_educacao",
  "pessoal",
  "emendas",
  "arrecadacao",
  "despesa",
  "caixa",
] as const;

export type TemaVeredito = (typeof TEMAS_VEREDITO)[number];

export interface VereditoTema {
  tema: TemaVeredito;
  tom: TomVeredito;
  /** Código em lowercase snake_case; a UI o traduz no texto do veredito. */
  codigoVeredito: string;
  grupo: GrupoVeredito;
}

export interface GrupoVereditos {
  grupo: GrupoVeredito;
  vereditos: VereditoTema[];
}

type ResultadoMinimo = ResultadoSaudeMinimo | ResultadoMinimoLegal;

export interface CalcularVereditosCidadeParams {
  /** Exercício exibido e ano corrente, injetados: nenhuma leitura de relógio aqui. */
  anoExercicio: number;
  anoAtual: number;
  /** Cada entrada `null`/ausente significa "card sem valor": o tema não gera linha. */
  pessoal?: { statusLrf: StatusLrfPessoal | null } | null;
  obras?: { totalObras: number; paralisadas: number } | null;
  minimoSaude?: { resultado: ResultadoMinimo } | null;
  minimoEducacao?: { resultado: ResultadoMinimo } | null;
  ideb?: { atual: number | null; anterior: number | null } | null;
  emendas?: boolean;
  arrecadacao?: boolean;
  despesa?: boolean;
  caixa?: boolean;
}

type VereditoSemGrupo = Pick<VereditoTema, "tom" | "codigoVeredito">;

const GRUPO_POR_TOM: Record<TomVeredito, GrupoVeredito> = {
  danger: "atencao",
  warn: "atencao",
  ok: "em_dia",
  neutro: "acompanhar",
};

const PRIORIDADE_TOM: Record<TomVeredito, number> = {
  danger: 0,
  warn: 1,
  ok: 2,
  neutro: 3,
};

const ORDEM_GRUPOS: GrupoVeredito[] = ["atencao", "em_dia", "acompanhar"];

export const grupoDoTom = (tom: TomVeredito): GrupoVeredito =>
  GRUPO_POR_TOM[tom];

const veredito = (
  tom: TomVeredito,
  codigoVeredito: string,
): VereditoSemGrupo => ({ tom, codigoVeredito });

const vereditoPessoal = (
  statusLrf: StatusLrfPessoal | null,
): VereditoSemGrupo | null => {
  if (statusLrf === null) return null;
  if (statusLrf === "excedido") {
    return veredito("danger", "pessoal_no_limite_maximo");
  }
  if (statusLrf === "prudencial") {
    return veredito("warn", "pessoal_acima_prudencial");
  }
  return veredito("ok", "pessoal_abaixo_prudencial");
};

const vereditoObras = (
  resumo: CalcularVereditosCidadeParams["obras"],
): VereditoSemGrupo | null => {
  if (!resumo || resumo.totalObras === 0) return null;
  return resumo.paralisadas > 0
    ? veredito("warn", "obras_paradas")
    : veredito("neutro", "obras_em_andamento");
};

/** Mesma regra para saúde e educação; `prefixo` só distingue o código. */
const vereditoMinimo = (
  prefixo: string,
  minimo: { resultado: ResultadoMinimo } | null | undefined,
  anoFechado: boolean,
): VereditoSemGrupo | null => {
  if (!minimo) return null;
  const { resultado } = minimo;
  if (resultado === "cumpriu") return veredito("ok", `${prefixo}_cumprido`);
  if (resultado === "abaixo") {
    return anoFechado
      ? veredito("warn", `${prefixo}_nao_cumprido`)
      : veredito("neutro", `${prefixo}_em_andamento`);
  }
  if (resultado === "parcial") {
    return veredito("neutro", `${prefixo}_em_andamento`);
  }
  return null;
};

const vereditoIdeb = (
  ideb: CalcularVereditosCidadeParams["ideb"],
): VereditoSemGrupo | null => {
  if (!ideb || ideb.atual === null) return null;
  if (ideb.anterior === null) return veredito("neutro", "ideb_sem_comparacao");
  if (ideb.atual > ideb.anterior) return veredito("ok", "ideb_subiu");
  if (ideb.atual < ideb.anterior) return veredito("warn", "ideb_caiu");
  return veredito("neutro", "ideb_igual");
};

const vereditoNeutro = (
  presente: boolean | undefined,
  codigoVeredito: string,
): VereditoSemGrupo | null =>
  presente ? veredito("neutro", codigoVeredito) : null;

/**
 * Veredito por tema da home: fonte única do resumo da cidade e do selo de cada card.
 * Só gera linha para tema com valor; o grupo sai do tom, nunca é informado à mão.
 */
export function calcularVereditosCidade(
  params: CalcularVereditosCidadeParams,
): VereditoTema[] {
  const anoFechado = params.anoExercicio < params.anoAtual;
  const porTema: Record<TemaVeredito, VereditoSemGrupo | null> = {
    saude: vereditoMinimo("saude_minimo", params.minimoSaude, anoFechado),
    obras: vereditoObras(params.obras),
    ideb: vereditoIdeb(params.ideb),
    minimo_educacao: vereditoMinimo(
      "educacao_minimo",
      params.minimoEducacao,
      anoFechado,
    ),
    pessoal: vereditoPessoal(params.pessoal?.statusLrf ?? null),
    emendas: vereditoNeutro(params.emendas, "emendas_recebidas"),
    arrecadacao: vereditoNeutro(params.arrecadacao, "arrecadacao_do_ano"),
    despesa: vereditoNeutro(params.despesa, "despesa_paga"),
    caixa: vereditoNeutro(params.caixa, "caixa_disponivel"),
  };
  return TEMAS_VEREDITO.flatMap((tema) => {
    const item = porTema[tema];
    return item ? [{ tema, ...item, grupo: grupoDoTom(item.tom) }] : [];
  });
}

/** Agrupa e ordena para o resumo: danger antes de warn, depois a ordem dos temas; grupo vazio some. */
export function agruparVereditos(vereditos: VereditoTema[]): GrupoVereditos[] {
  return ORDEM_GRUPOS.flatMap((grupo) => {
    const doGrupo = vereditos
      .filter((item) => item.grupo === grupo)
      .slice()
      .sort(
        (a, b) =>
          PRIORIDADE_TOM[a.tom] - PRIORIDADE_TOM[b.tom] ||
          TEMAS_VEREDITO.indexOf(a.tema) - TEMAS_VEREDITO.indexOf(b.tema),
      );
    return doGrupo.length > 0 ? [{ grupo, vereditos: doGrupo }] : [];
  });
}
