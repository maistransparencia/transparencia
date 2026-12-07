import { db } from "../client";

export interface EntidadeSaldoCaixaDTO {
  poderOrgao: string;
  /** `prefeitura` ou `rpps_municipal` (seed_siconfi_poder_orgao); a regra do RPPS usa este campo, não o código. */
  classificacaoOrgao?: string | null;
  entidadeNome: string | null;
  cnpj: string | null;
  empresaId: string | null;
  grupoDestinacao: string;
  saldoCaixaBancos: number;
  saldoRecursosLivres: number;
  saldoRecursosVinculados: number;
  mesReferencia: number;
  dataReferencia: string;
  saldoCaixaAnoAnterior?: number | null;
  variacaoAnualPercentual?: number | null;
  saldoDescobertoFlag: boolean;
  recursosLivresNegativosFlag: boolean;
}

export interface SiconfiPosicaoFinanceiraDTO {
  portalSlug: string;
  ano: number;
  mesMaisRecente: number;
  dataHomologacao: string;
  totalCaixaGeral: number;
  totalRecursosLivres: number;
  totalRecursosVinculados: number;
  totalCaixaPrevidencia: number;
  totalRecursosPrevidencia: number;
  totalCaixaGeralAnoAnterior?: number | null;
  variacaoAnualPercentual?: number | null;
  hasSaldoDescoberto: boolean;
  hasRecursosLivresNegativos: boolean;
  entidades: EntidadeSaldoCaixaDTO[];
  previdencia: EntidadeSaldoCaixaDTO[];
  /** Resultado da conferência do caixa da Prefeitura (MSC) com o RGF no último fim de período até a competência. */
  statusReconciliacao: StatusReconciliacaoCaixa;
  /** De onde vem `totalOficial`: MSC (confere ou sem RGF) ou RGF (quando a MSC diverge). */
  fonteTotal: FonteTotalCaixa;
  /** Total de caixa da Prefeitura a exibir: sempre este, nunca `totalCaixaGeral` direto. */
  totalOficial: number;
  /** Ano e mês a que `totalOficial` se refere (fim do período do RGF, ou mês da MSC). */
  periodoReferencia: { ano: number; mes: number };
  /** Só é verdadeiro quando a divisão por fonte de recurso merece ser exibida (ver `avaliarDetalhamentoConfiavel`). */
  detalhamentoConfiavel: boolean;
}

export type StatusReconciliacaoCaixa = "confere" | "diverge" | "sem_referencia";
export type FonteTotalCaixa = "siconfi" | "rgf";

/** Fração do caixa total acima da qual o balde "sem fonte" torna a divisão por fonte sem sentido (0,5 = metade). */
export const LIMITE_SEM_FONTE_NO_DETALHAMENTO = 0.5;
/** Fração do caixa total a partir da qual um grupo vinculado negativo invalida o detalhamento. */
export const LIMITE_NEGATIVO_VINCULADO_RELEVANTE = 0.05;
/** Base anual (R$) abaixo da qual a variação percentual não é calculada: quase zero gera percentuais absurdos. */
export const BASE_MINIMA_VARIACAO_ANUAL = 100_000;

export interface LinhaReconciliacaoCaixa {
  ano: number;
  mesFimPeriodo: number;
  caixaSiconfiPrefeitura: number | null;
  caixaBrutaRgf: number | null;
  statusReconciliacao: StatusReconciliacaoCaixa;
}

/**
 * Último período com RGF até a competência (no mesmo ano ou em anos anteriores):
 * é a referência do total exibido no card, com nota de fonte e período.
 */
export const referenciaReconciliacao = (
  linhas: LinhaReconciliacaoCaixa[],
  ano: number,
  mes: number,
): LinhaReconciliacaoCaixa | null =>
  linhas
    .filter(
      (l) =>
        l.caixaBrutaRgf !== null &&
        (l.ano < ano || (l.ano === ano && l.mesFimPeriodo <= mes)),
    )
    .reduce<LinhaReconciliacaoCaixa | null>(
      (melhor, l) =>
        melhor === null ||
        l.ano * 100 + l.mesFimPeriodo > melhor.ano * 100 + melhor.mesFimPeriodo
          ? l
          : melhor,
      null,
    );

