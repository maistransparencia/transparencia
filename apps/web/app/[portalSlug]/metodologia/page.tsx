import { getPortalSlugs } from "@transparencia/db";
import { SectionHeader } from "@transparencia/ui";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LeiLink } from "@/components/lei-e-fonte";
import { PageEyebrow } from "@/components/page-eyebrow";
import { LEGISLACAO } from "@/lib/constants/legislacao";
import { createPortalMetadata } from "@/lib/metadata";
import { loadMetodologiaData } from "./loader";
import { buildMetodologiaViewModel } from "./view-model";

export const dynamic = "force-dynamic";

interface MetodologiaPageProps {
  params: Promise<{ portalSlug: string }>;
}

const capitalizeFirstLetter = (texto: string) =>
  texto.charAt(0).toUpperCase() + texto.slice(1);

export async function generateMetadata({
  params,
}: MetodologiaPageProps): Promise<Metadata> {
  const { portalSlug } = await params;
  return createPortalMetadata("Metodologia e fontes", portalSlug, {
    description:
      "De onde vêm os números do portal, o que ele ainda não cobre e o que promete.",
    path: "/metodologia",
    keywords: ["metodologia", "fontes dos dados", "transparência"],
  });
}

export default async function MetodologiaPage({
  params,
}: MetodologiaPageProps) {
  const { portalSlug } = await params;
  if (!(await getPortalSlugs()).includes(portalSlug)) notFound();
  const { fontes, cobertura, lacunas, divergencias } =
    buildMetodologiaViewModel(await loadMetodologiaData(portalSlug));

  return (
    <div className="space-y-10">
      <div className="space-y-2">
        <PageEyebrow>Transparência</PageEyebrow>
        <h1>Metodologia e fontes</h1>
        <p className="text-mute2 text-sm leading-relaxed">
          De onde vêm os números, o que este portal ainda não cobre e o que ele
          promete.
        </p>
      </div>

      <section className="space-y-4">
        <SectionHeader
          title="De onde vêm os números?"
          description="Os números vêm de fontes oficiais e públicas, listadas abaixo."
        />
        {fontes.length === 0 ? (
          <p className="text-mute2 text-sm">Fontes ainda não disponíveis.</p>
        ) : (
          <ul className="border-line border-t" data-testid="metodologia-fontes">
            {fontes.map((fonte) => (
              <li
                key={fonte.fonte}
                className="border-line2 space-y-1 border-b py-3"
              >
                <span className="block">
                  {capitalizeFirstLetter(fonte.descricao)}
                </span>
                {fonte.fonteOficial && (
                  <p className="caption">
                    <strong>Fonte oficial:</strong>{" "}
                    {fonte.fonteOficial.url ? (
                      <LeiLink
                        label={fonte.fonteOficial.nome}
                        url={fonte.fonteOficial.url}
                      />
                    ) : (
                      fonte.fonteOficial.nome
                    )}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
        <p className="text-mute2 text-sm" data-testid="metodologia-cobertura">
          {cobertura}{" "}
          <Link href={`/${portalSlug}/como-atualizamos`}>
            Ver quando buscamos cada fonte
          </Link>
          .
        </p>
      </section>

      <section className="space-y-4" id="selos-da-pagina-inicial">
        <SectionHeader
          title="Como o resumo da página inicial decide cada selo?"
          description="Cada selo vem de uma regra objetiva: um limite ou mínimo previsto em lei, ou uma mudança que dá para conferir. Não há julgamento nosso."
        />
        <ul className="space-y-3" data-testid="metodologia-selos">
          <li>
            <strong>Gasto com pessoal.</strong> A{" "}
            <LeiLink label={LEGISLACAO.lrf.nome} url={LEGISLACAO.lrf.url} />{" "}
            limita quanto da receita da Prefeitura pode ir para salários e
            encargos, com três marcas sobre a receita corrente líquida: o limite
            de alerta (90% do limite máximo, art. 59, § 1º, II), o limite
            prudencial (95% do limite máximo, art. 22, parágrafo único) e o
            limite máximo (art. 20, III, "b"). "Abaixo do limite prudencial"
            quer dizer que o gasto ainda não chegou à faixa em que a Prefeitura
            fica impedida de criar novas despesas de pessoal. A faixa de alerta,
            entre 90% e 95% do limite máximo, não gera selo de atenção. "Acima
            do limite prudencial" é a faixa entre o prudencial e o limite
            máximo, com essas restrições. "Acima do limite máximo" é quando o
            teto foi ultrapassado. Usamos o percentual que a própria Prefeitura
            informou ao Tesouro Nacional.
          </li>
          <li>
            <strong>Obras.</strong> "Merece atenção" aparece quando há pelo
            menos uma obra marcada como parada na base federal de obras. Sem
            obra parada, o selo fica neutro: não dizemos que as obras "vão bem".
          </li>
          <li>
            <strong>Mínimo em saúde.</strong> A{" "}
            <LeiLink
              label={LEGISLACAO.lcp141.nome}
              url={LEGISLACAO.lcp141.url}
            />{" "}
            manda aplicar em saúde pelo menos 15% da receita de impostos. Se o
            aplicado é igual ou maior que o mínimo, o selo é "em dia". O
            percentual é o declarado pelo próprio município ao SIOPS (saúde) e
            ao SIOPE (educação); é um dado preliminar, que pode mudar se o
            município o retificar.
          </li>
          <li>
            <strong>Mínimo em educação.</strong> O artigo 212 da{" "}
            <LeiLink
              label={LEGISLACAO.constituicao.nome}
              url={LEGISLACAO.constituicao.url}
            />{" "}
            manda aplicar em educação pelo menos 25% da receita de impostos.
            Igual ou acima do mínimo é "em dia".
          </li>
          <li>
            <strong>Saúde e educação abaixo do mínimo.</strong> O mínimo vale
            para o ano inteiro. No ano em andamento, aparece "Em andamento", sem
            alerta, porque o gasto ainda está sendo feito. Só depois que o ano
            termina abaixo do mínimo o selo vira "Merece atenção".
          </li>
          <li>
            <strong>Ideb.</strong> Comparamos a nota mais recente com a
            anterior. Se subiu, "em dia"; se ficou igual, neutro; se caiu,
            "Merece atenção". É só a mudança na nota, sem avaliar o motivo. A
            nota anterior que aparece ("era 5,4") é calculada: a nota atual
            menos o crescimento em pontos publicado.
          </li>
          <li>
            <strong>Emendas federais, arrecadação, despesa e caixa.</strong> São
            números para acompanhar. Não existe limite legal que permita dizer
            se estão bem ou mal, então ficam sempre neutros.
          </li>
        </ul>
      </section>

      <section className="space-y-4" id="caixa-conferido">
        <SectionHeader
          title="Como conferimos o dinheiro em caixa?"
          description="O mesmo número chega ao Tesouro Nacional por dois caminhos."
        />
        <p>
          A Prefeitura informa o saldo em caixa ao Tesouro Nacional na Matriz de
          Saldos Contábeis (Siconfi) e, a cada quadrimestre (ou semestre, nas
          cidades menores), no Relatório de Gestão Fiscal (RGF). Comparamos os
          dois valores no fim de cada período.
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Confere.</strong> Se a diferença é de até 5% do valor do
            RGF, mostramos o saldo do Siconfi, mês a mês.
          </li>
          <li>
            <strong>Diverge.</strong> Se a diferença é maior, mostramos o valor
            declarado no RGF, do último período disponível, e não mostramos a
            divisão entre dinheiro com e sem destino definido. Usamos o RGF como
            referência por ser o demonstrativo previsto na Lei de
            Responsabilidade Fiscal. Ele também é uma declaração da própria
            Prefeitura, e não uma auditoria; por isso mostramos de onde vem o
            valor.
          </li>
          <li>
            <strong>Sem RGF para comparar.</strong> Mostramos o saldo do
            Siconfi, com a nota de que ainda não foi conferido.
          </li>
          <li>
            <strong>RGF sem caixa da Prefeitura no Siconfi.</strong> Se o RGF
            traz o valor e o Siconfi não traz caixa da Prefeitura no mês, vale o
            RGF, e os meses anteriores desse período não entram no histórico.
          </li>
          <li>
            <strong>Com e sem destino definido.</strong> "Com destino definido
            em lei" é o dinheiro que só pode ser usado em uma finalidade, como
            saúde, educação ou assistência social, por lei ou por convênio. "Sem
            destino definido em lei" é o restante. A divisão só aparece quando o
            saldo confere com o Relatório de Gestão Fiscal, mais da metade do
            dinheiro tem origem identificada e nenhum grupo com destino definido
            aparece com saldo negativo relevante. Fora disso, a divisão não pôde
            ser confirmada.
          </li>
          <li>
            <strong>Variação sobre o ano anterior e histórico.</strong> A
            variação só aparece quando os dois anos conferem e o valor do ano
            anterior não é próximo de zero. O histórico mensal deixa de fora os
            meses que divergem do RGF e marca os que ainda não foram conferidos.
          </li>
        </ul>
      </section>

      <section className="space-y-4" id="cidades-sem-portal">
        <SectionHeader
          title="De onde vêm os dados de cidades sem portal da Prefeitura?"
          description="Algumas cidades ainda não têm o portal da Prefeitura neste site."
        />
        <p data-testid="metodologia-sem-portal">
          Nessas cidades, os dados vêm de órgãos federais e estaduais. Este site
          ainda não tem os dados da própria Prefeitura, como receitas e despesas
          detalhadas.
        </p>
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="O que o portal ainda não cobre?"
          description="Limites que o cidadão precisa conhecer para ler os números."
        />
        {lacunas.length === 0 ? (
          <p className="text-mute2 text-sm">
            Nenhuma lacuna conhecida no momento.
          </p>
        ) : (
          <ul className="space-y-3" data-testid="metodologia-lacunas">
            {lacunas.map((lacuna) => (
              <li key={lacuna.codigo}>{lacuna.textoCidadao}</li>
            ))}
          </ul>
        )}
      </section>

      {divergencias.length > 0 && (
        <section className="space-y-4">
          <SectionHeader
            title="Onde o número pode diferir de outra publicação oficial?"
            description="Casos em que o valor mostrado aqui pode não bater com outro documento público."
          />
          <ul className="space-y-3" data-testid="metodologia-divergencias">
            {divergencias.map((divergencia) => (
              <li key={divergencia.codigo}>{divergencia.textoCidadao}</li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-4">
        <SectionHeader
          title="O que o portal promete?"
          description="Compromissos que dá para conferir no código aberto."
        />
        <ul className="space-y-3" data-testid="metodologia-promessas">
          <li>
            O texto e o e-mail que você escreve em "Sugestão ou erro" não vão
            para a ferramenta que mede o uso do site.
          </li>
          <li>
            "Sugestão ou erro" guarda seu relato com a página em que você
            estava. Não é um processo formal de resposta.
          </li>
        </ul>
      </section>
    </div>
  );
}
