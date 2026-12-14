import { AnswerBlock } from "@transparencia/ui";
import Link from "next/link";
import type { ReactNode } from "react";
import type { RespostaFarmacia } from "@/lib/situacao-cidade";
import { FarmaciaBuscaDestaque } from "./farmacia-busca-destaque";

export interface FarmaciaRespostaProps {
  resposta: RespostaFarmacia;
  busca: string;
  /** Rota da página, destino do formulário de busca. */
  action: string;
  exemplos: { nomePrincipioAtivo: string; href: string }[];
  /** Âncora do índice A–Z, oferecida quando a busca não acha nada. */
  hrefIndice: string;
  /** "Situação atual, não de {ano}": a lista de estoque é a de hoje, mesmo com o seletor em outro ano. */
  notaPeriodo: string | null;
  /** Linha de Fonte do bloco. */
  rodape: ReactNode;
}

/** Resposta de topo de `/farmacia`: a pergunta da home, as unidades que informaram a lista e a busca como ferramenta do bloco. */
export function FarmaciaResposta({
  resposta,
  busca,
  action,
  exemplos,
  hrefIndice,
  notaPeriodo,
  rodape,
}: FarmaciaRespostaProps) {
  const anuncio = resposta.mostrarBusca
    ? `${resposta.valor} ${resposta.medida}`
    : "";
  const notas: ReactNode[] = [
    ...(resposta.avisoBuscaCurta
      ? ["Digite pelo menos 2 letras para buscar."]
      : []),
    ...(resposta.semResultadoNaBusca
      ? [
          <span key="dica">
            Tente o nome da substância, não o nome de marca. Ou veja os remédios{" "}
            <Link
              href={hrefIndice}
              className="text-brand-text underline underline-offset-2"
            >
              de A a Z
            </Link>
            .
          </span>,
        ]
      : []),
    ...resposta.notas,
    ...(notaPeriodo ? [notaPeriodo] : []),
  ];
  return (
    <AnswerBlock
      id="farmacia-resposta"
      testId="farmacia-resposta"
      eyebrow={resposta.eyebrow}
      question={resposta.pergunta}
      value={resposta.valor}
      valueTone={resposta.tomValor}
      measure={resposta.medida}
      tool={
        resposta.mostrarBusca ? (
          <>
            <FarmaciaBuscaDestaque
              key={busca}
              action={action}
              defaultValue={busca}
              exemplos={exemplos}
            />
            {/* Mesmo elemento entre buscas: a leitura de tela anuncia o novo resultado. */}
            <p role="status" className="sr-only">
              {busca.length > 0 ? anuncio : ""}
            </p>
          </>
        ) : null
      }
      notes={notas}
      footer={rodape}
    />
  );
}
