import { CardRodape, SectionHeader, ThresholdMeter } from "@transparencia/ui";
import { LeiLink } from "@/components/lei-e-fonte";
import { FONTES_OFICIAIS } from "@/lib/constants/fontes-oficiais";
import type { RespostaEducacao } from "@/lib/situacao-cidade";

/** Resposta de topo de `/educacao`: a mesma nota do Ideb e o mesmo mínimo do card da home. */
export function EducacaoResposta({ resposta }: { resposta: RespostaEducacao }) {
  const { apoio } = resposta;
  return (
    <section className="space-y-4" data-testid="educacao-destaque">
      <SectionHeader title={resposta.pergunta} />
      <div className="space-y-2">
        <p className="stat-value-lg text-brand-text">{resposta.manchete}</p>
        <p className="caption">
          {resposta.temNota
            ? "Nota do Ideb do 1º ao 5º ano, de 0 a 10"
            : resposta.semNotaCausa}
        </p>
      </div>
      {resposta.temNota ? (
        <div className="space-y-1">
          {resposta.cicloAnteriorTexto ? (
            <p className="caption">{resposta.cicloAnteriorTexto}</p>
          ) : null}
          {resposta.metaTexto ? (
            <p className="caption">{resposta.metaTexto}</p>
          ) : null}
          {resposta.rankingFrase ? (
            <p className="caption">{resposta.rankingFrase}</p>
          ) : null}
        </div>
      ) : null}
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
    </section>
  );
}
