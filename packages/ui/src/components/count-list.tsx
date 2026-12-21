import type React from "react";
import { cn } from "../utils/cn";

export type CountListTone = "default" | "ok" | "warn" | "danger";

const VALUE_TONE_CLASS: Record<CountListTone, string> = {
  default: "",
  ok: "text-ok-text",
  warn: "text-warn-text",
  danger: "text-danger-text",
};

export interface CountListItem {
  /** Rótulo da contagem; único na lista (serve de chave). */
  label: string;
  value: React.ReactNode;
  /** Nota sob o rótulo: a unidade ou de onde vem o número. */
  note?: React.ReactNode;
  /** Tom semântico do número; a cor nunca é o único sinal. */
  tone?: CountListTone;
}

export interface CountListProps {
  items: CountListItem[];
  className?: string;
}

/** Contagens em linhas: rótulo à esquerda, número à direita (DESIGN.md > count-list). */
export function CountList({ items, className }: CountListProps) {
  if (items.length === 0) return null;
  return (
    <dl className={cn("divide-line divide-y", className)}>
      {items.map((item) => (
        <div
          key={item.label}
          data-testid="count-list-row"
          className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 py-3"
        >
          {/* Rótulo em texto comum: desfaz o estilo eyebrow que o `dt` tem por padrão. */}
          <dt className="text-ink text-base leading-snug font-normal tracking-normal normal-case">
            {item.label}
          </dt>
          <dd
            className={cn(
              "stat-value-sm text-right",
              VALUE_TONE_CLASS[item.tone ?? "default"],
            )}
          >
            {item.value}
          </dd>
          {item.note ? (
            <dd className="caption col-span-2">{item.note}</dd>
          ) : null}
        </div>
      ))}
    </dl>
  );
}
