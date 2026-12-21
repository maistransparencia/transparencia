import {
  agruparVereditos,
  calcularVereditosCidade,
  type GrupoVeredito,
  type TemaVeredito,
  type TomVeredito,
  type VereditoTema,
} from "@transparencia/db";
import { fmtCompact, fmtNumber, fmtPercent } from "@transparencia/ui";
import { textoVariacaoCaixa } from "@/lib/caixa-da-home";
import type {
  EmendasResumoEntrada,
  LrfPessoalEntrada,
  MinimoLegalEntrada,
} from "@/lib/situacao-cidade";

export const TITULO_GRUPO_RESUMO: Record<GrupoVeredito, string> = {
  atencao: "Merece atenção",
  em_dia: "Em dia",
  acompanhar: "Para acompanhar",
};

export interface ResumoCidadeLinha {
  tema: TemaVeredito;
  titulo: string;
  href: string;
  tom: TomVeredito;
  veredito: string;
  valor: string;
}

export interface ResumoCidadeGrupo {
  grupo: GrupoVeredito;
  titulo: string;
  linhas: ResumoCidadeLinha[];
}

type ResultadoMinimo = Parameters<
  typeof calcularVereditosCidade
>[0]["minimoSaude"];

export interface ResumoCidadeEntrada {
  anoExercicio: number;
  anoAtual: number;
  somenteFederalEstadual: boolean;
  lrfPessoal: LrfPessoalEntrada | null;
  resumoObras: {
    totalObras: number;
    emExecucao: number;
    paralisadas: number;
  } | null;
  minimoSaude: (MinimoLegalEntrada & NonNullable<ResultadoMinimo>) | null;
  minimoEducacao: (MinimoLegalEntrada & NonNullable<ResultadoMinimo>) | null;
  ideb: { atual: number | null; crescimentoPontos: number | null } | null;
  emendasResumo: EmendasResumoEntrada | null;
  arrecadacao: { totalArrecadado: number; percentualPrevisto: number } | null;
  despesa: {
    totalPago: number;
    totalDotacao: number;
    percentualPago: number;
  } | null;
  caixa: {
    totalOficial: number;
    variacaoAnualPercentual: number | null;
    anoAnterior: number;
  } | null;
  /** Linha de licitações: o mesmo texto e valor do card; `null` sem licitação e sem compras. */
  licitacoes: { veredito: string; valor: string } | null;
}

const arredondarNota = (nota: number): number => Math.round(nota * 10) / 10;

const notaTexto = (nota: number): string =>
  nota.toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

const notaAnterior = (ideb: ResumoCidadeEntrada["ideb"]): number | null =>
  ideb?.atual != null && ideb.crescimentoPontos !== null
    ? arredondarNota(ideb.atual - ideb.crescimentoPontos)
    : null;

const percentualLegal = (limite: number): string =>
  fmtPercent(limite, Number.isInteger(limite) ? 0 : 1);

type CodigoMinimo =
  | "saude_minimo_cumprido"
  | "saude_minimo_nao_cumprido"
  | "saude_minimo_em_andamento"
  | "educacao_minimo_cumprido"
  | "educacao_minimo_nao_cumprido"
  | "educacao_minimo_em_andamento";

type EstadoTextoMinimo = "cumprido" | "em_andamento" | "nao_cumprido";

/** Mapa exaustivo: código novo no db quebra o typecheck aqui, não gera selo vazio. */
const ESTADO_POR_CODIGO_MINIMO: Record<CodigoMinimo, EstadoTextoMinimo> = {
  saude_minimo_cumprido: "cumprido",
  saude_minimo_nao_cumprido: "nao_cumprido",
  saude_minimo_em_andamento: "em_andamento",
  educacao_minimo_cumprido: "cumprido",
  educacao_minimo_nao_cumprido: "nao_cumprido",
  educacao_minimo_em_andamento: "em_andamento",
};

const textoMinimo = (codigo: CodigoMinimo, limite: number | null): string => {
  const limiteTexto = limite === null ? "o mínimo" : percentualLegal(limite);
  const estado = ESTADO_POR_CODIGO_MINIMO[codigo];
  if (estado === "cumprido") {
    return limite === null
      ? "Cumpriu o mínimo exigido"
      : `Acima dos ${limiteTexto} exigidos`;
  }
  if (estado === "em_andamento") {
    return limite === null
      ? "Em andamento no ano"
      : `Em andamento, mínimo de ${limiteTexto} no ano`;
  }
  return limite === null
    ? "Abaixo do mínimo exigido"
    : `Abaixo do mínimo de ${limiteTexto}`;
};

