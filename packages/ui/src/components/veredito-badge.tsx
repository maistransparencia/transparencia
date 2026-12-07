import {
  CircleCheck,
  CircleDashed,
  OctagonAlert,
  TriangleAlert,
} from "lucide-react";
import type { ReactNode } from "react";
import { Badge, type BadgeVariant } from "./badge";

/** Mesmos valores de `TomVeredito` em `@transparencia/db`; `ui` não depende do `db`. */
export type TomVereditoUi = "ok" | "warn" | "danger" | "neutro";

const VARIANTE: Record<TomVereditoUi, BadgeVariant> = {
  ok: "success",
  warn: "warning",
  danger: "danger",
  neutro: "default",
};

const ICONE: Record<TomVereditoUi, typeof CircleCheck> = {
  ok: CircleCheck,
  warn: TriangleAlert,
  danger: OctagonAlert,
  neutro: CircleDashed,
};

export interface VereditoBadgeProps {
  tom: TomVereditoUi;
  /** Texto do veredito: a cor nunca é o único sinal. */
  children: ReactNode;
}

/** Selo de veredito: ícone de 16 px e texto sobre o `Badge`. */
export function VereditoBadge({ tom, children }: VereditoBadgeProps) {
  const Icone = ICONE[tom];
  return (
    <Badge variant={VARIANTE[tom]}>
      <Icone aria-hidden="true" size={16} />
      {children}
    </Badge>
  );
}
