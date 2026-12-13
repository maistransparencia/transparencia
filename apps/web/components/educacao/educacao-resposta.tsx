import { AnswerBlock, CardRodape, ThresholdMeter } from "@transparencia/ui";
import type { ReactNode } from "react";
import { LeiLink } from "@/components/lei-e-fonte";
import { FONTES_OFICIAIS } from "@/lib/constants/fontes-oficiais";
import type { RespostaEducacao } from "@/lib/situacao-cidade";

/** Resposta de topo de `/educacao`: a mesma nota do Ideb e o mesmo mínimo do card da home. */
export function EducacaoResposta({
  resposta,
  eyebrow,
}: {
  resposta: RespostaEducacao;
  /** Exercício do dado, dentro do bloco. */
  eyebrow: ReactNode;
}) {
  const { apoio } = resposta;
  const notas = resposta.temNota
    ? [resposta.metaTexto, resposta.rankingFrase].filter(
        (nota): nota is string => nota !== null,
      )
    : [];
  return (
    <AnswerBlock
      testId="educacao-destaque"
      eyebrow={eyebrow}
      question={resposta.pergunta}
      value={resposta.manchete}
      measure={
        resposta.temNota
          ? "Nota do Ideb do 1º ao 5º ano, de 0 a 10"
          : resposta.semNotaCausa
      }
      finding={resposta.temNota ? resposta.cicloAnteriorTexto : null}
      notes={notas}
      footer={
        <div className="space-y-4">
          {apoio ? (
            <div className="border-line space-y-2 border-t pt-4">
              <h3>{apoio.pergunta}</h3>
              {apoio.estado === "incompleto" ? (
                <p className="caption">{apoio.texto}</p>
              ) : (
                <>
                  <ThresholdMeter
                    value={apoio.barraPercentual}
                    threshold={apoio.tracoMinimoPercentual}
                    label={apoio.pergunta}
                    valueText={apoio.texto}
                    tone={apoio.estado === "abaixo" ? "warn" : "brand"}
                  />
                  <p className="caption">
                    A marca é o mínimo exigido: {apoio.limiteTexto}.
                  </p>
                </>
              )}
            </div>
          ) : null}
          <CardRodape
            source={
              <>
                <LeiLink
                  label={FONTES_OFICIAIS.ideb.nome}
                  url={FONTES_OFICIAIS.ideb.url}
                />
                {", "}
                <LeiLink
                  label={FONTES_OFICIAIS.siope.nome}
                  url={FONTES_OFICIAIS.siope.url}
                />
              </>
            }
          />
        </div>
      }
    />
  );
}
