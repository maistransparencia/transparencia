import { SectionHeader } from "@transparencia/ui";
import type { ReactNode } from "react";

export interface ParaFiscalizarSectionProps {
  description: ReactNode;
  children: ReactNode;
}

/**
 * Fim das páginas de tema: tabelas, planilhas e cruzamentos para quem quer
 * conferir. Cada item entra recolhido, com uma linha de resumo.
 */
export function ParaFiscalizarSection({
  description,
  children,
}: ParaFiscalizarSectionProps) {
  return (
    <section
      id="para-fiscalizar"
      aria-label="Para fiscalizar"
      className="scroll-mt-20 space-y-2"
    >
      <SectionHeader title="Para fiscalizar" description={description} />
      {children}
    </section>
  );
}
