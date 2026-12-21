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
  "licitacoes",
] as const;

export type TemaVeredito = (typeof TEMAS_VEREDITO)[number];

/** Códigos de veredito de cada tema; um código novo aqui quebra o typecheck da UI até ganhar texto. */
export interface CodigosVereditoPorTema {
  saude:
    | "saude_minimo_cumprido"
    | "saude_minimo_nao_cumprido"
    | "saude_minimo_em_andamento";
  obras: "obras_paradas" | "obras_em_andamento";
  ideb: "ideb_sem_comparacao" | "ideb_subiu" | "ideb_caiu" | "ideb_igual";
  minimo_educacao:
    | "educacao_minimo_cumprido"
    | "educacao_minimo_nao_cumprido"
    | "educacao_minimo_em_andamento";
  pessoal:
    | "pessoal_acima_do_limite"
    | "pessoal_acima_prudencial"
    | "pessoal_abaixo_prudencial";
  emendas: "emendas_recebidas";
  arrecadacao: "arrecadacao_do_ano";
  despesa: "despesa_paga";
  caixa: "caixa_disponivel";
  licitacoes: "licitacoes_do_ano";
}

export type CodigoVeredito = CodigosVereditoPorTema[TemaVeredito];

/** Veredito de um tema, discriminado por `tema`: o código só pode ser um dos do tema. */
export type VereditoTema = {
  [T in TemaVeredito]: {
    tema: T;
    tom: TomVeredito;
    /** Código em lowercase snake_case; a UI o traduz no texto do veredito. */
    codigoVeredito: CodigosVereditoPorTema[T];
    grupo: GrupoVeredito;
  };
}[TemaVeredito];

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
  licitacoes?: boolean;
}

/** Veredito de um tema antes do grupo: o código só pode ser um dos do tema. */
interface VereditoSemGrupo<T extends TemaVeredito> {
  tom: TomVeredito;
  codigoVeredito: CodigosVereditoPorTema[T];
}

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

const veredito = <T extends TemaVeredito>(
  tom: TomVeredito,
  codigoVeredito: CodigosVereditoPorTema[T],
): VereditoSemGrupo<T> => ({ tom, codigoVeredito });

const vereditoPessoal = (
  statusLrf: StatusLrfPessoal | null,
): VereditoSemGrupo<"pessoal"> | null => {
  if (statusLrf === null) return null;
  if (statusLrf === "excedido") {
    return veredito<"pessoal">("danger", "pessoal_acima_do_limite");
  }
  if (statusLrf === "prudencial") {
    return veredito<"pessoal">("warn", "pessoal_acima_prudencial");
  }
  return veredito<"pessoal">("ok", "pessoal_abaixo_prudencial");
};

const vereditoObras = (
  resumo: CalcularVereditosCidadeParams["obras"],
): VereditoSemGrupo<"obras"> | null => {
  if (!resumo || resumo.totalObras === 0) return null;
  return resumo.paralisadas > 0
    ? veredito<"obras">("warn", "obras_paradas")
    : veredito<"obras">("neutro", "obras_em_andamento");
};

export type EstadoMinimoLegal = "normal" | "parcial" | "abaixo" | "incompleto";

/**
 * Estado do mínimo constitucional (saúde ou educação): abaixo do mínimo só é
 * "abaixo" com o ano encerrado; antes disso é "parcial" (em andamento).
 */
export const estadoDoMinimoLegal = (
  resultado: ResultadoMinimo | (string & {}) | null | undefined,
  anoFechado: boolean,
): EstadoMinimoLegal | null => {
  if (resultado === "cumpriu") return "normal";
  if (resultado === "abaixo") return anoFechado ? "abaixo" : "parcial";
  if (resultado === "parcial") return "parcial";
  if (resultado === "dados_incompletos") return "incompleto";
  return null;
};

/** Despesa com pessoal em alerta quando o percentual alcança o limite prudencial (LRF art. 22, parágrafo único). */
export const pessoalAcimaDoPrudencial = (
  percentualDespesaPessoal: number,
  limitePrudencial: number,
): boolean => percentualDespesaPessoal >= limitePrudencial;

