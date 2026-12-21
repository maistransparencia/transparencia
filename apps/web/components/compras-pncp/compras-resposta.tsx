import {
  AlertBox,
  AnswerBlock,
  CardRodape,
  fmtNumber,
} from "@transparencia/ui";
import Link from "next/link";
import type { ContratosTceViewModel } from "@/app/[portalSlug]/licitacoes/view-model-tce";
import { TEXTOS_SEM_DADO_NO_ANO } from "@/lib/ano-padrao-secao";
import { pickTense } from "@/lib/escopo-bloco";
import { PNCP_SEARCH_URL } from "../compra-pncp-modal";
import { formatExercisePeriod } from "../page-header";

export interface ComprasRespostaProps {
  resposta: NonNullable<ContratosTceViewModel["resposta"]>;
  pncp: NonNullable<ContratosTceViewModel["pncp"]>;
  selectedYear: number;
  portalSlug: string;
  ultimoAnoComCompras: number | null;
  primeiroAno: number | null;
}

const TEXTO_SO_COMPRASGOV =
  "Só aparecem compras publicadas no ComprasGov. Compras feitas em outras plataformas não entram, então o número pode ser menor que o real.";

/** Fonte sem selo de atraso: ainda não há fonte de frescor cadastrada para o ComprasGov. */
const FONTE_COMPRAS = "ComprasGov, publicado por órgãos municipais";

/** Resposta do topo: quantas compras a Prefeitura publicou no ano, com o ano anterior como régua e sem veredito. */
export function ComprasResposta({
  resposta,
  pncp,
  selectedYear,
  portalSlug,
  ultimoAnoComCompras,
  primeiroAno,
}: ComprasRespostaProps) {
  const { quantidadeCompras, isCurrentYear, anoAnterior } = resposta;
  const somenteComprasgov = pncp.coberturaCompras === "somente_comprasgov";
  const semCompras = quantidadeCompras === 0;
  const finding = (() => {
    if (semCompras && ultimoAnoComCompras !== null) {
      return (
        <Link
          href={`/${portalSlug}/licitacoes?ano=${ultimoAnoComCompras}#compras-pncp`}
        >
          {TEXTOS_SEM_DADO_NO_ANO.verUltimoAno(ultimoAnoComCompras)}
        </Link>
      );
    }
    if (semCompras) {
      return (
        <span data-testid="sem-compras-nenhum-ano">
          Não encontramos compras desta Prefeitura nem de órgãos municipais
          publicadas neste período.{" "}
          <a href={PNCP_SEARCH_URL} target="_blank" rel="noopener noreferrer">
            Consultar no PNCP
          </a>
        </span>
      );
    }
    if (!anoAnterior) return undefined;
    return isCurrentYear
      ? `Em ${anoAnterior.ano}, ano inteiro, foram ${fmtNumber(anoAnterior.quantidadeCompras)}. ${selectedYear} ainda está em andamento.`
      : `Em ${anoAnterior.ano} foram ${fmtNumber(anoAnterior.quantidadeCompras)}.`;
  })();
  const notes = [
    // O aviso de cobertura logo abaixo já diz isto; a nota só entra quando ele não existe.
    somenteComprasgov && pncp.avisoCoberturaCompras === null
      ? TEXTO_SO_COMPRASGOV
      : null,
    primeiroAno !== null && !somenteComprasgov ? (
      <span key="cobertura" data-testid="aviso-cobertura-pncp">
        Esta lista começa em {primeiroAno}, o primeiro ano em que encontramos
        compras desta Prefeitura no PNCP. Compras de anos anteriores não
        aparecem aqui.
      </span>
    ) : null,
  ].filter((nota) => nota !== null);
  return (
    <div className="space-y-4">
      <AnswerBlock
        id="compras-pncp"
        testId="compras-resposta"
        eyebrow={formatExercisePeriod(selectedYear, isCurrentYear)}
        question={pickTense(
          isCurrentYear,
          "Quantas compras a Prefeitura publicou este ano?",
          `Quantas compras a Prefeitura publicou em ${selectedYear}?`,
        )}
        value={semCompras ? "—" : fmtNumber(quantidadeCompras)}
        measure={
          semCompras
            ? `nenhuma compra publicada em ${selectedYear}`
            : "compras publicadas no ComprasGov por órgãos municipais"
        }
        finding={finding}
        notes={notes}
        footer={
          <CardRodape
            source={
              <>
                {FONTE_COMPRAS} ·{" "}
                <a
                  href={PNCP_SEARCH_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Consultar no PNCP
                </a>
              </>
            }
          />
        }
      />
      {somenteComprasgov && pncp.avisoCoberturaCompras !== null && (
        <AlertBox type="info" title="Esta lista pode estar incompleta">
          <p data-testid="aviso-somente-comprasgov">
            {pncp.avisoCoberturaCompras}
          </p>
        </AlertBox>
      )}
    </div>
  );
}
