import { cn } from "../utils/cn";

export type BarraSegmentoTom =
  | "brand"
  | "ok"
  | "warn"
  | "danger"
  | "ink"
  | "faint"
  | "mute";

const PREENCHIMENTO: Record<BarraSegmentoTom, string> = {
  brand: "bg-brand-fill",
  ok: "bg-ok-fill",
  warn: "bg-warn-fill",
  danger: "bg-danger-fill",
  ink: "bg-ink",
  faint: "bg-faint",
  mute: "bg-mute3",
};

export interface BarraSegmento {
  rotulo: string;
  /** Contagem ou valor do segmento; define a largura proporcional. */
  quantidade: number;
  /** Texto da contagem na legenda (ex.: "12" ou "R$ 4,2 mi"); padrão: a quantidade. */
  quantidadeTexto?: string;
  tom: BarraSegmentoTom;
}

export interface BarraSegmentadaProps {
  segmentos: BarraSegmento[];
  /** Nome acessível da barra. */
  label: string;
  className?: string;
}

/** Barra de 12 px sobre track, sem cantos arredondados, com legenda inline: marca, rótulo e valor colados. */
export function BarraSegmentada({
  segmentos,
  label,
  className,
}: BarraSegmentadaProps) {
  const total = segmentos.reduce((soma, item) => soma + item.quantidade, 0);
  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div role="img" aria-label={label} className="bg-track flex h-3 w-full">
        {segmentos
          .filter((item) => item.quantidade > 0 && total > 0)
          .map((item) => (
            <span
              key={item.rotulo}
              className={cn("block h-full", PREENCHIMENTO[item.tom])}
              style={{ width: `${(item.quantidade / total) * 100}%` }}
            />
          ))}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1">
        {segmentos.map((item) => (
          <li key={item.rotulo} className="flex items-center gap-1.5 text-sm">
            <span
              aria-hidden="true"
              className={cn("block size-3 shrink-0", PREENCHIMENTO[item.tom])}
            />
            <span className="text-mute2">{item.rotulo}</span>
            <span className="text-ink font-serif font-semibold tabular-nums">
              {item.quantidadeTexto ?? item.quantidade}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