/** Mesma regra para saúde e educação; `codigos` só distingue o código de cada tema. */
const vereditoMinimo = <T extends "saude" | "minimo_educacao">(
  codigos: {
    cumprido: CodigosVereditoPorTema[T];
    naoCumprido: CodigosVereditoPorTema[T];
    emAndamento: CodigosVereditoPorTema[T];
  },
  minimo: { resultado: ResultadoMinimo } | null | undefined,
  anoFechado: boolean,
): VereditoSemGrupo<T> | null => {
  const estado = estadoDoMinimoLegal(minimo?.resultado, anoFechado);
  if (estado === "normal") return veredito<T>("ok", codigos.cumprido);
  if (estado === "abaixo") return veredito<T>("warn", codigos.naoCumprido);
  if (estado === "parcial") return veredito<T>("neutro", codigos.emAndamento);
  return null;
};

const CODIGOS_MINIMO_SAUDE = {
  cumprido: "saude_minimo_cumprido",
  naoCumprido: "saude_minimo_nao_cumprido",
  emAndamento: "saude_minimo_em_andamento",
} as const;

const CODIGOS_MINIMO_EDUCACAO = {
  cumprido: "educacao_minimo_cumprido",
  naoCumprido: "educacao_minimo_nao_cumprido",
  emAndamento: "educacao_minimo_em_andamento",
} as const;

const vereditoIdeb = (
  ideb: CalcularVereditosCidadeParams["ideb"],
): VereditoSemGrupo<"ideb"> | null => {
  if (!ideb || ideb.atual === null) return null;
  if (ideb.anterior === null) {
    return veredito<"ideb">("neutro", "ideb_sem_comparacao");
  }
  if (ideb.atual > ideb.anterior) return veredito<"ideb">("ok", "ideb_subiu");
  if (ideb.atual < ideb.anterior) return veredito<"ideb">("warn", "ideb_caiu");
  return veredito<"ideb">("neutro", "ideb_igual");
};

const vereditoNeutro = <
  T extends "emendas" | "arrecadacao" | "despesa" | "caixa" | "licitacoes",
>(
  presente: boolean | undefined,
  codigoVeredito: CodigosVereditoPorTema[T],
): VereditoSemGrupo<T> | null =>
  presente ? veredito<T>("neutro", codigoVeredito) : null;

/** Liga o tema ao veredito e calcula o grupo pelo tom; tema sem valor não gera linha. */
const entrada = <T extends TemaVeredito>(
  tema: T,
  item: VereditoSemGrupo<T> | null,
): Array<{
  tema: T;
  tom: TomVeredito;
  codigoVeredito: CodigosVereditoPorTema[T];
  grupo: GrupoVeredito;
}> =>
  item
    ? [
        {
          tema,
          tom: item.tom,
          codigoVeredito: item.codigoVeredito,
          grupo: grupoDoTom(item.tom),
        },
      ]
    : [];

/**
 * Veredito por tema da home: fonte única do resumo da cidade e do selo de cada card.
 * Só gera linha para tema com valor; o grupo sai do tom, nunca é informado à mão.
 */
export function calcularVereditosCidade(
  params: CalcularVereditosCidadeParams,
): VereditoTema[] {
  const anoFechado = params.anoExercicio < params.anoAtual;
  // A ordem segue TEMAS_VEREDITO (coberta por teste); cada tema só aceita códigos próprios.
  return [
    ...entrada(
      "saude",
      vereditoMinimo<"saude">(
        CODIGOS_MINIMO_SAUDE,
        params.minimoSaude,
        anoFechado,
      ),
    ),
    ...entrada("obras", vereditoObras(params.obras)),
    ...entrada("ideb", vereditoIdeb(params.ideb)),
    ...entrada(
      "minimo_educacao",
      vereditoMinimo<"minimo_educacao">(
        CODIGOS_MINIMO_EDUCACAO,
        params.minimoEducacao,
        anoFechado,
      ),
    ),
    ...entrada("pessoal", vereditoPessoal(params.pessoal?.statusLrf ?? null)),
    ...entrada(
      "emendas",
      vereditoNeutro<"emendas">(params.emendas, "emendas_recebidas"),
    ),
    ...entrada(
      "arrecadacao",
      vereditoNeutro<"arrecadacao">(params.arrecadacao, "arrecadacao_do_ano"),
    ),
    ...entrada(
      "despesa",
      vereditoNeutro<"despesa">(params.despesa, "despesa_paga"),
    ),
    ...entrada(
      "caixa",
      vereditoNeutro<"caixa">(params.caixa, "caixa_disponivel"),
    ),
    ...entrada(
      "licitacoes",
      vereditoNeutro<"licitacoes">(params.licitacoes, "licitacoes_do_ano"),
    ),
  ];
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
