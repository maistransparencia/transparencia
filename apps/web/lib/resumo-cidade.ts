import {
  agruparVereditos,
  calcularVereditosCidade,
  type GrupoVeredito,
  type TemaVeredito,
  type TomVeredito,
  type VereditoTema,
} from "@transparencia/db";
import { fmtCompact, fmtNumber, fmtPercent } from "@transparencia/ui";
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
    totalCaixaGeral: number;
    variacaoAnualPercentual: number | null;
    anoAnterior: number;
  } | null;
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

const textoMinimo = (codigo: string, limite: number | null): string => {
  const limiteTexto = limite === null ? "o mínimo" : percentualLegal(limite);
  if (codigo.endsWith("_cumprido")) {
    return limite === null
      ? "Cumpriu o mínimo exigido"
      : `Acima dos ${limiteTexto} exigidos`;
  }
  if (codigo.endsWith("_em_andamento")) {
    return limite === null
      ? "Em andamento no ano"
      : `Em andamento, mínimo de ${limiteTexto} no ano`;
  }
  return limite === null
    ? "Abaixo do mínimo exigido"
    : `Abaixo do mínimo de ${limiteTexto}`;
};

const textoObras = (codigo: string, paralisadas: number): string => {
  if (codigo !== "obras_paradas") return "Nenhuma obra parada";
  return paralisadas === 1
    ? "1 obra parada"
    : `${fmtNumber(paralisadas)} obras paradas`;
};

const textoIdeb = (codigo: string, anterior: number | null): string => {
  const anteriorTexto = anterior === null ? "" : notaTexto(anterior);
  const textos: Record<string, string> = {
    ideb_subiu: `Subiu, era ${anteriorTexto}`,
    ideb_igual: `Igual ao anterior, ${anteriorTexto}`,
    ideb_caiu: `Caiu, era ${anteriorTexto}`,
    ideb_sem_comparacao: "Sem nota anterior para comparar",
  };
  return textos[codigo] ?? "";
};

const TEXTO_PESSOAL: Record<string, string> = {
  pessoal_abaixo_prudencial: "Abaixo do limite prudencial",
  pessoal_acima_prudencial: "Acima do limite prudencial",
  pessoal_no_limite_maximo: "No limite máximo ou acima",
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
  });
}

const textoCaixa = (variacao: number | null, anoAnterior: number): string => {
  if (variacao === null) return "Saldo em caixa e bancos";
  const sentido = variacao >= 0 ? "a mais" : "a menos";
  return `${fmtPercent(Math.abs(variacao), 1)} ${sentido} que em ${anoAnterior}`;
};

const montarLinha = (
  item: VereditoTema,
  entrada: ResumoCidadeEntrada,
): ResumoCidadeLinha | null => {
  const base = { tema: item.tema, tom: item.tom };
  const { lrfPessoal, resumoObras, minimoSaude, minimoEducacao, ideb } =
    entrada;
  const { emendasResumo, arrecadacao, despesa, caixa } = entrada;
  const linhas: Record<TemaVeredito, () => ResumoCidadeLinha | null> = {
    pessoal: () =>
      lrfPessoal && {
        ...base,
        titulo: "Gasto com pessoal",
        href: "#limite-pessoal",
        veredito: TEXTO_PESSOAL[item.codigoVeredito] ?? "",
        valor: fmtPercent(lrfPessoal.percentualDespesaPessoal, 2),
      },
    obras: () =>
      resumoObras && {
        ...base,
        titulo: "Obras",
        href: "#obras",
        veredito: textoObras(item.codigoVeredito, resumoObras.paralisadas),
        valor: `${fmtNumber(resumoObras.emExecucao)} em andamento`,
      },
    saude: () =>
      minimoSaude && {
        ...base,
        titulo: "Mínimo em saúde",
        href: "#saude",
        veredito: textoMinimo(item.codigoVeredito, minimoSaude.limite),
        valor: fmtPercent(minimoSaude.percentualAplicado ?? 0, 1),
      },
    ideb: () =>
      ideb?.atual != null
        ? {
            ...base,
            titulo: "Ideb",
            href: "#educacao",
            veredito: textoIdeb(item.codigoVeredito, notaAnterior(ideb)),
            valor: notaTexto(ideb.atual),
          }
        : null,
    minimo_educacao: () =>
      minimoEducacao && {
        ...base,
        titulo: "Mínimo em educação",
        href: "#educacao",
        veredito: textoMinimo(item.codigoVeredito, minimoEducacao.limite),
        valor: fmtPercent(minimoEducacao.percentualAplicado ?? 0, 1),
      },
    emendas: () =>
      emendasResumo && {
        ...base,
        titulo: "Emendas federais",
        href: "#emendas-federais",
        veredito:
          emendasResumo.quantidadeChegou === 1
            ? "1 emenda recebida"
            : `${fmtNumber(emendasResumo.quantidadeChegou)} emendas recebidas`,
        valor: fmtCompact(emendasResumo.recebidoFavorecido),
      },
    arrecadacao: () =>
      arrecadacao && {
        ...base,
        titulo: "Arrecadação",
        href: "#dinheiro-publico",
        veredito: `${arrecadacao.percentualPrevisto}% da previsão do ano`,
        valor: fmtCompact(arrecadacao.totalArrecadado),
      },
    despesa: () =>
      despesa && {
        ...base,
        titulo: "Despesa paga",
        href: "#orcamento-pago",
        veredito: `${despesa.percentualPago}% do valor autorizado`,
        valor: fmtCompact(despesa.totalPago),
      },
    caixa: () =>
      caixa && {
        ...base,
        titulo: "Dinheiro em caixa",
        href: "#caixa-bancos",
        veredito: textoCaixa(caixa.variacaoAnualPercentual, caixa.anoAnterior),
        valor: fmtCompact(caixa.totalCaixaGeral),
      },
  };
  return linhas[item.tema]();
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
