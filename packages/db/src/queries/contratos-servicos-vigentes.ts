import { sql } from "kysely";
import { db } from "../client";

export type StatusExecucaoContrato =
  | "em_execucao"
  | "concluido"
  | "inexecutado";

export interface ContratoServicoVigente {
  contratoServicoId?: string;
  portalSlug: string;
  empresaId?: string;
  orgaoNome?: string | null;
  ano?: number;
  contratoNumero?: string;
  licitacaoNumero?: string | null;
  licitacaoAno?: number | null;
  fontePrincipal?: string | null;
  fontesRecursos?: string | null;
  programaNome?: string | null;
  projetoAtividadeNome?: string | null;
  funcaoNome?: string | null;
  fornecedorNome: string;
  fornecedorCnpj: string;
  objetoDescricao: string;
  dataInicio: string | null;
  vencimentoAtual: string | null;
  valorContrato?: number;
  valorAditado?: number;
  totalEmpenhado: number;
  /** Caixa do ano: liquidado do exercício mais o de restos a pagar. */
  totalLiquidado: number;
  /** Caixa do ano: pago do exercício mais o de restos a pagar. */
  totalPago: number;
  /** Entregue na mesma base do reservado (exercício; sem empenho do ano, restos a pagar). */
  totalLiquidadoBaseEmpenhado: number;
  /** Pago na mesma base do reservado. */
  totalPagoBaseEmpenhado: number;
  /** De onde vem o reservado: empenho do ano ou, sem ele, restos a pagar de anos anteriores. */
  origemReservado: OrigemReservadoContrato;
  /** Reservado menos pago, na mesma base. */
  saldoPendente: number;
  /** Entregue e ainda não pago (liquidado menos pago, na mesma base): conta já reconhecida. */
  entregueNaoPago: number;
  /** Pago sobre reservado, na mesma base. */
  percentualPago: number;
  /** Primeiro e último ano com dados do contrato no portal (todos os exercícios em que esteve vigente). */
  anoInicioDados?: number;
  anoFimDados?: number;
  /** Reservado desde o início: só o empenho de cada ano, sem os restos (que repetiriam o empenho antigo). */
  totalEmpenhadoDesdeInicio?: number;
  /** Pago desde o início: caixa de cada ano, com os restos a pagar. */
  totalPagoDesdeInicio?: number;
  /** Valor original mais os aditivos informados pela Prefeitura (soma calculada, não um campo da fonte). */
  valorContratadoComAditivos?: number;
  /** Pago desde o início sobre o valor contratado com aditivos. */
  percentualPagoDoContratado?: number;
  /** Parte do reservado desde o início que veio pelo número do processo; o resto foi rateado pelo fornecedor. */
  totalEmpenhadoDesdeInicioPeloProcesso?: number;
  /** Algum ano do contrato teve o reservado rateado pelo fornecedor: o total é estimado. */
  desdeInicioEstimado?: boolean;
  /** O pago desde o início inclui restos a pagar sem número do processo: não bate com a tabela do processo. */
  pagoIncluiRestosSemProcesso?: boolean;
  /** Como o reservado do ano chegou ao contrato: pelo número do processo ou rateado pelo fornecedor. */
  vinculoReservado: VinculoReservadoContrato;
  statusExecucao: StatusExecucaoContrato;
}

export type OrigemReservadoContrato =
  | "exercicio"
  | "restos_a_pagar"
  | "sem_empenho";

export type VinculoReservadoContrato =
  | "processo"
  | "fornecedor"
  | "sem_empenho";

function toIsoDateString(val: unknown): string | null {
  if (!val) return null;
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  const str = String(val);
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
  return null;
}

