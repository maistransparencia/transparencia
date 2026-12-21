import {
  AnswerBlock,
  Badge,
  BarraSegmentada,
  LeiLink,
} from "@transparencia/ui";
import type { ReactNode } from "react";
import { LEGISLACAO } from "@/lib/constants/legislacao";
import type { RespostaPrevidencia } from "@/lib/situacao-cidade";

export interface PrevidenciaRespostaProps {
  resposta: RespostaPrevidencia;
  /** Exercício do dado ("Exercício {ano} (parcial, jan–nov)"), dentro do bloco. */
  eyebrow: ReactNode;
  /** Linha de Fonte do bloco. */
  rodape: ReactNode;
}

/** Resposta de topo de `/previdencia` no `AnswerBlock`. Sem selo de veredito; "Estimativa" quando o percentual deriva do valor reservado no orçamento. */
export function PrevidenciaResposta({
  resposta,
  eyebrow,
  rodape,
}: PrevidenciaRespostaProps) {
  const [primeiraNota, ...demaisNotas] = resposta.notas;
  const notas = resposta.estimativa
    ? [
        <span key="estimativa">
          {primeiraNota} Regra:{" "}
          <LeiLink label="Lei 9.717/1998" url={LEGISLACAO.lei9717.url} />.
        </span>,
        ...demaisNotas,
      ]
    : resposta.notas;
  return (
    <AnswerBlock
      id="previdencia-resposta"
      testId="previdencia-resposta"
      eyebrow={eyebrow}
      question={resposta.pergunta}
      value={resposta.manchete}
      badge={resposta.estimativa ? <Badge>Estimativa</Badge> : null}
      measure={resposta.unidade}
      finding={resposta.achado}
      gauge={
        resposta.segmentos.length > 0 ? (
          <BarraSegmentada
            label="Aporte atuarial: o que a Prefeitura reservou no orçamento e o que repassou"
            segmentos={resposta.segmentos}
          />
        ) : null
      }
      notes={notas}
      footer={rodape}
    />
  );
}