/**
 * Status de um mês do histórico: o do período em que ele fecha (o primeiro fim
 * de período do mesmo ano, 4, 8 ou 12, e 6 no semestral, maior ou igual ao mês).
 * Mês sem período correspondente fica `sem_referencia`; nada é herdado de outro período.
 */
export const statusDoPeriodoDoMes = (
  linhas: LinhaReconciliacaoCaixa[],
  ano: number,
  mes: number,
): StatusReconciliacaoCaixa => {
  const seguintes = linhas
    .filter((l) => l.ano === ano && l.mesFimPeriodo >= mes)
    .sort((a, b) => a.mesFimPeriodo - b.mesFimPeriodo);
  // Período sem RGF só vale quando nenhum período seguinte tem RGF (ex.: linhas 4 e 8 de um ano semestral).
  const escolhida =
    seguintes.find((l) => l.caixaBrutaRgf !== null) ?? seguintes[0];
  return escolhida?.statusReconciliacao ?? "sem_referencia";
};

export interface SaldoPorGrupoCaixa {
  grupoDestinacao: string;
  saldoCaixaBancos: number;
  saldoRecursosLivres: number;
  saldoRecursosVinculados: number;
}

/**
 * A divisão por fonte só é confiável quando: a MSC confere com o RGF; o caixa
 * total é positivo; o "sem fonte" não passa de `LIMITE_SEM_FONTE_NO_DETALHAMENTO`
 * do total; livres e vinculados somam não negativos; e nenhum grupo vinculado é
 * negativo acima de `LIMITE_NEGATIVO_VINCULADO_RELEVANTE` do total.
 */
export const avaliarDetalhamentoConfiavel = (
  statusReconciliacao: StatusReconciliacaoCaixa,
  grupos: SaldoPorGrupoCaixa[],
): boolean => {
  if (statusReconciliacao !== "confere") return false;
  const soma = (f: (g: SaldoPorGrupoCaixa) => number) =>
    grupos.reduce((acc, g) => acc + f(g), 0);
  const total = soma((g) => g.saldoCaixaBancos);
  if (total <= 0) return false;
  const semFonte = soma((g) =>
    g.grupoDestinacao === "sem_fonte" ? g.saldoCaixaBancos : 0,
  );
  if (Math.abs(semFonte) / total > LIMITE_SEM_FONTE_NO_DETALHAMENTO) {
    return false;
  }
  if (soma((g) => g.saldoRecursosLivres) < 0) return false;
  if (soma((g) => g.saldoRecursosVinculados) < 0) return false;
  return !grupos.some(
    (g) =>
      g.saldoRecursosVinculados < -LIMITE_NEGATIVO_VINCULADO_RELEVANTE * total,
  );
};

/** Variação percentual só quando a base não é quase zero; senão `null`. */
export const variacaoPercentualSegura = (
  atual: number,
  base: number | null,
): number | null => {
  if (base === null || Math.abs(base) < BASE_MINIMA_VARIACAO_ANUAL) {
    return null;
  }
  return Number((((atual - base) / Math.abs(base)) * 100).toFixed(1));
};

async function buscarLinhasReconciliacao(
  portalSlug: string,
  anos: number[],
): Promise<LinhaReconciliacaoCaixa[]> {
  const rows = await db
    .selectFrom("fct_caixa_reconciliacao_rgf")
    .select([
      "ano",
      "mes_fim_periodo",
      "caixa_siconfi_prefeitura",
      "caixa_bruta_rgf",
      "status_reconciliacao",
    ])
    .where("portal_slug", "=", portalSlug)
    .where("ano", "in", anos)
    .execute();
  return rows.map((r) => ({
    ano: Number(r.ano),
    mesFimPeriodo: Number(r.mes_fim_periodo),
    caixaSiconfiPrefeitura:
      r.caixa_siconfi_prefeitura === null
        ? null
        : Number(r.caixa_siconfi_prefeitura),
    caixaBrutaRgf:
      r.caixa_bruta_rgf === null ? null : Number(r.caixa_bruta_rgf),
    statusReconciliacao: r.status_reconciliacao as StatusReconciliacaoCaixa,
  }));
}

/** Maior de duas datas em texto (ISO): comparação de texto, não numérica. */
const dataMaisRecente = (a: string, b: string): string =>
  a.localeCompare(b) >= 0 ? a : b;