type ContratoRow = {
  contrato_servico_id?: string | number | null;
  portal_slug?: string | null;
  empresa_id?: string | number | null;
  orgao_nome?: string | null;
  ano?: string | number | null;
  contrato_numero?: string | null;
  licitacao_numero?: string | null;
  licitacao_ano?: string | number | null;
  fonte_principal?: string | null;
  fontes_recursos?: string | null;
  programa_nome?: string | null;
  projeto_atividade_nome?: string | null;
  funcao_nome?: string | null;
  fornecedor_nome?: string | null;
  fornecedor_cnpj?: string | null;
  objeto_descricao?: string | null;
  data_inicio?: string | Date | null;
  vencimento_atual?: string | Date | null;
  valor_contrato?: string | number | null;
  valor_aditado?: string | number | null;
  total_empenhado?: string | number | null;
  total_liquidado?: string | number | null;
  total_pago?: string | number | null;
  total_liquidado_base_empenhado?: string | number | null;
  total_pago_base_empenhado?: string | number | null;
  origem_reservado?: string | null;
  ano_inicio_dados?: string | number | null;
  ano_fim_dados?: string | number | null;
  total_empenhado_desde_inicio?: string | number | null;
  total_pago_desde_inicio?: string | number | null;
  total_empenhado_desde_inicio_pelo_processo?: string | number | null;
  desde_inicio_estimado?: boolean | null;
  pago_inclui_restos_sem_processo?: boolean | null;
  vinculo_reservado?: string | null;
  status_execucao?: string | null;
};

function mapRowToContratoServicoVigente(
  row: ContratoRow,
): ContratoServicoVigente {
  const valorContrato = Number(row.valor_contrato ?? 0);
  const totalEmpenhado = Number(row.total_empenhado ?? 0);
  const totalLiquidado = Number(row.total_liquidado ?? 0);
  const totalPago = Number(row.total_pago ?? 0);
  // Sem as colunas da mesma base (fallback direto em fct_contratos), vale o caixa do ano.
  const totalLiquidadoBaseEmpenhado = Number(
    row.total_liquidado_base_empenhado ?? totalLiquidado,
  );
  const totalPagoBaseEmpenhado = Number(
    row.total_pago_base_empenhado ?? totalPago,
  );
  const valorAditado = Number(row.valor_aditado ?? 0);
  const saldoPendente = Math.max(0, totalEmpenhado - totalPagoBaseEmpenhado);
  const entregueNaoPago = Math.max(
    0,
    totalLiquidadoBaseEmpenhado - totalPagoBaseEmpenhado,
  );
  const percentualPago =
    totalEmpenhado > 0 ? (totalPagoBaseEmpenhado / totalEmpenhado) * 100 : 0;
  // Sem a coluna (fallback em fct_contratos), o reservado é tratado como do ano.
  const origemReservado: OrigemReservadoContrato = (() => {
    if (row.origem_reservado === "restos_a_pagar") return "restos_a_pagar";
    if (row.origem_reservado === "sem_empenho") return "sem_empenho";
    return "exercicio";
  })();

  const vencimentoAtualStr = toIsoDateString(row.vencimento_atual);
  const rowAno = Number(row.ano ?? 0);
  const rawStatus = row.status_execucao ? String(row.status_execucao) : "";
  const statusExecucao: StatusExecucaoContrato = (() => {
    if (rawStatus === "inexecutado") return "inexecutado";
    if (rawStatus === "concluido") return "concluido";
    return "em_execucao";
  })();

  return {
    contratoServicoId:
      row.contrato_servico_id != null
        ? String(row.contrato_servico_id)
        : undefined,
    portalSlug: row.portal_slug != null ? String(row.portal_slug) : "",
    empresaId: row.empresa_id != null ? String(row.empresa_id) : undefined,
    orgaoNome: row.orgao_nome != null ? String(row.orgao_nome) : undefined,
    ano: rowAno,
    contratoNumero:
      row.contrato_numero != null ? String(row.contrato_numero) : undefined,
    licitacaoNumero:
      row.licitacao_numero != null ? String(row.licitacao_numero) : undefined,
    licitacaoAno:
      row.licitacao_ano != null && !Number.isNaN(Number(row.licitacao_ano))
        ? Number(row.licitacao_ano)
        : undefined,
    fontePrincipal:
      row.fonte_principal != null ? String(row.fonte_principal) : undefined,
    fontesRecursos:
      row.fontes_recursos != null ? String(row.fontes_recursos) : undefined,
    programaNome:
      row.programa_nome != null ? String(row.programa_nome) : undefined,
    projetoAtividadeNome:
      row.projeto_atividade_nome != null
        ? String(row.projeto_atividade_nome)
        : undefined,
    funcaoNome: row.funcao_nome != null ? String(row.funcao_nome) : undefined,
    fornecedorNome:
      row.fornecedor_nome != null ? String(row.fornecedor_nome) : "",
    fornecedorCnpj:
      row.fornecedor_cnpj != null ? String(row.fornecedor_cnpj) : "",
    objetoDescricao:
      row.objeto_descricao != null ? String(row.objeto_descricao) : "",
    dataInicio: toIsoDateString(row.data_inicio),
    vencimentoAtual: vencimentoAtualStr,
    valorContrato: valorContrato > 0 ? valorContrato : undefined,
    valorAditado: valorAditado > 0 ? valorAditado : undefined,
    totalEmpenhado,
    totalLiquidado,
    totalPago,
    totalLiquidadoBaseEmpenhado,
    totalPagoBaseEmpenhado,
    origemReservado,
    saldoPendente,
    entregueNaoPago,
    percentualPago,
    anoInicioDados: optionalNumber(row.ano_inicio_dados),
    anoFimDados: optionalNumber(row.ano_fim_dados),
    totalEmpenhadoDesdeInicio: optionalNumber(row.total_empenhado_desde_inicio),
    totalPagoDesdeInicio: optionalNumber(row.total_pago_desde_inicio),
    ...contratadoComAditivos(
      valorContrato,
      valorAditado,
      optionalNumber(row.total_pago_desde_inicio),
    ),
    totalEmpenhadoDesdeInicioPeloProcesso: optionalNumber(
      row.total_empenhado_desde_inicio_pelo_processo,
    ),
    pagoIncluiRestosSemProcesso:
      row.pago_inclui_restos_sem_processo == null
        ? undefined
        : Boolean(row.pago_inclui_restos_sem_processo),
    desdeInicioEstimado:
      row.desde_inicio_estimado == null
        ? undefined
        : Boolean(row.desde_inicio_estimado),
    // Sem a coluna (fallback em fct_contratos), o vínculo não é conhecido; tratado como processo, sem nota de estimativa.
    vinculoReservado: (() => {
      if (row.vinculo_reservado === "fornecedor") return "fornecedor";
      if (row.vinculo_reservado === "sem_empenho") return "sem_empenho";
      return "processo";
    })(),
    statusExecucao,
  };
}

