import type { SiconfiPosicaoFinanceiraDTO } from "@transparencia/db";
import { BarraSegmentada, fmtCompact, fmtPercent } from "@transparencia/ui";
import { FONTES_OFICIAIS } from "@/lib/constants/fontes-oficiais";
import { TemaCard } from "./tema-card";

export interface SaldoCaixaResumoCardProps {
  posicaoFinanceira?: SiconfiPosicaoFinanceiraDTO | null;
  ano: number;
  /** Página do detalhamento; sempre presente na home, onde o card tem o link do rodapé. */
  detailUrl: string;
  /** "Ver por entidade" onde existe detalhe por entidade; "Ver detalhes" nos demais. */
  rotuloDetalhe?: string;
  hasEntityFilter?: boolean;
}

const MESES_NOMES: Record<number, string> = {
  1: "Janeiro",
  2: "Fevereiro",
  3: "Março",
  4: "Abril",
  5: "Maio",
  6: "Junho",
  7: "Julho",
  8: "Agosto",
  9: "Setembro",
  10: "Outubro",
  11: "Novembro",
  12: "Dezembro",
};

function getMesNome(mes: number): string {
  return MESES_NOMES[mes] ?? `Mês ${String(mes).padStart(2, "0")}`;
}

const PERGUNTA_CAIXA = "Quanto dinheiro a Prefeitura tem em caixa e bancos?";

/** Parte do total em 0 a 100%; sem caixa positivo, zero. */
const parteDoCaixa = (parte: number, total: number): number => {
  if (total <= 0) return 0;
  return Math.min(Math.max((parte / total) * 100, 0), 100);
};

/** Frase da variação anual; `null` quando a fonte não traz o ano anterior. */
const textoVariacao = (variacao: number | null | undefined, ano: number) => {
  if (variacao === null || variacao === undefined) return null;
  if (variacao === 0) return `igual a ${ano - 1}`;
  return `${fmtPercent(Math.abs(variacao), 1)} ${variacao > 0 ? "a mais" : "a menos"} que em ${ano - 1}`;
};

/** Card do caixa: um título só e o mesmo padrão dos outros temas; SICONFI é a linha de fonte. */
export function SaldoCaixaResumoCard({
  posicaoFinanceira,
  ano,
  detailUrl,
  rotuloDetalhe = "Ver detalhes",
  hasEntityFilter = false,
}: SaldoCaixaResumoCardProps) {
  const moldura = {
    id: "caixa-bancos",
    eyebrow: "Caixa",
    pergunta: PERGUNTA_CAIXA,
    fontes: [FONTES_OFICIAIS.siconfi],
    href: detailUrl,
    rotuloDetalhe,
  };

  if (hasEntityFilter) {
    return (
      <TemaCard {...moldura}>
        <p>
          <strong>
            A disponibilidade em caixa é da visão consolidada municipal.
          </strong>{" "}
          O saldo do Tesouro Nacional reflete o total de todo o Poder Executivo.
          Para vê-lo, selecione <strong>Todas as entidades</strong>.
        </p>
      </TemaCard>
    );
  }

  if (!posicaoFinanceira || posicaoFinanceira.entidades.length === 0) {
    return (
      <TemaCard {...moldura}>
        <p className="caption">
          Aguardando homologação da remessa MSC pelo Tesouro Nacional para o
          exercício de {ano}.
        </p>
      </TemaCard>
    );
  }

  const {
    mesMaisRecente,
    totalCaixaGeral,
    totalRecursosLivres,
    totalRecursosVinculados,
  } = posicaoFinanceira;
  const percentualLivres = parteDoCaixa(totalRecursosLivres, totalCaixaGeral);
  const percentualReservado = parteDoCaixa(
    totalRecursosVinculados,
    totalCaixaGeral,
  );
  const variacao = textoVariacao(
    posicaoFinanceira.variacaoAnualPercentual,
    ano,
  );

  return (
    <TemaCard {...moldura}>
      <p className="stat-value">
        {fmtCompact(totalCaixaGeral)}
        <span className="caption ml-2 font-sans font-normal">
          em caixa e bancos, posição de {getMesNome(mesMaisRecente)}/{ano}
          {variacao ? `, ${variacao}` : ""}
        </span>
      </p>
      <BarraSegmentada
        label="Caixa: parte livre e parte reservada por lei"
        colunasMobile={1}
        segmentos={[
          {
            rotulo: "Livre para usar",
            quantidade: Math.max(totalRecursosLivres, 0),
            quantidadeTexto: `${fmtCompact(totalRecursosLivres)} (${fmtPercent(percentualLivres)})`,
            tom: "ok",
          },
          {
            rotulo: "Reservado por lei para áreas definidas",
            quantidade: Math.max(totalRecursosVinculados, 0),
            quantidadeTexto: `${fmtCompact(totalRecursosVinculados)} (${fmtPercent(percentualReservado)})`,
            tom: "brand",
          },
        ]}
      />
      <p className="caption">
        Dinheiro no banco não quer dizer sobra no orçamento.
      </p>
    </TemaCard>
  );
}