/**
 * Saldo a descoberto só existe quando o caixa total da entidade é negativo.
 * Livres ou vinculados negativos com caixa total positivo são efeito da
 * classificação por fonte de recurso (um grupo compensa o outro), não de
 * saídas acima das disponibilidades.
 */
export const temSaldoDescoberto = (saldoCaixaBancos: number): boolean =>
  saldoCaixaBancos < 0;

/**
 * Recursos livres negativos com caixa total positivo: a parte livre do caixa
 * está coberta por dinheiro vinculado. Não vale para o RPPS, cujo caixa é
 * todo vinculado por natureza (o negativo ali é resíduo de classificação).
 */
export const temRecursosLivresNegativos = (
  classificacaoOrgao: string | null | undefined,
  saldoCaixaBancos: number,
  saldoRecursosLivres: number,
): boolean =>
  classificacaoOrgao !== "rpps_municipal" &&
  saldoCaixaBancos >= 0 &&
  saldoRecursosLivres < 0;

/**
 * Alertas de uma entidade-grupo (fatia do caixa por destinação) considerando o
 * caixa total do mesmo poder/órgão:
 * - `sem_fonte` é balde residual de classificação (MSC): nunca alerta;
 * - grupo `livre` negativo com o total do poder positivo é "livres negativos
 *   cobertos por vinculados", aviso neutro e não saldo a descoberto.
 */
export const classificarAlertasCaixa = (
  entidade: EntidadeSaldoCaixaDTO,
  caixaTotalPoderOrgao: number,
): Pick<
  EntidadeSaldoCaixaDTO,
  "saldoDescobertoFlag" | "recursosLivresNegativosFlag"
> => {
  if (entidade.grupoDestinacao === "sem_fonte") {
    return { saldoDescobertoFlag: false, recursosLivresNegativosFlag: false };
  }
  if (
    entidade.grupoDestinacao === "livre" &&
    entidade.saldoCaixaBancos < 0 &&
    entidade.classificacaoOrgao !== "rpps_municipal" &&
    caixaTotalPoderOrgao >= 0
  ) {
    return { saldoDescobertoFlag: false, recursosLivresNegativosFlag: true };
  }
  return {
    saldoDescobertoFlag: entidade.saldoDescobertoFlag,
    recursosLivresNegativosFlag: entidade.recursosLivresNegativosFlag,
  };
};

function agruparEntidades(
  rowsList: Array<{
    poder_orgao: string;
    classificacao_orgao: string | null;
    entidade_nome: string | null;
    cnpj: string | null;
    empresa_id: string | null;
    grupo_destinacao: string;
    saldo_caixa_bancos: string | number | null;
    saldo_recursos_livres: string | number | null;
    saldo_recursos_vinculados: string | number | null;
    mes_referencia: number;
    data_referencia: string | Date | null;
  }>,
): Map<string, EntidadeSaldoCaixaDTO> {
  return rowsList.reduce<Map<string, EntidadeSaldoCaixaDTO>>((map, r) => {
    const nomeTratado = (() => {
      if (
        r.classificacao_orgao === "prefeitura" &&
        (r.grupo_destinacao === "previdencia" ||
          (r.entidade_nome ?? "").toLowerCase().trim() === "previdencia")
      ) {
        return "Recursos Previdenciários (Prefeitura)";
      }
      return r.entidade_nome ?? r.poder_orgao;
    })();

    const chave = `${r.poder_orgao}_${nomeTratado.trim().toLowerCase()}`;
    const existente = map.get(chave);
    const saldoCaixa = Number(r.saldo_caixa_bancos ?? 0);
    const saldoLivres = Number(r.saldo_recursos_livres ?? 0);
    const saldoVinculados = Number(r.saldo_recursos_vinculados ?? 0);
    const mesRef = Number(r.mes_referencia);
    const dataRef = r.data_referencia ? String(r.data_referencia) : "";

    if (existente) {
      const novoSaldoCaixa = Number(
        (existente.saldoCaixaBancos + saldoCaixa).toFixed(2),
      );
      const novoSaldoLivres = Number(
        (existente.saldoRecursosLivres + saldoLivres).toFixed(2),
      );
      const novoSaldoVinculados = Number(
        (existente.saldoRecursosVinculados + saldoVinculados).toFixed(2),
      );

      map.set(chave, {
        ...existente,
        cnpj: existente.cnpj ?? r.cnpj ?? null,
        empresaId:
          existente.empresaId ?? (r.empresa_id ? String(r.empresa_id) : null),
        saldoCaixaBancos: novoSaldoCaixa,
        saldoRecursosLivres: novoSaldoLivres,
        saldoRecursosVinculados: novoSaldoVinculados,
        mesReferencia: Math.max(existente.mesReferencia, mesRef),
        dataReferencia: dataMaisRecente(dataRef, existente.dataReferencia),
        grupoDestinacao:
          existente.grupoDestinacao !== r.grupo_destinacao
            ? "multiplos"
            : existente.grupoDestinacao,
        saldoDescobertoFlag: temSaldoDescoberto(novoSaldoCaixa),
        recursosLivresNegativosFlag: temRecursosLivresNegativos(
          r.classificacao_orgao,
          novoSaldoCaixa,
          novoSaldoLivres,
        ),
      });
    } else {
      map.set(chave, {
        poderOrgao: r.poder_orgao,
        classificacaoOrgao: r.classificacao_orgao,
        entidadeNome: nomeTratado,
        cnpj: r.cnpj ?? null,
        empresaId: r.empresa_id ? String(r.empresa_id) : null,
        grupoDestinacao: r.grupo_destinacao,
        saldoCaixaBancos: Number(saldoCaixa.toFixed(2)),
        saldoRecursosLivres: Number(saldoLivres.toFixed(2)),
        saldoRecursosVinculados: Number(saldoVinculados.toFixed(2)),
        mesReferencia: mesRef,
        dataReferencia: dataRef,
        saldoDescobertoFlag: temSaldoDescoberto(saldoCaixa),
        recursosLivresNegativosFlag: temRecursosLivresNegativos(
          r.classificacao_orgao,
          saldoCaixa,
          saldoLivres,
        ),
      });
    }
    return map;
  }, new Map());
}