function contratadoComAditivos(
  valorContrato: number,
  valorAditado: number,
  totalPagoDesdeInicio: number | undefined,
): Pick<
  ContratoServicoVigente,
  "valorContratadoComAditivos" | "percentualPagoDoContratado"
> {
  // Aditivo negativo (supressão) reduz o valor contratado.
  const valorContratadoComAditivos = valorContrato + valorAditado;
  if (valorContratadoComAditivos <= 0) return {};
  return {
    valorContratadoComAditivos,
    percentualPagoDoContratado:
      totalPagoDesdeInicio === undefined
        ? undefined
        : (totalPagoDesdeInicio / valorContratadoComAditivos) * 100,
  };
}

function optionalNumber(val: string | number | null | undefined) {
  return val == null ? undefined : Number(val);
}

/**
 * Totais do contrato em todos os exercícios do mart (grão contrato × ano), agregados antes do join (Regra 22).
 * O entregue fica de fora: nos restos a pagar, o liquidado repete o que já tinha sido entregue no ano anterior.
 */
function historicoDoContrato(portalSlug: string, anoLimite?: number) {
  const query = db
    .selectFrom("fct_contratos_servicos_vigentes")
    .select([
      "portal_slug",
      "empresa_id",
      "contrato_numero",
      sql<number>`min(ano)`.as("ano_inicio_dados"),
      sql<number>`max(ano)`.as("ano_fim_dados"),
      sql<number>`coalesce(sum(total_empenhado) filter (where origem_reservado = 'exercicio'), 0)`.as(
        "total_empenhado_desde_inicio",
      ),
      sql<number>`coalesce(sum(total_pago), 0)`.as("total_pago_desde_inicio"),
      sql<number>`coalesce(sum(total_empenhado) filter (where origem_reservado = 'exercicio' and vinculo_reservado = 'processo'), 0)`.as(
        "total_empenhado_desde_inicio_pelo_processo",
      ),
      sql<boolean>`coalesce(bool_or(vinculo_reservado = 'fornecedor') filter (where origem_reservado = 'exercicio'), false)`.as(
        "desde_inicio_estimado",
      ),
      sql<boolean>`coalesce(bool_or(total_pago_restos_sem_processo > 0), false)`.as(
        "pago_inclui_restos_sem_processo",
      ),
    ])
    .where("portal_slug", "=", portalSlug);
  // A vida do contrato vai só até o ano escolhido: anos seguintes ainda não "aconteceram" para quem consulta.
  const comCorte =
    anoLimite !== undefined && !Number.isNaN(anoLimite)
      ? query.where("ano", "<=", anoLimite)
      : query;
  return comCorte
    .groupBy(["portal_slug", "empresa_id", "contrato_numero"])
    .as("hist");
}

