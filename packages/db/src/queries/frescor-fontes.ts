import { sql } from "kysely";
import { db } from "../client";

export type SituacaoFrescor =
  | "coleta_em_dia"
  | "coleta_atrasada"
  | "coleta_sem_registro"
  | "nao_monitorado";

/** Quão atrasada está a coleta: `leve` passou do prazo previsto; `grave` passou de `CICLOS_DE_ATRASO_GRAVE` ciclos da frequência da fonte. */
export type GravidadeAtraso = "nenhuma" | "leve" | "grave";

/** Dias de um ciclo de cada frequência do catálogo (`seed_fontes_coleta.csv`); `sob_demanda` não tem ciclo porque nunca atrasa. */
export const DIAS_POR_CICLO_DA_FREQUENCIA: Readonly<Record<string, number>> = {
  diaria: 1,
  semanal: 7,
  mensal: 30,
  anual: 365,
};

/** Atraso (além da tolerância) que passa de tantos ciclos é grave. */
export const CICLOS_DE_ATRASO_GRAVE = 2;

export type SituacaoDado =
  | "dado_recente"
  | "dado_defasado"
  | "periodo_nao_disponivel";

export type GranularidadePeriodo =
  | "dia"
  | "mes"
  | "bimestre"
  | "quadrimestre"
  | "semestre";

export interface FrescorFonteDTO {
  fonte: string;
  descricaoDados: string;
  /** Quem publica o dado; nulo nas fontes municipais e estaduais, cujo nome varia por portal. */
  nomeFonte: string | null;
  /** Página pública da fonte; nula quando não há página única. */
  urlFonte: string | null;
  /** Quem resolve o link na tela: nacional e federal usam `urlFonte`; estadual e municipal usam os dados do próprio portal. */
  esferaFonte: "nacional" | "federal" | "estadual" | "municipal";
  frequenciaEsperada: string;
  /** Timestamp ISO da última coleta; nulo quando a fonte não é monitorada. */
  ultimaColetaEm: string | null;
  /** Mede quando o portal buscou a fonte, não quando a fonte publicou dado novo. */
  situacao: SituacaoFrescor;
  /** Só `coleta_atrasada` tem gravidade; frequência fora do mapa nunca vira grave. */
  gravidadeAtraso: GravidadeAtraso;
  /** Fim do período mais recente publicado pela fonte (AAAA-MM-DD); nulo nas fontes sem período. */
  periodoMaisRecente: string | null;
  granularidadePeriodo: GranularidadePeriodo | null;
  /** Estimativa: compara o fim do período com a defasagem de publicação do catálogo (NÃO VERIFICADO). */
  situacaoDado: SituacaoDado;
}

export interface FrescorFonteLinha {
  fonte: string;
  descricao_dados: string;
  nome_fonte: string | null;
  url_fonte: string | null;
  esfera_fonte: FrescorFonteDTO["esferaFonte"];
  frequencia_esperada: string;
  situacao_monitoramento: string;
  ultima_coleta_em: Date | string | null;
  tolerancia_dias: number | null;
  periodo_mais_recente_fim: string | null;
  granularidade_periodo: GranularidadePeriodo | null;
  defasagem_publicacao_dias: number | null;
}

const MILISSEGUNDOS_POR_DIA = 86_400_000;

function diasEntreDatas(dataReferencia: string, dia: string) {
  return Math.round(
    (Date.parse(dataReferencia) - Date.parse(dia)) / MILISSEGUNDOS_POR_DIA,
  );
}

function diasDeCalendario(dataReferencia: string, ultimaColetaEm: Date) {
  return diasEntreDatas(
    dataReferencia,
    ultimaColetaEm.toISOString().slice(0, 10),
  );
}

function situacaoDoDado(
  linha: FrescorFonteLinha,
  dataReferencia: string,
): SituacaoDado {
  if (
    !linha.periodo_mais_recente_fim ||
    Number.isNaN(Date.parse(linha.periodo_mais_recente_fim)) ||
    linha.defasagem_publicacao_dias === null
  ) {
    return "periodo_nao_disponivel";
  }
  return diasEntreDatas(dataReferencia, linha.periodo_mais_recente_fim) >
    linha.defasagem_publicacao_dias
    ? "dado_defasado"
    : "dado_recente";
}

