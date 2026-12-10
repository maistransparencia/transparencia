import { CardRodape } from "@transparencia/ui";
import Link from "next/link";
import { urlLegislacao } from "@/lib/constants/legislacao";
import {
  montarCardRemedios,
  type RemediosCardParams,
} from "@/lib/situacao-cidade";
import { FarmaciaAcoesCivicas } from "./farmacia/farmacia-acoes-civicas";
import { FarmaciaBuscaForm } from "./farmacia/farmacia-busca-form";
import { FontesLinks } from "./fontes-links";
import { CLASSE_LINK_LEI } from "./medidor-limite";

export interface RemediosCardProps extends RemediosCardParams {
  farmaciaIndiceUrl: string;
  farmaciaRequerimento?: string;
  farmaciaTextoWhatsApp?: string;
  farmaciaExemplos?: {
    codigoPrincipioAtivo: string;
    nomePrincipioAtivo: string;
    href: string;
  }[];
}

/** Card de ferramenta: sem selo e sem valor; só em cidade com farmácia SUS, logo abaixo do título. */
export function RemediosCard(props: RemediosCardProps) {
  const card = montarCardRemedios(props);
  if (!card) return null;
  const exemplos = props.farmaciaExemplos ?? [];
  return (
    <article
      id="remedios-no-posto"
      aria-label="Remédios no posto"
      className="panel panel-top space-y-4"
    >
      <div className="space-y-1">
        <p className="eyebrow">Remédios no posto</p>
        <h3>{card.pergunta}</h3>
        {card.legenda ? <p className="caption">{card.legenda}</p> : null}
        {card.notaPeriodo ? (
          <p className="caption">{card.notaPeriodo}</p>
        ) : null}
      </div>
      {card.status === "apagao" ? (
        <div className="space-y-3">
          <p className="text-sm">
            Não encontramos estoque divulgado nos últimos 15 dias. Isso não quer
            dizer que falta remédio: pode ser que a informação não tenha sido
            publicada. A{" "}
            <a
              href={urlLegislacao("lei14654")}
              target="_blank"
              rel="noopener noreferrer"
              className={CLASSE_LINK_LEI}
            >
              Lei 14.654/2023
            </a>{" "}
            pede divulgação atualizada.
          </p>
          {props.farmaciaRequerimento && props.farmaciaTextoWhatsApp && (
            <FarmaciaAcoesCivicas
              requerimento={props.farmaciaRequerimento}
              textoWhatsApp={props.farmaciaTextoWhatsApp}
              caminhoCompartilhamento={card.detailUrl}
            />
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <FarmaciaBuscaForm action={card.detailUrl} />
          {exemplos.length > 0 && (
            <div className="space-y-1">
              <p className="caption">Remédios comuns</p>
              {/* biome-ignore lint/a11y/noRedundantRoles: display: contents apaga a semântica de lista no Safari; o role explícito a devolve */}
              <ul role="list" className="flex flex-wrap gap-x-4">
                {exemplos.map((exemplo) => (
                  <li key={exemplo.codigoPrincipioAtivo}>
                    <Link
                      href={exemplo.href}
                      className="text-brand-text inline-flex min-h-11 items-center underline underline-offset-2"
                    >
                      {exemplo.nomePrincipioAtivo}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
      <CardRodape
        source={<FontesLinks fontes={card.fontes} />}
        href={
          card.status === "conforme" ? props.farmaciaIndiceUrl : card.detailUrl
        }
        actionLabel={
          card.status === "conforme" ? "Ver todos de A a Z" : "Ver detalhes"
        }
        linkComponent={Link}
      />
    </article>
  );
}
