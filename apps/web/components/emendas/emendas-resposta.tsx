import { AnswerBlock } from "@transparencia/ui";
import type { RespostaEmendas } from "@/lib/situacao-cidade";

export interface EmendasRespostaProps {
  resposta: RespostaEmendas;
  /** Exercício do dado, dentro do bloco. */
  eyebrow: React.ReactNode;
  /** Aviso de que o portal não conferiu os valores com a Prefeitura; afeta a leitura do número. */
  avisoConferencia: string | null;
  rodape: React.ReactNode;
}

/** Resposta de topo de `/emendas`: o mesmo valor e a mesma pergunta do card da home. */
export function EmendasResposta({
  resposta,
  eyebrow,
  avisoConferencia,
  rodape,
}: EmendasRespostaProps) {
  return (
    <AnswerBlock
      id="emendas-federais"
      testId="emendas-resposta"
      eyebrow={eyebrow}
      question={resposta.pergunta}
      value={resposta.valor}
      measure={resposta.medida}
      finding={resposta.regua}
      notes={avisoConferencia ? [avisoConferencia] : []}
      footer={rodape}
    />
  );
}
