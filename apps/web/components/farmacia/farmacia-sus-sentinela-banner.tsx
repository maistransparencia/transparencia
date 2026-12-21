import { fmtDate, LeiLink } from "@transparencia/ui";
import { FarmaciaAcoesCivicas } from "./farmacia-acoes-civicas";

export interface FarmaciaSusSentinelaBannerProps {
  leiUrl: string;
  leiOrganicaUrl: string;
  /** Lei de Acesso à Informação, base do pedido. */
  leiAcessoUrl: string;
  /** Data (ISO) da última lista de estoque; nula quando não há nenhuma. */
  dataPosicaoMaisRecente: string | null;
  requerimento: string;
  textoWhatsApp: string;
}

/** "Por que não vemos o estoque?": a lista está parada e a tela não sabe a causa; o pedido de informação à Prefeitura é opcional. */
export function FarmaciaSusSentinelaBanner({
  leiUrl,
  leiOrganicaUrl,
  leiAcessoUrl,
  dataPosicaoMaisRecente,
  requerimento,
  textoWhatsApp,
}: FarmaciaSusSentinelaBannerProps) {
  return (
    <section
      id="sem-estoque"
      aria-labelledby="farmacia-sem-estoque-titulo"
      className="panel space-y-3"
    >
      <h2 id="farmacia-sem-estoque-titulo">Por que não vemos o estoque?</h2>
      <div className="space-y-1">
        <p>
          {dataPosicaoMaisRecente
            ? `A última lista é de ${fmtDate(dataPosicaoMaisRecente)}.`
            : "Não há lista de estoque recente."}{" "}
          Pode ser que a lista não tenha sido enviada ou que o sistema de envio
          tenha mudado.
        </p>
        <p>
          Isso não diz se há ou não remédio nos postos: para saber, procure a
          unidade de saúde.
        </p>
      </div>
      <details className="group">
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold underline underline-offset-4">
          Quer pedir explicação à Prefeitura? (opcional)
        </summary>
        <div className="space-y-3 pt-2">
          <p>
            Use o modelo de pedido de informação. A{" "}
            <LeiLink label="Lei nº 14.654/2023" url={leiUrl} /> prevê que os
            gestores do SUS divulguem o estoque dos medicamentos em suas páginas
            na internet, com atualização quinzenal (
            <LeiLink
              label="art. 6º-A da Lei nº 8.080/1990"
              url={leiOrganicaUrl}
            />
            ). O pedido se apoia na{" "}
            <LeiLink label="Lei de Acesso à Informação" url={leiAcessoUrl} />,
            que dá 20 dias para a resposta, e só pergunta onde essa lista está e
            o que mudou.
          </p>
          <FarmaciaAcoesCivicas
            variante="pedido"
            requerimento={requerimento}
            textoWhatsApp={textoWhatsApp}
            rotuloCopiar="Copiar pedido de informação"
            mensagemCopiado="Pedido copiado."
            mensagemErro="Não foi possível copiar o pedido. Tente novamente."
          />
        </div>
      </details>
    </section>
  );
}