const textoObras = (
  codigo: "obras_paradas" | "obras_em_andamento",
  paralisadas: number,
): string => {
  if (codigo !== "obras_paradas") return "Nenhuma obra parada";
  return paralisadas === 1
    ? "1 obra parada"
    : `${fmtNumber(paralisadas)} obras paradas`;
};

const textoIdeb = (
  codigo: "ideb_subiu" | "ideb_igual" | "ideb_caiu" | "ideb_sem_comparacao",
  anterior: number | null,
): string => {
  const anteriorTexto = anterior === null ? "" : notaTexto(anterior);
  const textos: Record<typeof codigo, string> = {
    ideb_subiu: `Subiu, era ${anteriorTexto}`,
    ideb_igual: `Igual ao anterior, ${anteriorTexto}`,
    ideb_caiu: `Caiu, era ${anteriorTexto}`,
    ideb_sem_comparacao: "Sem nota anterior para comparar",
  };
  return textos[codigo];
};

const TEXTO_PESSOAL: Record<
  | "pessoal_abaixo_prudencial"
  | "pessoal_acima_prudencial"
  | "pessoal_acima_do_limite",
  string
> = {
  pessoal_abaixo_prudencial: "Abaixo do limite prudencial",
  pessoal_acima_prudencial: "Acima do limite prudencial",
  pessoal_acima_do_limite: "Acima do limite máximo",
};

const statusPessoalComVeredito = (
  lrf: LrfPessoalEntrada | null,
): { statusLrf: LrfPessoalEntrada["statusLrf"] } | null => {
  if (!lrf || lrf.dadoAConferir || lrf.ocultoPorAnoAnterior) return null;
  return { statusLrf: lrf.statusLrf };
};

/** Veredito de cada tema, calculado uma vez para o resumo e para os cards. */
export function calcularVereditosDaHome(
  entrada: ResumoCidadeEntrada,
): VereditoTema[] {
  const { ideb, resumoObras, caixa } = entrada;
  const idebAnterior = notaAnterior(ideb);
  return calcularVereditosCidade({
    anoExercicio: entrada.anoExercicio,
    anoAtual: entrada.anoAtual,
    pessoal: statusPessoalComVeredito(entrada.lrfPessoal),
    obras: resumoObras,
    minimoSaude:
      entrada.minimoSaude?.percentualAplicado != null
        ? entrada.minimoSaude
        : null,
    minimoEducacao:
      entrada.minimoEducacao?.percentualAplicado != null
        ? entrada.minimoEducacao
        : null,
    ideb: ideb ? { atual: ideb.atual, anterior: idebAnterior } : null,
    emendas: (entrada.emendasResumo?.quantidadeChegou ?? 0) > 0,
    arrecadacao:
      !entrada.somenteFederalEstadual && entrada.arrecadacao !== null,
    despesa: !entrada.somenteFederalEstadual && entrada.despesa !== null,
    caixa: caixa !== null,
    licitacoes: entrada.licitacoes !== null,
  });
}

const textoCaixa = (variacao: number | null, anoAnterior: number): string =>
  textoVariacaoCaixa(variacao, anoAnterior) ?? "Saldo em caixa e bancos";

