import {
  type EmendasEstaduaisDTO,
  getEmendasEstaduais,
} from "./emendas-estaduais";
import {
  type ComparacaoReceitaEstadualDTO,
  getComparacaoReceitaEstadual,
} from "./emendas-estaduais-receita";
import {
  type EmendasFederaisDTO,
  getEmendasFederais,
} from "./emendas-federais";
import type { FontesReceitaMetricsDTO } from "./fontes-receita-metrics";

/** Recebido pela Prefeitura e pelos fundos, segundo a União: o único valor federal que diz que o dinheiro chegou. */
export interface EmendasFederaisRecebidasDTO {
  total: number;
  transferenciaEspecial: number;
  demais: number;
  quantidadeEmendas: number;
  dataArquivo: string | null;
}

/** Transferência especial estadual: o que o Estado prevê e, quando informa, o que já pagou. Nunca é "recebido". */
export interface EmendasEstaduaisTransferenciaEspecialDTO {
  previsto: number;
  /** Soma só das emendas com pago informado; nulo quando o Estado não informa nenhum. */
  pago: number | null;
  quantidadeEmendas: number;
  emendasSemPagoInformado: number;
  posicaoExecucao: string | null;
  /** Régua da receita: o que a Prefeitura registrou em outras transferências do Estado no ano. */
  arrecadadoOutrasTransferencias: number | null;
}

export interface EmendasReceitasDTO {
  ano: number;
  federal: {
    /** Nulo quando nada foi recebido no ano; "sem dado da União" é um caso à parte (`semDadoDaUniao`). */
    recebido: EmendasFederaisRecebidasDTO | null;
    /** Nenhuma emenda da cidade no arquivo da União, em ano algum: o recebido não pode ser medido. */
    semDadoDaUniao: boolean;
    programado: {
      total: number;
      transferenciaEspecial: number;
      individuais: number;
      bancada: number;
      comissao: number;
      demais: number;
    };
  };
  estadual: {
    transferenciaEspecial: EmendasEstaduaisTransferenciaEspecialDTO | null;
    programado: {
      total: number;
      transferenciaEspecial: number;
      demais: number;
    };
  };
  /** Já reservado (empenhado) no cadastro da Prefeitura; outro estágio, não se soma ao programado nem ao recebido. */
  empenhadoCadastro: number;
  /** Falso quando não há emenda em nenhum estágio no ano: o bloco não aparece. */
  temEmendas: boolean;
}

type ProgramadoDTO = Pick<
  FontesReceitaMetricsDTO,
  | "emendasFederaisTransferenciaEspecialProgramado"
  | "emendasFederaisIndividuaisProgramado"
  | "emendasFederaisBancadaProgramado"
  | "emendasFederaisComissaoProgramado"
  | "emendasFederaisDemaisProgramado"
  | "emendasEstaduaisTransferenciaEspecialProgramado"
  | "emendasEstaduaisDemaisProgramado"
  | "emendasTotalProgramado"
  | "emendasTotalEmpenhado"
>;

const soma = (valores: number[]): number =>
  valores.reduce((total, valor) => total + valor, 0);

function montarRecebidoFederal(
  federais: EmendasFederaisDTO,
): EmendasFederaisRecebidasDTO | null {
  const total = federais.totais.recebidoFavorecido;
  if (total <= 0) return null;
  const recebidas = federais.emendas.filter(
    (emenda) => (emenda.recebidoFavorecido ?? 0) > 0,
  );
  const transferenciaEspecial = soma(
    recebidas
      .filter((emenda) => emenda.tipoEmenda === "transferencia_especial")
      .map((emenda) => emenda.recebidoFavorecido ?? 0),
  );
  return {
    total,
    transferenciaEspecial,
    demais: total - transferenciaEspecial,
    quantidadeEmendas: recebidas.length,
    dataArquivo: federais.dataArquivo,
  };
}