export async function getSiconfiPosicaoFinanceira(
  portalSlug: string,
  ano: number,
  mes?: number,
): Promise<SiconfiPosicaoFinanceiraDTO | null> {
  if (mes !== undefined && (!Number.isInteger(mes) || mes < 1 || mes > 12)) {
    return null;
  }

  const query = (() => {
    const baseQuery = db
      .selectFrom("fct_saldo_caixa_siconfi")
      .select([
        "portal_slug",
        "ano",
        "mes_referencia",
        "poder_orgao",
        "grupo_destinacao",
        "empresa_id",
        "orgao_id",
        "orgao_nome",
        "entidade_nome",
        "cnpj",
        "data_referencia",
        "saldo_caixa_bancos",
        "saldo_recursos_livres",
        "saldo_recursos_vinculados",
        "ultima_competencia_flag",
        "classificacao_orgao",
      ])
      .where("portal_slug", "=", portalSlug)
      .where("ano", "in", [ano, ano - 1]);

    if (mes !== undefined) {
      return baseQuery.where("mes_referencia", "=", mes);
    }
    return baseQuery.where("ultima_competencia_flag", "=", true);
  })();

  const allRows = await query.orderBy("saldo_caixa_bancos", "desc").execute();

  const rowsAtual = allRows.filter((r) => Number(r.ano) === ano);
  if (rowsAtual.length === 0) return null;

  const rowsAnterior = allRows.filter((r) => Number(r.ano) === ano - 1);

  const entidadesAgrupadasMap = agruparEntidades(rowsAtual);
  const entidadesAnteriorMap = agruparEntidades(rowsAnterior);

  const isPrevidencia = (ent: EntidadeSaldoCaixaDTO) =>
    ent.classificacaoOrgao === "rpps_municipal";

  const caixaTotalPorPoderOrgao = Array.from(
    entidadesAgrupadasMap.values(),
  ).reduce<Record<string, number>>(
    (acc, ent) => ({
      ...acc,
      [ent.poderOrgao]: (acc[ent.poderOrgao] ?? 0) + ent.saldoCaixaBancos,
    }),
    {},
  );

  const mesMaisRecente = Array.from(entidadesAgrupadasMap.values()).reduce(
    (max, ent) => Math.max(max, ent.mesReferencia),
    0,
  );

  const linhasReconciliacao = await buscarLinhasReconciliacao(portalSlug, [
    ano,
    ano - 1,
  ]);
  const referenciaAtual = referenciaReconciliacao(
    linhasReconciliacao,
    ano,
    mesMaisRecente,
  );
  const referenciaAnterior = referenciaReconciliacao(
    linhasReconciliacao,
    ano - 1,
    mesMaisRecente,
  );
  const statusReconciliacao: StatusReconciliacaoCaixa =
    referenciaAtual?.statusReconciliacao ?? "sem_referencia";
  const anoAnteriorConfere =
    statusReconciliacao === "confere" &&
    referenciaAnterior?.statusReconciliacao === "confere" &&
    referenciaAnterior.ano === ano - 1;

  const gruposPrefeitura = rowsAtual
    .filter((r) => r.classificacao_orgao === "prefeitura")
    .map((r) => ({
      grupoDestinacao: r.grupo_destinacao,
      saldoCaixaBancos: Number(r.saldo_caixa_bancos ?? 0),
      saldoRecursosLivres: Number(r.saldo_recursos_livres ?? 0),
      saldoRecursosVinculados: Number(r.saldo_recursos_vinculados ?? 0),
    }));
  const detalhamentoConfiavel = avaliarDetalhamentoConfiavel(
    statusReconciliacao,
    gruposPrefeitura,
  );

  const todasEntidades = Array.from(entidadesAgrupadasMap.entries())
    .map(([chave, entidadeBruta]) => {
      const classificada = {
        ...entidadeBruta,
        ...classificarAlertasCaixa(
          entidadeBruta,
          caixaTotalPorPoderOrgao[entidadeBruta.poderOrgao] ?? 0,
        ),
      };
      // Selos de atenção só valem para a Prefeitura quando a divisão por fonte é confiável.
      const ent =
        detalhamentoConfiavel || isPrevidencia(classificada)
          ? classificada
          : {
              ...classificada,
              saldoDescobertoFlag: false,
              recursosLivresNegativosFlag: false,
            };
      const anterior = entidadesAnteriorMap.get(chave);
      const saldoAnterior = anterior ? anterior.saldoCaixaBancos : null;
      const variacaoAnualPercentual =
        anoAnteriorConfere && detalhamentoConfiavel
          ? variacaoPercentualSegura(ent.saldoCaixaBancos, saldoAnterior)
          : null;

      return {
        ...ent,
        saldoCaixaAnoAnterior: saldoAnterior,
        variacaoAnualPercentual,
      };
    })
    .sort((a, b) => b.saldoCaixaBancos - a.saldoCaixaBancos);

  const entidades = todasEntidades.filter((ent) => !isPrevidencia(ent));
  const previdencia = todasEntidades.filter((ent) => isPrevidencia(ent));

  const somarTotais = (lista: EntidadeSaldoCaixaDTO[]) =>
    lista.reduce(
      (acc, ent) => ({
        caixaGeral: acc.caixaGeral + ent.saldoCaixaBancos,
        recursosLivres: acc.recursosLivres + ent.saldoRecursosLivres,
        recursosVinculados:
          acc.recursosVinculados + ent.saldoRecursosVinculados,
      }),
      { caixaGeral: 0, recursosLivres: 0, recursosVinculados: 0 },
    );

  const totaisExecutivo = somarTotais(entidades);
  const totaisPrevidencia = somarTotais(previdencia);

  const entidadesAnteriorLista = Array.from(
    entidadesAnteriorMap.values(),
  ).filter((ent) => !isPrevidencia(ent));
  const totalCaixaGeralAnoAnterior =
    rowsAnterior.length > 0
      ? Number(somarTotais(entidadesAnteriorLista).caixaGeral.toFixed(2))
      : null;
  const variacaoAnualGeralPct = anoAnteriorConfere
    ? variacaoPercentualSegura(
        totaisExecutivo.caixaGeral,
        totalCaixaGeralAnoAnterior,
      )
    : null;

  const dataHomologacao = todasEntidades.reduce(
    (latest, ent) => dataMaisRecente(ent.dataReferencia, latest),
    "",
  );

  const hasSaldoDescoberto =
    detalhamentoConfiavel &&
    (entidades.some((e) => e.saldoDescobertoFlag) ||
      temSaldoDescoberto(totaisExecutivo.caixaGeral));

  const totalCaixaGeral = Number(totaisExecutivo.caixaGeral.toFixed(2));
  const usaRgf =
    statusReconciliacao === "diverge" && referenciaAtual?.caixaBrutaRgf != null;
  const totalOficial = usaRgf
    ? Number(referenciaAtual.caixaBrutaRgf)
    : totalCaixaGeral;
  const periodoReferencia =
    usaRgf && referenciaAtual
      ? { ano: referenciaAtual.ano, mes: referenciaAtual.mesFimPeriodo }
      : { ano, mes: mesMaisRecente };

  return {
    portalSlug,
    ano,
    mesMaisRecente,
    dataHomologacao,
    totalCaixaGeral,
    totalRecursosLivres: Number(totaisExecutivo.recursosLivres.toFixed(2)),
    totalRecursosVinculados: Number(
      totaisExecutivo.recursosVinculados.toFixed(2),
    ),
    totalCaixaPrevidencia: Number(totaisPrevidencia.caixaGeral.toFixed(2)),
    totalRecursosPrevidencia: Number(
      totaisPrevidencia.recursosVinculados.toFixed(2),
    ),
    totalCaixaGeralAnoAnterior,
    variacaoAnualPercentual: variacaoAnualGeralPct,
    hasSaldoDescoberto,
    hasRecursosLivresNegativos:
      detalhamentoConfiavel &&
      entidades.some((e) => e.recursosLivresNegativosFlag),
    entidades,
    previdencia,
    statusReconciliacao,
    fonteTotal: usaRgf ? "rgf" : "siconfi",
    totalOficial,
    periodoReferencia,
    detalhamentoConfiavel,
  };
}

