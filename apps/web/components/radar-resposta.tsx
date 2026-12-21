import { AnswerBlock, BarraSegmentada } from "@transparencia/ui";
import type { ReactNode } from "react";
import type { RespostaRadar } from "@/lib/situacao-cidade";

export interface RadarRespostaProps {
  resposta: RespostaRadar;
  /** Exercício do dado ("Exercício 2026 (parcial, jan–nov)"), dentro do bloco. */
  eyebrow: ReactNode;
  /** Linha de Fonte do bloco. */
  rodape: ReactNode;
}

/** Resposta de topo de `/radar`: quantos avisos o exercício tem, sem selo e sem veredito. */
export function RadarResposta({
  resposta,
  eyebrow,
  rodape,
}: RadarRespostaProps) {
  return (
    <AnswerBlock
      id="radar-resposta"
      testId="radar-resposta"
      eyebrow={eyebrow}
      question={resposta.pergunta}
      value={resposta.valor}
      valueTone="ink"
      measure={resposta.medida}
      finding={resposta.regua}
      gauge={
        resposta.segmentos.length > 0 ? (
          <BarraSegmentada
            label="Avisos do ano por nível de atenção"
            segmentos={resposta.segmentos}
          />
        ) : null
      }
      notes={resposta.notas}
      footer={rodape}
    />
  );
}
