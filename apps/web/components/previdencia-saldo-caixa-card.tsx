import type { SiconfiPosicaoFinanceiraDTO } from "@transparencia/db";
import {
  CardRodape,
  type CardRodapeProps,
  fmtCompact,
  LeiLink,
  SectionHeader,
} from "@transparencia/ui";
import { AlertCircle } from "lucide-react";
import { LEGISLACAO } from "@/lib/constants/legislacao";
import { ShowYourWorkButton } from "./show-your-work-button";

export interface PrevidenciaSaldoCaixaCardProps {
  posicaoFinanceira?: SiconfiPosicaoFinanceiraDTO | null;
  ano: number;
  isCurrentYear?: boolean;
  portalSlug?: string;
  className?: string;
  previdenciaSigla?: string;
  /** Fonte, período e data da linha de Fonte; o CSV do caixa é a ação dessa linha. */
  fonte?: Pick<CardRodapeProps, "source" | "dataUntil" | "verifiedOn">;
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

const TITULO_CAIXA = "O instituto tem dinheiro guardado?";

export function PrevidenciaSaldoCaixaCard({
  posicaoFinanceira,
  ano,
  portalSlug,
  className = "",
  previdenciaSigla = "RPPS",
  fonte,
}: PrevidenciaSaldoCaixaCardProps) {
  const previdenciaItems = posicaoFinanceira?.previdencia ?? [];
  const temDados = Boolean(posicaoFinanceira) && previdenciaItems.length > 0;

  if (!temDados || !posicaoFinanceira) {
    return (
      <section
        aria-label="Dinheiro guardado pelo instituto"
        className={`space-y-4 ${className}`}
      >
        <SectionHeader title={TITULO_CAIXA} />
        <p>
          Ainda não há dado do instituto para {ano}: o Tesouro Nacional não
          homologou o envio da Prefeitura.
        </p>
        <CardRodape {...fonte} />
      </section>
    );
  }

  const prevItem = previdenciaItems[0];
  const saldoTotal =
    prevItem?.saldoCaixaBancos ?? posicaoFinanceira.totalCaixaPrevidencia;
  const mesReferencia =
    prevItem?.mesReferencia ?? posicaoFinanceira.mesMaisRecente;
  const mesExtenso = getMesNome(mesReferencia);
  const variacaoAnualPercentual = prevItem?.variacaoAnualPercentual;
  const saldoDescobertoFlag = prevItem?.saldoDescobertoFlag ?? false;

  return (
    <section
      aria-label="Dinheiro guardado pelo instituto"
      className={`space-y-4 ${className}`}
    >
      <SectionHeader
        eyebrow={`Posição: ${mesExtenso}/${ano}`}
        title={TITULO_CAIXA}
      />

      <div className="space-y-1">
        <p>
          <strong className="text-ink">{fmtCompact(saldoTotal)}</strong> em
          caixa e aplicações.
          {variacaoAnualPercentual !== undefined &&
          variacaoAnualPercentual !== null
            ? ` Em relação a ${ano - 1}: ${variacaoAnualPercentual > 0 ? "+" : ""}${variacaoAnualPercentual}%.`
            : ""}
        </p>
        <p className="caption">
          Esse dinheiro é reservado às aposentadorias e pensões: a lei não deixa
          usá-lo em outra despesa ({" "}
          <LeiLink
            label="Lei 9.717/1998, art. 1º, III"
            url={`${LEGISLACAO.lei9717.url}#art1iii`}
          />
          ).
        </p>
      </div>

      {saldoDescobertoFlag && (
        <div className="space-y-1">
          <p className="flex items-start gap-2">
            <AlertCircle
              className="text-danger-text mt-1 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <span>
              Em contas do {previdenciaSigla}, as saídas passaram do dinheiro
              disponível. É motivo para perguntar ao conselho do instituto e ao
              Tribunal de Contas, não prova de erro.
            </span>
          </p>
        </div>
      )}

      <CardRodape
        {...fonte}
        stackOnMobile
        action={
          portalSlug ? (
            <ShowYourWorkButton
              variante="link"
              rotulo={`Baixar o caixa do instituto de ${ano} (planilha CSV)`}
              portalSlug={portalSlug}
              ano={ano}
              tipo="saldo_caixa_siconfi"
              entidades="previdencia"
              tituloContexto={`Previdência Municipal (${previdenciaSigla})`}
            />
          ) : undefined
        }
      />
    </section>
  );
}
