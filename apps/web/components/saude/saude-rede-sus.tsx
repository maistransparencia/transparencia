import type {
  SaudeRedeAnoDTO,
  SaudeRedePorMilMoradoresDTO,
} from "@transparencia/db";
import { fmtNumber } from "@transparencia/ui";

import { SaudeDetalhesModal } from "./saude-detalhes-modal";

export interface SaudeRedeDetalhesProps {
  rede: SaudeRedePorMilMoradoresDTO;
}

const formatPorMil = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const porMilOuTraco = (valor: number | null): string =>
  valor === null ? "—" : formatPorMil.format(valor);

const temTraco = (ano: SaudeRedeAnoDTO): boolean =>
  [
    ano.totalLeitosSus,
    ano.totalLeitosExistentes,
    ano.totalProfissionaisSus,
    ano.totalProfissionais,
  ].some((valor) => valor === null);

/** Célula da série: "27 de 28" e, embaixo, quanto isso dá por mil moradores. */
function CelulaRede({
  sus,
  total,
  porMil,
}: {
  sus: number | null;
  total: number | null;
  porMil: number | null;
}) {
  if (sus === null) return <td className="numeric">—</td>;
  return (
    <td className="numeric">
      {fmtNumber(sus)}
      {total !== null ? (
        <span className="text-mute2"> de {fmtNumber(total)}</span>
      ) : null}
      {porMil !== null ? (
        <span className="caption block">
          {porMilOuTraco(porMil)} por mil moradores
        </span>
      ) : null}
    </td>
  );
}

/** "Ver detalhes" do bloco de leitos e profissionais: como o número é contado e a série por ano. */
export function SaudeRedeDetalhes({ rede }: SaudeRedeDetalhesProps) {
  const { serie } = rede;
  const maisRecente = serie.at(-1);
  const anoEstimado = serie.find(
    (ano) => ano.populacaoEstimada && ano.anoPopulacaoReferencia !== null,
  );
  const anoSemPopulacao = serie.find(
    (ano) =>
      ano.populacaoResidente === null &&
      (ano.totalLeitosExistentes !== null || ano.totalProfissionais !== null),
  );
  const porMilReferencia = maisRecente
    ? `${porMilOuTraco(maisRecente.leitosSusPorMilMoradores)} leitos do SUS e ${porMilOuTraco(maisRecente.profissionaisSusPorMilMoradores)} profissionais do SUS por mil moradores em ${maisRecente.ano}${maisRecente.populacaoEstimada ? " (população estimada)" : ""}`
    : null;

  return (
    <SaudeDetalhesModal titulo="Detalhes de leitos e profissionais">
      <div className="space-y-4">
        <p className="caption">
          Leitos e profissionais vêm do Cadastro Nacional de Estabelecimentos de
          Saúde (CNES), na competência mais recente de cada ano. Quem trabalha
          em mais de um local conta uma vez só, pelo número do Cartão Nacional
          de Saúde (CNS); vínculo sem esse número não entra na contagem de
          pessoas. O número não mede a qualidade do atendimento nem se os leitos
          estão ocupados.
        </p>
        <p className="caption">
          Por mil moradores quer dizer: para cada 1.000 pessoas que moram no
          município. Cálculo do Portal: total dividido pela população do
          município, vezes mil.
          {porMilReferencia ? ` Resultado: ${porMilReferencia}.` : ""}
          {anoEstimado
            ? ` A população de ${anoEstimado.ano} ainda não foi divulgada: o cálculo usa a de ${anoEstimado.anoPopulacaoReferencia}, por isso é uma estimativa.`
            : ""}
          {anoSemPopulacao
            ? ` Em ${anoSemPopulacao.ano} não há população divulgada para o município, por isso não foi possível calcular por mil moradores.`
            : ""}
          {serie.some(temTraco)
            ? " O traço (—) indica que a fonte não trouxe o dado; não quer dizer zero."
            : ""}
        </p>
        {serie.length > 1 ? (
          <table>
            <thead>
              <tr>
                <th scope="col">Ano</th>
                <th scope="col" className="numeric">
                  Leitos do SUS
                </th>
                <th scope="col" className="numeric">
                  Profissionais do SUS
                </th>
              </tr>
            </thead>
            <tbody>
              {[...serie].reverse().map((ano) => (
                <tr key={ano.ano}>
                  <td>
                    {ano.ano}
                    {ano.populacaoEstimada ? (
                      <span className="caption block">população estimada</span>
                    ) : null}
                  </td>
                  <CelulaRede
                    sus={ano.totalLeitosSus}
                    total={ano.totalLeitosExistentes}
                    porMil={ano.leitosSusPorMilMoradores}
                  />
                  <CelulaRede
                    sus={ano.totalProfissionaisSus}
                    total={ano.totalProfissionais}
                    porMil={ano.profissionaisSusPorMilMoradores}
                  />
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
      </div>
    </SaudeDetalhesModal>
  );
}
