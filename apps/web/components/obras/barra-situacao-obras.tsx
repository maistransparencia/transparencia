import { BarraSegmentada, type BarraSegmento } from "@transparencia/ui";

/** Barra de obras por situação, em quantidade: a mesma na home e em `/obras`. */
export function BarraSituacaoObras({
  segmentos,
}: {
  segmentos: BarraSegmento[];
}) {
  return <BarraSegmentada label="Obras por situação" segmentos={segmentos} />;
}
