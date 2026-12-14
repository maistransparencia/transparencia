import type { ReactNode } from "react";
import { cn } from "../utils/cn";
import { SectionHeader } from "./section-header";

export interface AnswerBlockProps {
  /** Exercício do dado ("Exercício 2026 (parcial, jan–nov)"); papel eyebrow, dentro do bloco. */
  eyebrow?: ReactNode;
  /** Pergunta do cidadão; vira o h2. */
  question: ReactNode;
  /** Número já formatado ou manchete curta. "—" quando não há dado, nunca "0". */
  value: ReactNode;
  /** Cor do número: "brand" (padrão), "warn" (abaixo do mínimo) ou "ink" (sem veredito, dado a conferir). */
  valueTone?: "brand" | "warn" | "ink";
  /** Selo ao lado do número ("Estimativa", veredito do tema). Sem veredito objetivo, sem selo. */
  badge?: ReactNode;
  /** O que o número mede, em tinta ("do aporte reservado foi repassado"). */
  measure: ReactNode;
  /** Achado ou régua em texto, em cinza ("Faltam R$ 1,2 mi"). */
  finding?: ReactNode;
  /** Ferramenta da pergunta (campo de busca), com rótulo visível; vem depois do achado e antes da régua. */
  tool?: ReactNode;
  /** Barra, medidor de limite ou barra segmentada, já com `aria-label`. */
  gauge?: ReactNode;
  /** Notas de leitura (`caption`), agrupadas em sequência. */
  notes?: ReactNode[];
  /** Linha de Fonte (`CardRodape`), com a ação à direita. */
  footer: ReactNode;
  id?: string;
  testId?: string;
  /** Classes extras do bloco (posição numa grade da página); o ritmo interno não muda. */
  className?: string;
}

const COR_DO_NUMERO = {
  brand: "text-brand-text",
  warn: "text-warn-text",
  ink: "text-ink",
} as const;

/**
 * Resposta de topo de página: o número que responde domina o bloco. Ordem de
 * leitura fixa: exercício, pergunta, número, o que mede, achado, ferramenta, régua, notas e Fonte.
 * É o único dono do `stat-value-lg`.
 */
export function AnswerBlock({
  eyebrow,
  question,
  value,
  valueTone = "brand",
  badge,
  measure,
  finding,
  tool,
  gauge,
  notes = [],
  footer,
  id,
  testId,
  className,
}: AnswerBlockProps) {
  const questionId = id ? `${id}-pergunta` : undefined;
  return (
    <section
      id={id}
      aria-labelledby={questionId}
      data-testid={testId}
      className={cn("space-y-4", className)}
    >
      <div>
        <SectionHeader
          eyebrow={eyebrow}
          title={<span id={questionId}>{question}</span>}
          className="pb-3"
        />
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-baseline sm:gap-x-4">
          <p
            className={cn(
              "stat-value-lg text-balance",
              COR_DO_NUMERO[valueTone],
            )}
          >
            {value}
          </p>
          {badge ? (
            <span className="self-start sm:self-auto">{badge}</span>
          ) : null}
        </div>
        <div className="mt-2 space-y-1">
          <p>{measure}</p>
          {finding ? <p className="text-mute">{finding}</p> : null}
        </div>
      </div>
      {tool ? <div>{tool}</div> : null}
      {gauge ? <div>{gauge}</div> : null}
      {notes.length > 0 ? (
        <div className="space-y-1">
          {notes.map((nota, indice) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: notas fixas de uma resposta
            <p key={indice} className="caption">
              {nota}
            </p>
          ))}
        </div>
      ) : null}
      {footer}
    </section>
  );
}
