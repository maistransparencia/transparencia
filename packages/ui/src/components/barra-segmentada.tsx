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
  /** Colunas da legenda no celular (2 por padrão; 1 quando os rótulos são longos). No desktop ela é sempre inline. */
  colunasMobile?: 1 | 2;
  /** Legenda no celular: `linha` (padrão) deixa marca, rótulo e valor na mesma linha; `empilhada` põe o valor numa linha abaixo do rótulo, para rótulo e valor longos (Caixa). No desktop é sempre inline. */
  legenda?: "linha" | "empilhada";
  className?: string;
}

/** Barra de 12 px sobre track, sem cantos arredondados, com legenda em colunas no celular (rótulo em cima, valor embaixo, alinhado ao rótulo) e inline no desktop (marca, rótulo e valor colados). */
export function BarraSegmentada({
  segmentos,
  label,
  colunasMobile = 2,
  legenda = "linha",
  className,
}: BarraSegmentadaProps) {
  // Segmento negativo não é desenhado nem entra no total: a largura é parte de valores positivos.
  const total = segmentos.reduce(
    (soma, item) => soma + Math.max(item.quantidade, 0),
    0,
  );
  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div
        role="img"
        aria-label={label}
        className="bg-track flex h-3 w-full gap-px"
      >
        {segmentos
          .filter((item) => item.quantidade > 0 && total > 0)
          .map((item) => (
            <span
              key={item.rotulo}
              className={cn("block h-full min-w-0", PREENCHIMENTO[item.tom])}
              // flex-grow em vez de width: o gap-px não estoura a largura da barra.
              style={{ flexGrow: item.quantidade, flexBasis: 0 }}
            />
          ))}
      </div>
      <ul
        className={cn(
          "grid gap-x-4 gap-y-2 md:flex md:flex-wrap md:gap-y-1",
          colunasMobile === 1 ? "grid-cols-1" : "grid-cols-2",
        )}
      >
        {segmentos.map((item) => (
          <li
            key={item.rotulo}
            className={cn(
              "text-sm",
              legenda === "empilhada"
                ? "grid grid-cols-[auto_1fr] items-center gap-x-2 gap-y-0.5 md:flex md:gap-1.5"
                : "flex items-center gap-2 md:gap-1.5",
            )}
          >
            <span
              aria-hidden="true"
              className={cn("block size-3 shrink-0", PREENCHIMENTO[item.tom])}
            />
            <span className="text-mute2 min-w-0">{item.rotulo}</span>
            <span
              className={cn(
                "text-ink font-serif font-semibold tabular-nums md:text-left",
                legenda === "empilhada"
                  ? "col-start-2 md:col-auto"
                  : "ml-auto md:ml-0",
              )}
            >
              {item.quantidadeTexto ?? item.quantidade}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
