import type { SiconfiPosicaoFinanceiraDTO } from "@transparencia/db";
import { BarraSegmentada, fmtCompact, fmtPercent } from "@transparencia/ui";
import { FONTES_OFICIAIS } from "@/lib/constants/fontes-oficiais";
import {
  FRASE_DIVISAO_NAO_CONFIRMADA,
  notaFonteCaixa,
} from "@/lib/nota-fonte-caixa";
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

/** Parte do total em 0 a 100%; `null` quando a parte ou o total é negativo ou o total é zero (nunca calcula sobre negativo). */
const parteDoCaixa = (parte: number, total: number): number | null => {
  if (total <= 0 || parte < 0) return null;
  return Math.min((parte / total) * 100, 100);
};

const textoParte = (valor: number, percentual: number | null): string =>
  percentual === null
    ? fmtCompact(valor)
    : `${fmtCompact(valor)} (${fmtPercent(percentual)})`;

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
    totalOficial,
    totalRecursosLivres,
    totalRecursosVinculados,
    detalhamentoConfiavel,
  } = posicaoFinanceira;
  const percentualLivres = parteDoCaixa(totalRecursosLivres, totalOficial);
  const percentualReservado = parteDoCaixa(
    totalRecursosVinculados,
    totalOficial,
  );
  const variacao = textoVariacao(
    posicaoFinanceira.variacaoAnualPercentual,
    ano,
  );
  const nota = notaFonteCaixa(posicaoFinanceira);

  return (
    <TemaCard {...moldura}>
      <p className="stat-value">
        {fmtCompact(totalOficial)}
        <span className="caption ml-2 font-sans font-normal">
          {nota
            ? "em caixa e bancos"
            : `em caixa e bancos, posição de ${getMesNome(mesMaisRecente)}/${ano}${variacao ? `, ${variacao}` : ""}`}
        </span>
      </p>
      {nota && <p className="caption">{nota}</p>}
      {detalhamentoConfiavel ? (
        <BarraSegmentada
          label="Caixa: parte livre e parte reservada por lei"
          colunasMobile={1}
          segmentos={[
            {
              rotulo: "Livre para usar",
              quantidade: totalRecursosLivres,
              quantidadeTexto: textoParte(
                totalRecursosLivres,
                percentualLivres,
              ),
              tom: "ok",
            },
            {
              rotulo: "Reservado por lei para áreas definidas",
              quantidade: totalRecursosVinculados,
              quantidadeTexto: textoParte(
                totalRecursosVinculados,
                percentualReservado,
              ),
              tom: "brand",
            },
          ]}
        />
      ) : (
        <p className="caption">{FRASE_DIVISAO_NAO_CONFIRMADA}</p>
      )}
      <p className="caption">
        Dinheiro no banco não quer dizer sobra no orçamento.
      </p>
    </TemaCard>
  );
}