const montarLinha = (
  item: VereditoTema,
  entrada: ResumoCidadeEntrada,
): ResumoCidadeLinha | null => {
  const base = { tema: item.tema, tom: item.tom };
  switch (item.tema) {
    case "pessoal":
      return (
        entrada.lrfPessoal && {
          ...base,
          titulo: "Gasto com pessoal",
          href: "#limite-pessoal",
          veredito: TEXTO_PESSOAL[item.codigoVeredito],
          valor: fmtPercent(entrada.lrfPessoal.percentualDespesaPessoal, 2),
        }
      );
    case "obras":
      return (
        entrada.resumoObras && {
          ...base,
          titulo: "Obras",
          href: "#obras",
          veredito: textoObras(
            item.codigoVeredito,
            entrada.resumoObras.paralisadas,
          ),
          valor: `${fmtNumber(entrada.resumoObras.emExecucao)} em andamento`,
        }
      );
    case "saude":
      return (
        entrada.minimoSaude && {
          ...base,
          titulo: "Mínimo em saúde",
          href: "#saude",
          veredito: textoMinimo(
            item.codigoVeredito,
            entrada.minimoSaude.limite,
          ),
          valor: fmtPercent(entrada.minimoSaude.percentualAplicado ?? 0, 1),
        }
      );
    case "ideb":
      return entrada.ideb?.atual != null
        ? {
            ...base,
            titulo: "Ideb",
            href: "#educacao",
            veredito: textoIdeb(
              item.codigoVeredito,
              notaAnterior(entrada.ideb),
            ),
            valor: notaTexto(entrada.ideb.atual),
          }
        : null;
    case "minimo_educacao":
      return (
        entrada.minimoEducacao && {
          ...base,
          titulo: "Mínimo em educação",
          href: "#educacao",
          veredito: textoMinimo(
            item.codigoVeredito,
            entrada.minimoEducacao.limite,
          ),
          valor: fmtPercent(entrada.minimoEducacao.percentualAplicado ?? 0, 1),
        }
      );
    case "emendas":
      return (
        entrada.emendasResumo && {
          ...base,
          titulo: "Emendas federais",
          href: "#emendas-federais",
          veredito:
            entrada.emendasResumo.quantidadeChegou === 1
              ? "1 emenda recebida"
              : `${fmtNumber(entrada.emendasResumo.quantidadeChegou)} emendas recebidas`,
          valor: fmtCompact(entrada.emendasResumo.recebidoFavorecido),
        }
      );
    case "arrecadacao":
      return (
        entrada.arrecadacao && {
          ...base,
          titulo: "Arrecadação",
          href: "#dinheiro-publico",
          veredito: `${fmtPercent(entrada.arrecadacao.percentualPrevisto, 1)} da previsão do ano`,
          valor: fmtCompact(entrada.arrecadacao.totalArrecadado),
        }
      );
    case "despesa":
      return (
        entrada.despesa && {
          ...base,
          titulo: "Despesa paga",
          href: "#orcamento-pago",
          veredito: `${fmtPercent(entrada.despesa.percentualPago, 1)} do valor autorizado`,
          valor: fmtCompact(entrada.despesa.totalPago),
        }
      );
    case "caixa":
      return (
        entrada.caixa && {
          ...base,
          titulo: "Dinheiro em caixa",
          href: "#caixa-bancos",
          veredito: textoCaixa(
            entrada.caixa.variacaoAnualPercentual,
            entrada.caixa.anoAnterior,
          ),
          valor: fmtCompact(entrada.caixa.totalOficial),
        }
      );
    case "licitacoes":
      return (
        entrada.licitacoes && {
          ...base,
          titulo: "Licitações e contratos",
          href: "#licitacoes",
          veredito: entrada.licitacoes.veredito,
          valor: entrada.licitacoes.valor,
        }
      );
  }
};

/** Resumo da cidade: grupos não vazios, na ordem atenção, em dia, acompanhar. */
export function buildResumoCidade(
  entrada: ResumoCidadeEntrada,
): ResumoCidadeGrupo[] {
  return agruparVereditos(calcularVereditosDaHome(entrada)).flatMap(
    ({ grupo, vereditos }) => {
      const linhas = vereditos.flatMap((item) => {
        const linha = montarLinha(item, entrada);
        return linha ? [linha] : [];
      });
      return linhas.length > 0
        ? [{ grupo, titulo: TITULO_GRUPO_RESUMO[grupo], linhas }]
        : [];
    },
  );
}

/** Selo do tema "obras" calculado só com o resumo de obras: o mesmo veredito e texto da linha da home. */
export function seloDeObras(
  resumoObras: NonNullable<ResumoCidadeEntrada["resumoObras"]>,
  anoExercicio: number,
  anoAtual: number,
): { tom: ResumoCidadeLinha["tom"]; texto: string } | null {
  const grupos = buildResumoCidade({
    anoExercicio,
    anoAtual,
    somenteFederalEstadual: false,
    lrfPessoal: null,
    resumoObras,
    minimoSaude: null,
    minimoEducacao: null,
    ideb: null,
    emendasResumo: null,
    arrecadacao: null,
    despesa: null,
    caixa: null,
    licitacoes: null,
  });
  const linha = grupos
    .flatMap((grupo) => grupo.linhas)
    .find((item) => item.tema === "obras");
  return linha ? { tom: linha.tom, texto: linha.veredito } : null;
}
