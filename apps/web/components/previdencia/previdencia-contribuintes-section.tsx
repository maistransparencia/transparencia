import { fmtNumber } from "@transparencia/ui";
import type { ReactNode } from "react";
import type { ContribuintesInstituto } from "@/app/[portalSlug]/previdencia/loader";
import { pickTense } from "@/lib/escopo-bloco";
import { SectionWithHeader } from "../section-with-header";

export interface PrevidenciaContribuintesSectionProps {
  contribuintes: ContribuintesInstituto;
  isCurrentYear: boolean;
  /** Sigla do instituto, vinda do cadastro do portal. */
  siglaInstituto: string;
  rodape: ReactNode;
}

export function mesPorExtenso(mes: number): string {
  return new Intl.DateTimeFormat("pt-BR", { month: "long" }).format(
    new Date(2000, mes - 1, 1),
  );
}

/** Bloco "Quantos servidores contribuem para o instituto?": pessoas no regime próprio na folha de um mês, com a folha do ano anterior como régua. Não mostra razão por aposentado. */
export function PrevidenciaContribuintesSection({
  contribuintes,
  isCurrentYear,
  siglaInstituto,
  rodape,
}: PrevidenciaContribuintesSectionProps) {
  const { anoAnterior } = contribuintes;
  return (
    <SectionWithHeader
      id="base-servidores"
      title="Quantos servidores contribuem para o instituto?"
    >
      <div className="space-y-4" data-testid="previdencia-contribuintes">
        <div className="space-y-1">
          <p className="stat-value">{fmtNumber(contribuintes.total)}</p>
          <p>
            servidores {pickTense(isCurrentYear, "contribuem", "contribuíam")}{" "}
            para o {siglaInstituto}, o fundo de aposentadoria dos servidores da
            Prefeitura.
          </p>
          <p>
            Número da folha de {mesPorExtenso(contribuintes.mesReferencia)} de{" "}
            {contribuintes.ano}.
            {anoAnterior
              ? ` Na folha de ${mesPorExtenso(anoAnterior.mesReferencia)} de ${anoAnterior.ano}, eram ${fmtNumber(anoAnterior.total)}.`
              : ""}
          </p>
        </div>
        <div className="caption space-y-1">
          <p>
            Os demais servidores contribuem, em regra, para o INSS; em alguns
            casos, a folha não informa o regime.
          </p>
          <p>
            Número calculado pelo portal a partir do regime de previdência que a
            folha de pagamento registra para cada servidor. Mostra quantas
            pessoas contribuem, não se o fundo consegue pagar as aposentadorias.
          </p>
          <p>
            O portal ainda não tem o número de aposentados e pensionistas do
            instituto, por isso não compara os dois.
          </p>
        </div>
        {rodape}
      </div>
    </SectionWithHeader>
  );
}
