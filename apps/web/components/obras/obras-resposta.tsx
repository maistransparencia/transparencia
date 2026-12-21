import { AnswerBlock, SectionHeader, VereditoBadge } from "@transparencia/ui";
import Link from "next/link";
import type { RespostaObras } from "@/lib/situacao-cidade";
import { BarraSituacaoObras } from "./barra-situacao-obras";

export interface ObrasRespostaProps {
  /** Nula sem nenhuma obra no ano. */
  resposta: RespostaObras | null;
  ano: number;
  /** Exercício do dado, dentro do bloco. */
  eyebrow: React.ReactNode;
  rodape: React.ReactNode;
}

/** Resposta de topo de `/obras`: a mesma manchete, selo e barra do card da home. */
export function ObrasResposta({
  resposta,
  ano,
  eyebrow,
  rodape,
}: ObrasRespostaProps) {
  if (!resposta) {
    return (
      <AnswerBlock
        testId="obras-resposta"
        eyebrow={eyebrow}
        question="As obras da cidade estão andando?"
        value="—"
        measure={`Nenhuma obra registrada no ObrasGov.br para ${ano}. Veja outros anos no seletor ou consulte a base do governo federal.`}
        footer={rodape}
      />
    );
  }
  return (
    <AnswerBlock
      testId="obras-resposta"
      eyebrow={eyebrow}
      question={resposta.pergunta}
      value={resposta.manchete}
      badge={
        resposta.selo ? (
          <VereditoBadge tom={resposta.selo.tom}>
            {resposta.selo.texto}
          </VereditoBadge>
        ) : null
      }
      measure={resposta.complemento}
      gauge={<BarraSituacaoObras segmentos={resposta.segmentos} />}
      footer={rodape}
    />
  );
}

export interface ObrasParadasProps {
  paralisadas: number;
  ano: number;
  /** Busca ativa no mapa; o link das obras paradas a preserva. */
  busca?: string | null;
  rodape: React.ReactNode;
}

/** Destino de "Ver no mapa": o ano e a busca ativos, filtrados nas obras paradas. */
export const hrefObrasParadasNoMapa = (
  ano: number,
  busca?: string | null,
): string => {
  const params = new URLSearchParams({ ano: String(ano) });
  if (busca) params.set("busca", busca);
  params.set("status", "paralisada");
  return `?${params.toString()}#secao-mapa-obras`;
};

/** Bloco "Alguma obra está parada?": contagem, indício e caminho até o mapa filtrado. */
export function ObrasParadas({
  paralisadas,
  ano,
  busca = null,
  rodape,
}: ObrasParadasProps) {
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
              href={hrefObrasParadasNoMapa(ano, busca)}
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