export async function getContratosServicosVigentes(
  portalSlug: string,
  ano: number,
  empresaIds?: string[],
): Promise<ContratoServicoVigente[]> {
  try {
    let query = db
      .selectFrom("fct_contratos_servicos_vigentes as csv")
      .leftJoin("dim_orgao as o", (join) =>
        join
          .onRef("o.portal_slug", "=", "csv.portal_slug")
          .onRef("o.empresa_id", "=", "csv.empresa_id"),
      )
      .leftJoin(historicoDoContrato(portalSlug, ano), (join) =>
        join
          .onRef("hist.portal_slug", "=", "csv.portal_slug")
          .onRef("hist.empresa_id", "=", "csv.empresa_id")
          .onRef("hist.contrato_numero", "=", "csv.contrato_numero"),
      )
      .leftJoin(
        db
          .selectFrom("fct_contratos")
          .select([
            "portal_slug",
            "empresa_id",
            "contrato_numero",
            "ano",
            "modalidade",
            "licitacao_numero",
            "valor_contrato",
            sql<number>`row_number() over (partition by portal_slug, empresa_id, contrato_numero order by ano asc)`.as(
              "rn",
            ),
          ])
          .as("c"),
        (join) =>
          join
            .onRef("c.portal_slug", "=", "csv.portal_slug")
            .onRef("c.empresa_id", "=", "csv.empresa_id")
            .onRef("c.contrato_numero", "=", "csv.contrato_numero")
            .on("c.rn", "=", 1),
      )
      .leftJoin(
        db
          .selectFrom("fct_contratos_recursos")
          .select([
            "portal_slug",
            "empresa_id",
            "contrato_numero",
            "orgao_nome",
            "licitacao_numero",
            "fonte_principal",
            "fontes_recursos",
            "principal_programa",
            "principal_acao",
            "principal_funcao",
            "valor_contrato",
            sql<number>`row_number() over (partition by portal_slug, empresa_id, contrato_numero order by ano desc)`.as(
              "rn",
            ),
          ])
          .as("cr"),
        (join) =>
          join
            .onRef("cr.portal_slug", "=", "csv.portal_slug")
            .onRef("cr.empresa_id", "=", "csv.empresa_id")
            .onRef("cr.contrato_numero", "=", "csv.contrato_numero")
            .on("cr.rn", "=", 1),
      )
      .select([
        "csv.contrato_servico_id",
        "csv.portal_slug",
        "csv.empresa_id",
        sql<string>`coalesce(cr.orgao_nome, o.orgao_nome, 'Órgão não identificado')`.as(
          "orgao_nome",
        ),
        "csv.ano",
        "csv.contrato_numero",
        sql<string>`coalesce(cr.licitacao_numero, c.licitacao_numero)`.as(
          "licitacao_numero",
        ),
        sql<number>`(select l.ano from fct_licitacoes l where l.portal_slug = csv.portal_slug and l.empresa_id = csv.empresa_id and l.licitacao_numero = coalesce(cr.licitacao_numero, c.licitacao_numero) order by case when c.modalidade is not null and lower(l.modalidade) = lower(c.modalidade) then 0 when c.modalidade is not null and ((lower(c.modalidade) like '%concorrencia%' and lower(l.modalidade) like '%concorrencia%') or (lower(c.modalidade) like '%dispensa%' and lower(l.modalidade) like '%dispensa%') or (lower(c.modalidade) like '%pregao%' and lower(l.modalidade) like '%pregao%') or (lower(c.modalidade) like '%tomada%' and lower(l.modalidade) like '%tomada%')) then 1 else 2 end, case when l.ano <= coalesce(c.ano, csv.ano) then 0 else 1 end, case when l.ano <= coalesce(c.ano, csv.ano) then coalesce(c.ano, csv.ano) - l.ano else 100 + (l.ano - coalesce(c.ano, csv.ano)) end asc, l.ano desc limit 1)`.as(
          "licitacao_ano",
        ),
        "cr.fonte_principal",
        "cr.fontes_recursos",
        "cr.principal_programa as programa_nome",
        "cr.principal_acao as projeto_atividade_nome",
        "cr.principal_funcao as funcao_nome",
        "csv.fornecedor_nome",
        "csv.fornecedor_cnpj",
        "csv.objeto_descricao",
        "csv.data_inicio",
        "csv.vencimento_atual",
        sql<number>`coalesce(cr.valor_contrato, c.valor_contrato, 0)`.as(
          "valor_contrato",
        ),
        "csv.valor_aditado",
        "csv.total_empenhado",
        "csv.total_liquidado",
        "csv.total_pago",
        "csv.total_liquidado_base_empenhado",
        "csv.total_pago_base_empenhado",
        "csv.origem_reservado",
        "hist.ano_inicio_dados",
        "hist.ano_fim_dados",
        "hist.total_empenhado_desde_inicio",
        "hist.total_pago_desde_inicio",
        "hist.total_empenhado_desde_inicio_pelo_processo",
        "hist.desde_inicio_estimado",
        "hist.pago_inclui_restos_sem_processo",
        "csv.vinculo_reservado",
        "csv.status_execucao",
      ])
      .where("csv.portal_slug", "=", portalSlug)
      .where("csv.ano", "=", ano);

    if (empresaIds && empresaIds.length > 0) {
      query = query.where("csv.empresa_id", "in", empresaIds);
    }

    const rows = await query
      .orderBy("csv.total_pago", "asc")
      .orderBy(sql`csv.total_empenhado - csv.total_pago`, "desc")
      .execute();

    return rows.map((r) => mapRowToContratoServicoVigente(r as ContratoRow));
  } catch {
    return [];
  }
}