export interface SiconfiEvolucaoMensalPontoDTO {
  mesReferencia: number;
  mesAbreviado: string;
  mesNome: string;
  saldoCaixaBancos: number;
  saldoRecursosLivres: number;
  saldoRecursosVinculados: number;
  /** `sem_referencia` quando o mês não pôde ser conferido com o RGF; `null` no RPPS, que não passa por essa conferência. */
  statusReconciliacao: StatusReconciliacaoCaixa | null;
}

export interface SiconfiEvolucaoMensalDTO {
  portalSlug: string;
  ano: number;
  pontos: SiconfiEvolucaoMensalPontoDTO[];
  /** Algum mês da série ainda não foi conferido com o RGF (mesma nota do card). */
  temMesesNaoConferidos: boolean;
  mediaRecursosLivres: number;
  minRecursosLivres: number;
  mesMinRecursosLivres: number;
  maxRecursosLivres: number;
  mesMaxRecursosLivres: number;
  variacaoIntraAnualLivresPct: number | null;
  queimaPicoRecursosLivres: number;
}

const MESES_MAP: Record<number, { nome: string; abrev: string }> = {
  1: { nome: "Janeiro", abrev: "Jan" },
  2: { nome: "Fevereiro", abrev: "Fev" },
  3: { nome: "Março", abrev: "Mar" },
  4: { nome: "Abril", abrev: "Abr" },
  5: { nome: "Maio", abrev: "Mai" },
  6: { nome: "Junho", abrev: "Jun" },
  7: { nome: "Julho", abrev: "Jul" },
  8: { nome: "Agosto", abrev: "Ago" },
  9: { nome: "Setembro", abrev: "Set" },
  10: { nome: "Outubro", abrev: "Out" },
  11: { nome: "Novembro", abrev: "Nov" },
  12: { nome: "Dezembro", abrev: "Dez" },
};

