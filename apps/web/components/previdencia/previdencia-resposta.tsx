import { BarraSegmentada, LeiLink, SectionHeader } from "@transparencia/ui";
import type { ReactNode } from "react";
import { LEGISLACAO } from "@/lib/constants/legislacao";
import type { RespostaPrevidencia } from "@/lib/situacao-cidade";

export interface PrevidenciaRespostaProps {
  resposta: RespostaPrevidencia;
  rodape: ReactNode;
}

/** Resposta de topo de `/previdencia`: a pergunta única, a frase e, com aporte, a barra reservado x repassado. Sem selo: o valor reservado não é o cálculo do instituto. */
export function PrevidenciaResposta({
  resposta,
  rodape,
}: PrevidenciaRespostaProps) {
  return (
    <section className="space-y-4" data-testid="previdencia-resposta">
      <SectionHeader title={resposta.pergunta} />
      <p className="lead max-w-none">{resposta.frase}</p>
      {resposta.contexto ? (
        <p className="caption">{resposta.contexto}</p>
      ) : null}
      {resposta.segmentos.length > 0 ? (
        <BarraSegmentada
          label="Aporte atuarial: o que a Prefeitura reservou no orçamento e o que repassou"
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
