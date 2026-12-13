import { SectionHeader, VereditoBadge } from "@transparencia/ui";
import Link from "next/link";
import type { RespostaObras } from "@/lib/situacao-cidade";
import { BarraSituacaoObras } from "./barra-situacao-obras";

export interface ObrasRespostaProps {
  /** Nula sem nenhuma obra no ano. */
  resposta: RespostaObras | null;
  ano: number;
  rodape: React.ReactNode;
}

/** Resposta de topo de `/obras`: a mesma manchete, selo e barra do card da home. */
export function ObrasResposta({ resposta, ano, rodape }: ObrasRespostaProps) {
  if (!resposta) {
    return (
      <section className="space-y-4" data-testid="obras-resposta">
        <SectionHeader title="As obras da cidade estão andando?" />
        <p>
          Nenhuma obra registrada no ObrasGov.br para {ano}. Veja outros anos no
          seletor ou consulte a base do governo federal.
        </p>
        {rodape}
      </section>
    );
  }
  return (
    <section className="space-y-4" data-testid="obras-resposta">
      <SectionHeader title={resposta.pergunta} />
      <div className="space-y-2">
        <p className="stat-value-lg text-brand-text">{resposta.manchete}</p>
        {resposta.complemento ? (
          <p className="caption">{resposta.complemento}</p>
        ) : null}
        {resposta.selo ? (
          <VereditoBadge tom={resposta.selo.tom}>
            {resposta.selo.texto}
          </VereditoBadge>
        ) : null}
      </div>
      <BarraSituacaoObras segmentos={resposta.segmentos} />
      {rodape}
    </section>
  );
}

export interface ObrasParadasProps {
  paralisadas: number;
  ano: number;
  rodape: React.ReactNode;
}

/** Bloco "Alguma obra está parada?": contagem, indício e caminho até o mapa filtrado. */
export function ObrasParadas({ paralisadas, ano, rodape }: ObrasParadasProps) {
  return (
    <section
      id="obras-paradas"
      className="space-y-4"
      data-testid="obras-paradas"
    >
      <SectionHeader title="Alguma obra está parada?" />
      {paralisadas > 0 ? (
        <div className="space-y-1">
          <p>
            {paralisadas === 1
              ? "1 obra está parada no cadastro."
              : `${paralisadas} obras estão paradas no cadastro.`}{" "}
            <Link
              href={`?ano=${ano}&status=paralisada#secao-mapa-obras`}
              className="text-brand-text underline underline-offset-2"
            >
              Ver no mapa
            </Link>
          </p>
          <p className="caption">
            Obra parada é motivo para perguntar, não prova de erro.
          </p>
        </div>
      ) : (
        <p>Nenhuma obra parada no cadastro.</p>
      )}
      {rodape}
    </section>
  );
}