function situacaoDaFonte(
  linha: FrescorFonteLinha,
  ultimaColetaEm: Date | null,
  dataReferencia: string,
): SituacaoFrescor {
  if (linha.situacao_monitoramento === "sem_registro") {
    return "coleta_sem_registro";
  }
  if (linha.situacao_monitoramento !== "monitorado" || !ultimaColetaEm) {
    return "nao_monitorado";
  }
  if (linha.tolerancia_dias === null) return "coleta_em_dia";
  return diasDeCalendario(dataReferencia, ultimaColetaEm) >
    linha.tolerancia_dias
    ? "coleta_atrasada"
    : "coleta_em_dia";
}

function gravidadeDoAtraso(
  linha: FrescorFonteLinha,
  situacao: SituacaoFrescor,
  diasDesdeColeta: number | null,
): GravidadeAtraso {
  if (situacao !== "coleta_atrasada" || diasDesdeColeta === null) {
    return "nenhuma";
  }
  const diasPorCiclo = DIAS_POR_CICLO_DA_FREQUENCIA[linha.frequencia_esperada];
  if (linha.tolerancia_dias === null || diasPorCiclo === undefined) {
    return "leve";
  }
  const atrasoEmDias = diasDesdeColeta - linha.tolerancia_dias;
  return atrasoEmDias > CICLOS_DE_ATRASO_GRAVE * diasPorCiclo
    ? "grave"
    : "leve";
}

/**
 * Situação da coleta de cada fonte contra a data de referência (AAAA-MM-DD).
 * Dias decorridos usam a data UTC da coleta; a tolerância absorve o fuso.
 */
export function montarFrescorFontes(
  linhas: FrescorFonteLinha[],
  dataReferencia: string,
): FrescorFonteDTO[] {
  if (Number.isNaN(Date.parse(dataReferencia))) {
    throw new Error(`dataReferencia inválida: ${dataReferencia}`);
  }
  return linhas.map((linha) => {
    const monitorada = linha.situacao_monitoramento === "monitorado";
    const ultimaColetaEm =
      monitorada && linha.ultima_coleta_em
        ? new Date(linha.ultima_coleta_em)
        : null;
    const situacao = situacaoDaFonte(linha, ultimaColetaEm, dataReferencia);
    return {
      fonte: linha.fonte,
      descricaoDados: linha.descricao_dados,
      nomeFonte: linha.nome_fonte || null,
      urlFonte: linha.url_fonte || null,
      esferaFonte: linha.esfera_fonte,
      frequenciaEsperada: linha.frequencia_esperada,
      ultimaColetaEm: ultimaColetaEm?.toISOString() ?? null,
      situacao,
      gravidadeAtraso: gravidadeDoAtraso(
        linha,
        situacao,
        ultimaColetaEm
          ? diasDeCalendario(dataReferencia, ultimaColetaEm)
          : null,
      ),
      periodoMaisRecente: linha.periodo_mais_recente_fim || null,
      granularidadePeriodo: linha.granularidade_periodo || null,
      situacaoDado: situacaoDoDado(linha, dataReferencia),
    };
  });
}

export async function getFrescorFontes(
  portalSlug: string,
  dataReferencia: string,
): Promise<FrescorFonteDTO[]> {
  if (typeof portalSlug !== "string" || portalSlug.trim() === "") return [];

  const linhas = (await db
    .selectFrom("fct_coletas_por_fonte")
    .select([
      "fonte",
      "descricao_dados",
      "nome_fonte",
      "url_fonte",
      "esfera_fonte",
      "frequencia_esperada",
      "situacao_monitoramento",
      "ultima_coleta_em",
      "tolerancia_dias",
      sql<string | null>`periodo_mais_recente_fim::text`.as(
        "periodo_mais_recente_fim",
      ),
      "granularidade_periodo",
      "defasagem_publicacao_dias",
    ])
    .where("portal_slug", "=", portalSlug)
    .orderBy("fonte")
    .execute()) as FrescorFonteLinha[];

  return montarFrescorFontes(linhas, dataReferencia);
}
