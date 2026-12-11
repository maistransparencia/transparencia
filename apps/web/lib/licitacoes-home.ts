import {
  calcularTaxaContratacaoDireta,
  ehLicitacaoAtiva,
  type ItemDistribucaoModalidadeMetricsDTO,
  type LicitacaoEmAndamentoDTO,
  type LicitacaoSituacaoCodigo,
  maioresLicitacoesPorValor,
  origemTaxaContratacaoDireta,
  temBaseTaxaContratacaoDireta,
} from "@transparencia/db";
import {
  fmtLicitacaoSituacaoCodigo,
  fmtNumber,
  fmtPercent,
} from "@transparencia/ui";
import { pickTense } from "@/lib/escopo-bloco";

/** Quantas licitações o card da home lista. */
export const LICITACOES_NO_CARD = 3;

/** Fonte de licitações e contratos: o portal da Prefeitura (a mesma de /licitacoes). */
export const FONTE_LICITACOES = "portal_municipal";

/** Texto da régua "sem licitação própria", igual em /licitacoes e na home. */
export const TEXTOS_SEM_LICITACAO_PROPRIA = {
  label: "Comprado sem licitação própria",
  nota: "do valor das compras do ano: dispensa, inexigibilidade, ata de outro órgão ou sem processo informado",
  notaEstimativa:
    "Estimativa do portal: sem o valor das compras por tipo no ano, conta só as dispensas de licitação. Inexigibilidade, ata de outro órgão e contrato sem processo ficam de fora, então o número real pode ser maior.",
} as const;

export interface LicitacoesHomeEntrada {
  licitacoes: ReadonlyArray<
    Pick<
      LicitacaoEmAndamentoDTO,
      | "licitacaoId"
      | "objeto"
      | "situacao"
      | "situacaoCodigo"
      | "valor"
      | "valorEstimado"
      | "dataAbertura"
    >
  >;
  modalidades: ReadonlyArray<
    Pick<
      ItemDistribucaoModalidadeMetricsDTO,
      "modalidade" | "valorTotal" | "quantidade"
    >
  >;
  alertaDispensa: { valorObservado?: number | null } | null;
  ano: number;
  isCurrentYear: boolean;
}

export interface LicitacaoHomeLinha {
  chave: string;
  licitacaoId: string;
  objeto: string;
  situacaoTexto: string;
  situacaoCodigo: LicitacaoSituacaoCodigo;
  /** `valorEstimado ?? valor`; `null` vira "Não divulgado". */
  valor: number | null;
}

export interface LicitacoesHomeModel {
  pergunta: string;
  /** "12 licitações em aberto"; `null` quando não há licitação no ano (o card traz só a régua). */
  manchete: string | null;
  linhas: LicitacaoHomeLinha[];
  /** `null` quando as compras não têm valor nem alerta: a régua some em vez de mostrar 0,0%. */
  taxaSemLicitacaoPropria: number | null;
  /** A taxa vem só do alerta de dispensa (sem valor por modalidade no ano): a tela diz que é estimativa. */
  taxaEhEstimativa: boolean;
  /** A taxa já formatada (uma casa decimal, como em /licitacoes); `null` junto com a taxa. */
  taxaTexto: string | null;
  /** Linha do resumo da cidade: o mesmo valor do card. */
  resumo: { veredito: string; valor: string };
}

interface MancheteLicitacoes {
  quantidade: number;
  /** O que a quantidade conta, já no singular ou plural ("licitações em aberto"). */
  rotulo: string;
  /** As licitações que a lista do card escolhe: as em aberto, ou todas as do ano. */
  base: LicitacoesHomeEntrada["licitacoes"];
}

/**
 * Ano em andamento com licitação em aberto: conta e lista só as em aberto.
 * Sem nenhuma em aberto (ou em ano fechado): conta e lista as do ano, para nunca
 * dizer "nenhuma em aberto" ao lado de linhas.
 */
const montarManchete = (
  entrada: LicitacoesHomeEntrada,
): MancheteLicitacoes | null => {
  if (entrada.licitacoes.length === 0) return null;
  const emAberto = entrada.licitacoes.filter(ehLicitacaoAtiva);
  if (entrada.isCurrentYear && emAberto.length > 0) {
    return {
      quantidade: emAberto.length,
      rotulo:
        emAberto.length === 1 ? "licitação em aberto" : "licitações em aberto",
      base: emAberto,
    };
  }
  const total = entrada.licitacoes.length;
  return {
    quantidade: total,
    rotulo: total === 1 ? "licitação do ano" : "licitações do ano",
    base: entrada.licitacoes,
  };
};

const textoManchete = (manchete: MancheteLicitacoes | null): string | null =>
  manchete ? `${fmtNumber(manchete.quantidade)} ${manchete.rotulo}` : null;

/** Modelo do card de licitações da home; sem licitação e sem compras no ano, `null` (nada a mostrar). */
export function montarLicitacoesHome(
  entrada: LicitacoesHomeEntrada,
): LicitacoesHomeModel | null {
  const temCompras = entrada.modalidades.some((item) => item.quantidade > 0);
  const temBase = temBaseTaxaContratacaoDireta(
    entrada.modalidades,
    entrada.alertaDispensa,
  );
  if (entrada.licitacoes.length === 0 && !(temCompras && temBase)) return null;
  const taxa = temBase
    ? calcularTaxaContratacaoDireta(entrada.modalidades, entrada.alertaDispensa)
    : null;
  const mancheteDados = montarManchete(entrada);
  const manchete = textoManchete(mancheteDados);
  return {
    pergunta: pickTense(
      entrada.isCurrentYear,
      "O que a Prefeitura está comprando agora?",
      `O que a Prefeitura comprou em ${entrada.ano}?`,
    ),
    manchete,
    linhas: maioresLicitacoesPorValor(
      mancheteDados?.base ?? [],
      LICITACOES_NO_CARD,
    ).map((item, indice) => ({
      // O mesmo processo pode vir de mais de uma entidade: o id sozinho não é chave única.
      chave: `${item.licitacaoId}-${indice}`,
      licitacaoId: item.licitacaoId,
      objeto: item.objeto,
      situacaoTexto: fmtLicitacaoSituacaoCodigo(
        item.situacaoCodigo,
        item.situacao,
      ),
      situacaoCodigo: item.situacaoCodigo,
      valor: item.valorEstimado ?? item.valor ?? null,
    })),
    taxaSemLicitacaoPropria: taxa,
    taxaEhEstimativa:
      origemTaxaContratacaoDireta(
        entrada.modalidades,
        entrada.alertaDispensa,
      ) === "estimativa_dispensa",
    taxaTexto: taxa === null ? null : fmtPercent(taxa, 1),
    // O valor da linha é curto, como nas outras: o número que a manchete destaca, ou a taxa quando só há compras.
    resumo: mancheteDados
      ? {
          veredito: mancheteDados.rotulo,
          valor: fmtNumber(mancheteDados.quantidade),
        }
      : {
          veredito: "do valor, sem licitação própria",
          valor: fmtPercent(taxa ?? 0, 1),
        },
  };
}