function montarEstadual(
  estaduais: EmendasEstaduaisDTO,
  comparacao: ComparacaoReceitaEstadualDTO,
): EmendasEstaduaisTransferenciaEspecialDTO | null {
  const emendas = estaduais.emendas.filter(
    (emenda) => emenda.modalidade === "transferencia_especial",
  );
  if (emendas.length === 0) return null;
  const pagos = emendas
    .map((emenda) => emenda.execucao?.pago ?? null)
    .filter((pago): pago is number => pago !== null);
  return {
    previsto: soma(emendas.map((emenda) => emenda.valor ?? 0)),
    pago: pagos.length > 0 ? soma(pagos) : null,
    quantidadeEmendas: emendas.length,
    emendasSemPagoInformado: emendas.length - pagos.length,
    posicaoExecucao: estaduais.posicaoExecucao,
    arrecadadoOutrasTransferencias: comparacao.arrecadadoOutrasTransferencias,
  };
}

export function montarEmendasReceitas({
  ano,
  federais,
  semDadoDaUniao,
  estaduais,
  comparacaoEstadual,
  programado,
}: {
  ano: number;
  federais: EmendasFederaisDTO;
  semDadoDaUniao: boolean;
  estaduais: EmendasEstaduaisDTO;
  comparacaoEstadual: ComparacaoReceitaEstadualDTO;
  programado: ProgramadoDTO;
}): EmendasReceitasDTO {
  const recebido = montarRecebidoFederal(federais);
  const transferenciaEspecial = montarEstadual(estaduais, comparacaoEstadual);
  return {
    ano,
    federal: {
      recebido,
      semDadoDaUniao,
      programado: {
        total: soma([
          programado.emendasFederaisTransferenciaEspecialProgramado,
          programado.emendasFederaisIndividuaisProgramado,
          programado.emendasFederaisBancadaProgramado,
          programado.emendasFederaisComissaoProgramado,
          programado.emendasFederaisDemaisProgramado,
        ]),
        transferenciaEspecial:
          programado.emendasFederaisTransferenciaEspecialProgramado,
        individuais: programado.emendasFederaisIndividuaisProgramado,
        bancada: programado.emendasFederaisBancadaProgramado,
        comissao: programado.emendasFederaisComissaoProgramado,
        demais: programado.emendasFederaisDemaisProgramado,
      },
    },
    estadual: {
      transferenciaEspecial,
      programado: {
        total:
          programado.emendasEstaduaisTransferenciaEspecialProgramado +
          programado.emendasEstaduaisDemaisProgramado,
        transferenciaEspecial:
          programado.emendasEstaduaisTransferenciaEspecialProgramado,
        demais: programado.emendasEstaduaisDemaisProgramado,
      },
    },
    empenhadoCadastro: programado.emendasTotalEmpenhado,
    temEmendas:
      programado.emendasTotalProgramado > 0 ||
      recebido !== null ||
      transferenciaEspecial !== null,
  };
}

/**
 * Emendas do ano em três estágios que nunca se somam: recebido (União), previsto/pago (Estado) e programado
 * (cadastro da Prefeitura). O programado vem do mart; as demais fontes falham sozinhas, sem derrubar o bloco.
 */
export async function getEmendasReceitas(
  portalSlug: string,
  ano: number,
  programado: ProgramadoDTO,
): Promise<EmendasReceitasDTO> {
  const federais = await getEmendasFederais({ portalSlug, ano });
  // Sem emenda no ano, olha todos os anos: só quem não tem nenhuma linha da União é "sem dado".
  const semDadoDaUniao =
    federais.totais.quantidadeEmendas === 0 &&
    (await getEmendasFederais({ portalSlug })).totais.quantidadeEmendas === 0;
  const [estaduais, comparacaoEstadual] = await Promise.all([
    getEmendasEstaduais(portalSlug, ano),
    getComparacaoReceitaEstadual(portalSlug, ano),
  ]);
  return montarEmendasReceitas({
    ano,
    federais,
    semDadoDaUniao,
    estaduais,
    comparacaoEstadual,
    programado,
  });
}
