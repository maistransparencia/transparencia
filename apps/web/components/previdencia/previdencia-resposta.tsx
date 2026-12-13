import { BarraSegmentada, LeiLink, SectionHeader } from "@transparencia/ui";
import type { ReactNode } from "react";
import { LEGISLACAO } from "@/lib/constants/legislacao";
import type { RespostaPrevidencia } from "@/lib/situacao-cidade";

export interface PrevidenciaRespostaProps {
  resposta: RespostaPrevidencia;
  rodape: ReactNode;
}

/** Resposta de topo de `/previdencia`: a pergunta única, a frase e, com aporte, a barra devido x repassado. Sem selo: o aporte exigido é estimativa. */
export function PrevidenciaResposta({
  resposta,
  rodape,
}: PrevidenciaRespostaProps) {
  return (
    <section className="space-y-4" data-testid="previdencia-resposta">
      <SectionHeader title={resposta.pergunta} />
      <p className="lead max-w-none">{resposta.frase}</p>
      {resposta.segmentos.length > 0 ? (
        <BarraSegmentada
          label="Aporte atuarial: o que o cálculo pede e o que a Prefeitura repassou"
          segmentos={resposta.segmentos}
        />
      ) : null}
      {resposta.nota ? (
        <p className="caption">
          {resposta.nota}
          {resposta.estado === "aporte" ? (
            <>
              {" "}
              Regra:{" "}
              <LeiLink label="Lei 9.717/1998" url={LEGISLACAO.lei9717.url} />.
            </>
          ) : null}
        </p>
      ) : null}
      {rodape}
    </section>
  );
}
