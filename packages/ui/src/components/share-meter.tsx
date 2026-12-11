import type React from "react";
import { cn } from "../utils/cn";
import { ThresholdMeter } from "./threshold-meter";

export interface ShareMeterProps {
  /** Rótulo do valor; também é o nome acessível da barra. */
  label: string;
  /** Valor já formatado (ex.: "10,4%"). */
  value: string;
  /** Proporção de 0 a 100 desenhada na barra; `null` omite a barra. */
  share: number | null;
  note?: React.ReactNode;
  className?: string;
}

/** Uma proporção com a régua sobre 100% (DESIGN.md > share-meter). */
export function ShareMeter({
  label,
  value,
  share,
  note,
  className,
}: ShareMeterProps) {
  return (
    <dl className={cn("space-y-2", className)}>
      <dt className="eyebrow">{label}</dt>
      <dd className="stat-value">{value}</dd>
      {share !== null ? (
        <dd>
          <ThresholdMeter value={share} label={label} valueText={value} />
        </dd>
      ) : null}
      {note ? <dd className="caption">{note}</dd> : null}
    </dl>
  );
}