export async function getContratoByNumero(
  portalSlug: string,
  contratoNumeroOuId: string,
  ano?: number,
): Promise<ContratoServicoVigente | null> {
  if (
    !portalSlug ||
    portalSlug.trim() === "" ||
    !contratoNumeroOuId ||
    contratoNumeroOuId.trim() === ""
  ) {
    return null;
  }

  const cleanSlug = portalSlug.trim();
  const cleanTerm = contratoNumeroOuId.trim();
  const ltrimmedTerm = cleanTerm.replace(/^0+/, "");
  const canLtrim = ltrimmedTerm.length > 0;

  try {
    const query = db
      .selectFrom("fct_contratos_servicos_vigentes as csv")
      .leftJoin("dim_orgao as o", (join) =>
        join
          .onRef("o.portal_slug", "=", "csv.portal_slug")
          .onRef("o.empresa_id", "=", "csv.empresa_id"),
      )
      .leftJoin(historicoDoContrato(cleanSlug, ano), (join) =>
        join
          .onRef("hist.portal_slug", "=", "csv.portal_slug")
          .onRef("hist.empresa_id", "=", "csv.empresa_id")
          .onRef("hist.contrato_numero", "=", "csv.contrato_numero"),
      )
      .leftJoin(
        db
          .selectFrom("fct_contratos")
          .select([
            "portal_slug",
            "empresa_id",
            "contrato_numero",
            "ano",
            "modalidade",
            "licitacao_numero",
            "valor_contrato",
            sql<number>`row_number() over (partition by portal_slug, empresa_id, contrato_numero order by ano asc)`.as(
              "rn",
            ),
          ])
          .as("c"),
        (join) =>
          join
            .onRef("c.portal_slug", "=", "csv.portal_slug")
            .onRef("c.empresa_id", "=", "csv.empresa_id")
            .onRef("c.contrato_numero", "=", "csv.contrato_numero")
            .on("c.rn", "=", 1),
      )
      .leftJoin(
        db
          .selectFrom("fct_contratos_recursos")
          .select([
            "portal_slug",
            "empresa_id",
            "contrato_numero",
            "orgao_nome",
            "licitacao_numero",
            "fonte_principal",
            "fontes_recursos",
            "principal_programa",
            "principal_acao",
            "principal_funcao",
            "valor_contrato",
            sql<number>`row_number() over (partition by portal_slug, empresa_id, contrato_numero order by ano desc)`.as(
              "rn",
            ),
          ])
          .as("cr"),
        (join) =>
          join
            .onRef("cr.portal_slug", "=", "csv.portal_slug")
            .onRef("cr.empresa_id", "=", "csv.empresa_id")
            .onRef("cr.contrato_numero", "=", "csv.contrato_numero")
            .on("cr.rn", "=", 1),
      )
      .select([
        "csv.contrato_servico_id",
        "csv.portal_slug",
        "csv.empresa_id",
        sql<string>`coalesce(cr.orgao_nome, o.orgao_nome, 'Órgão não identificado')`.as(
          "orgao_nome",
        ),
        "csv.ano",
        "csv.contrato_numero",
        sql<string>`coalesce(cr.licitacao_numero, c.licitacao_numero)`.as(
          "licitacao_numero",
        ),
        sql<number>`(select l.ano from fct_licitacoes l where l.portal_slug = csv.portal_slug and l.empresa_id = csv.empresa_id and l.licitacao_numero = coalesce(cr.licitacao_numero, c.licitacao_numero) order by case when c.modalidade is not null and lower(l.modalidade) = lower(c.modalidade) then 0 when c.modalidade is not null and ((lower(c.modalidade) like '%concorrencia%' and lower(l.modalidade) like '%concorrencia%') or (lower(c.modalidade) like '%dispensa%' and lower(l.modalidade) like '%dispensa%') or (lower(c.modalidade) like '%pregao%' and lower(l.modalidade) like '%pregao%') or (lower(c.modalidade) like '%tomada%' and lower(l.modalidade) like '%tomada%')) then 1 else 2 end, case when l.ano <= coalesce(c.ano, csv.ano) then 0 else 1 end, case when l.ano <= coalesce(c.ano, csv.ano) then coalesce(c.ano, csv.ano) - l.ano else 100 + (l.ano - coalesce(c.ano, csv.ano)) end asc, l.ano desc limit 1)`.as(
          "licitacao_ano",
        ),
        "cr.fonte_principal",
        "cr.fontes_recursos",
        "cr.principal_programa as programa_nome",
        "cr.principal_acao as projeto_atividade_nome",
        "cr.principal_funcao as funcao_nome",
        "csv.fornecedor_nome",
        "csv.fornecedor_cnpj",
        "csv.objeto_descricao",
        "csv.data_inicio",
        "csv.vencimento_atual",
        sql<number>`coalesce(cr.valor_contrato, c.valor_contrato, 0)`.as(
          "valor_contrato",
        ),
        "csv.valor_aditado",
        "csv.total_empenhado",
        "csv.total_liquidado",
        "csv.total_pago",
        "csv.total_liquidado_base_empenhado",
        "csv.total_pago_base_empenhado",
        "csv.origem_reservado",
        "hist.ano_inicio_dados",
        "hist.ano_fim_dados",
        "hist.total_empenhado_desde_inicio",
        "hist.total_pago_desde_inicio",
        "hist.total_empenhado_desde_inicio_pelo_processo",
        "hist.desde_inicio_estimado",
        "hist.pago_inclui_restos_sem_processo",
        "csv.vinculo_reservado",
        "csv.status_execucao",
      ])
      .where("csv.portal_slug", "=", cleanSlug)
      .where((eb) =>
        eb.or([
          eb("csv.contrato_numero", "=", cleanTerm),
          eb("csv.contrato_servico_id", "=", cleanTerm),
          ...(canLtrim
            ? [
                sql<boolean>`csv.contrato_numero is not null and ltrim(csv.contrato_numero, '0') = ${ltrimmedTerm}`,
              ]
            : []),
        ]),
      );

    const baseQuery = query;

    let row =
      ano !== undefined && !Number.isNaN(ano)
        ? await baseQuery
            .where("csv.ano", "=", ano)
            .orderBy("csv.ano", "desc")
            .limit(1)
            .executeTakeFirst()
        : await baseQuery
            .orderBy("csv.ano", "desc")
            .limit(1)
            .executeTakeFirst();

    if (!row && ano !== undefined && !Number.isNaN(ano)) {
      // Fallback: se o contrato ocorreu em outro exercício (ex: plurianual ou deep-link sem ano exato), busca pelo mais recente
      row = await baseQuery
        .orderBy("csv.ano", "desc")
        .limit(1)
        .executeTakeFirst();
    }

    if (!row) {
      return null;
    }

    return mapRowToContratoServicoVigente(row as ContratoRow);
  } catch {
    return null;
  }
}

/** Soma o valor reservado (empenhado) dos contratos vigentes informados. */
export function somarEmpenhadoContratosVigentes(
  contratos: ReadonlyArray<Pick<ContratoServicoVigente, "totalEmpenhado">>,
): number {
  return contratos.reduce(
    (acumulado, contrato) => acumulado + (contrato.totalEmpenhado || 0),
    0,
  );
}