export async function getSiconfiEvolucaoMensal(
  portalSlug: string,
  ano: number,
  scope: "executivo" | "previdencia" = "executivo",
): Promise<SiconfiEvolucaoMensalDTO | null> {
  const query = db
    .selectFrom("fct_saldo_caixa_siconfi")
    .select([
      "mes_referencia",
      "poder_orgao",
      "saldo_caixa_bancos",
      "saldo_recursos_livres",
      "saldo_recursos_vinculados",
    ])
    .where("portal_slug", "=", portalSlug)
    .where("ano", "=", ano);

  const filteredQuery = (() => {
    if (scope === "previdencia") {
      return query.where("classificacao_orgao", "=", "rpps_municipal");
    }
    return query.where("classificacao_orgao", "=", "prefeitura");
  })();

  const todasRows = await filteredQuery.execute();
  // O histórico da Prefeitura deixa de fora os meses cuja posição diverge do RGF; os sem RGF entram marcados como não conferidos. O RPPS não tem RGF próprio.
  const linhasReconciliacao =
    scope === "executivo"
      ? await buscarLinhasReconciliacao(portalSlug, [ano])
      : [];
  const statusDoMes = (mes: number): StatusReconciliacaoCaixa | null =>
    scope === "previdencia"
      ? null
      : statusDoPeriodoDoMes(linhasReconciliacao, ano, mes);
  const rows = todasRows.filter(
    (row) => statusDoMes(Number(row.mes_referencia)) !== "diverge",
  );
  if (rows.length === 0) {
    return null;
  }

  const mesesMap = rows.reduce<
    Map<
      number,
      {
        caixa: number;
        livres: number;
        vinculados: number;
      }
    >
  >((acc, row) => {
    const mes = Number(row.mes_referencia);
    const atual = acc.get(mes) ?? { caixa: 0, livres: 0, vinculados: 0 };
    acc.set(mes, {
      caixa: Number(
        (atual.caixa + Number(row.saldo_caixa_bancos ?? 0)).toFixed(2),
      ),
      livres: Number(
        (atual.livres + Number(row.saldo_recursos_livres ?? 0)).toFixed(2),
      ),
      vinculados: Number(
        (atual.vinculados + Number(row.saldo_recursos_vinculados ?? 0)).toFixed(
          2,
        ),
      ),
    });
    return acc;
  }, new Map());

  const mesesOrdenados = Array.from(mesesMap.keys()).sort((a, b) => a - b);
  if (mesesOrdenados.length === 0) {
    return null;
  }

  const pontos: SiconfiEvolucaoMensalPontoDTO[] = mesesOrdenados.map((mes) => {
    const dados = mesesMap.get(mes) ?? { caixa: 0, livres: 0, vinculados: 0 };
    const infoMes = MESES_MAP[mes] ?? {
      nome: `Mês ${String(mes).padStart(2, "0")}`,
      abrev: `M${String(mes).padStart(2, "0")}`,
    };
    return {
      mesReferencia: mes,
      mesNome: infoMes.nome,
      mesAbreviado: infoMes.abrev,
      saldoCaixaBancos: dados.caixa,
      saldoRecursosLivres: dados.livres,
      saldoRecursosVinculados: dados.vinculados,
      statusReconciliacao: statusDoMes(mes),
    };
  });

  const somaLivres = pontos.reduce((acc, p) => acc + p.saldoRecursosLivres, 0);
  const mediaRecursosLivres = Number((somaLivres / pontos.length).toFixed(2));

  const pontoMin = pontos.reduce((min, p) =>
    p.saldoRecursosLivres < min.saldoRecursosLivres ? p : min,
  );
  const pontoMax = pontos.reduce((max, p) =>
    p.saldoRecursosLivres > max.saldoRecursosLivres ? p : max,
  );

  const primeiro = pontos[0];
  const ultimo = pontos[pontos.length - 1];

  const variacaoIntraAnualLivresPct = (() => {
    if (pontos.length < 2 || !primeiro || primeiro.saldoRecursosLivres === 0) {
      return null;
    }
    const diff = ultimo.saldoRecursosLivres - primeiro.saldoRecursosLivres;
    return Number(
      ((diff / Math.abs(primeiro.saldoRecursosLivres)) * 100).toFixed(1),
    );
  })();

  const queimaPicoRecursosLivres = Number(
    Math.max(
      0,
      pontoMax.saldoRecursosLivres - ultimo.saldoRecursosLivres,
    ).toFixed(2),
  );

  return {
    portalSlug,
    ano,
    pontos,
    temMesesNaoConferidos: pontos.some(
      (p) => p.statusReconciliacao === "sem_referencia",
    ),
    mediaRecursosLivres,
    minRecursosLivres: pontoMin.saldoRecursosLivres,
    mesMinRecursosLivres: pontoMin.mesReferencia,
    maxRecursosLivres: pontoMax.saldoRecursosLivres,
    mesMaxRecursosLivres: pontoMax.mesReferencia,
    variacaoIntraAnualLivresPct,
    queimaPicoRecursosLivres,
  };
}
