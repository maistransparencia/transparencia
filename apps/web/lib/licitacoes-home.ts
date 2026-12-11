import {
  calcularTaxaContratacaoDireta,
  contarLicitacoesAtivas,
  type ItemDistribucaoModalidadeMetricsDTO,
  type LicitacaoEmAndamentoDTO,
  type LicitacaoSituacaoCodigo,
  maioresLicitacoesPorValor,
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
  taxaSemLicitacaoPropria: number;
  /** A taxa já formatada (uma casa decimal, como em /licitacoes). */
  taxaTexto: string;
  /** Linha do resumo da cidade: o mesmo valor do card. */
  resumo: { veredito: string; valor: string };
}

const plural = (quantidade: number, singular: string, pluralTexto: string) =>
  `${fmtNumber(quantidade)} ${quantidade === 1 ? singular : pluralTexto}`;

const montarManchete = (entrada: LicitacoesHomeEntrada): string | null => {
  const total = entrada.licitacoes.length;
  if (total === 0) return null;
  if (!entrada.isCurrentYear) {
    return plural(total, "licitação no ano", "licitações no ano");
  }
  const ativas = contarLicitacoesAtivas(entrada.licitacoes);
  if (ativas === 0) return "Nenhuma licitação em aberto";
  return plural(ativas, "licitação em aberto", "licitações em aberto");
};

/** Modelo do card de licitações da home; sem licitação e sem compras no ano, `null` (nada a mostrar). */
export function montarLicitacoesHome(
  entrada: LicitacoesHomeEntrada,
): LicitacoesHomeModel | null {
  const temCompras = entrada.modalidades.some((item) => item.quantidade > 0);
  if (entrada.licitacoes.length === 0 && !temCompras) return null;
  const taxa = calcularTaxaContratacaoDireta(
    entrada.modalidades,
    entrada.alertaDispensa,
  );
  const manchete = montarManchete(entrada);
  return {
    pergunta: pickTense(
      entrada.isCurrentYear,
      "O que a Prefeitura está comprando agora?",
      `O que a Prefeitura comprou em ${entrada.ano}?`,
    ),
    manchete,
    linhas: maioresLicitacoesPorValor(
      entrada.licitacoes,
      LICITACOES_NO_CARD,
    ).map((item) => ({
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
    taxaTexto: fmtPercent(taxa, 1),
    resumo: {
      veredito: manchete ?? "Compras do ano",
      valor: `${fmtPercent(taxa, 1)} do valor, sem licitação própria`,
    },
  };
}
