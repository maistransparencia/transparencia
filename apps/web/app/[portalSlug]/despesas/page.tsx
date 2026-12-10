import {
  CardRodape,
  fmtCompact,
  fmtPercent,
  Indicator,
  IndicatorPanel,
  SectionHeader,
} from "@transparencia/ui";
import { ChevronDown } from "lucide-react";
import type { Metadata } from "next";
import { AvisoFonte, sourceLineProps } from "@/components/aviso-fonte";
import { DespesasAreasSection } from "@/components/despesas-areas-section";
import { DespesasFornecedoresSection } from "@/components/despesas-fornecedores-section";
import { formatExercisePeriod, PageHeader } from "@/components/page-header";
import { ParaFiscalizarSection } from "@/components/para-fiscalizar-section";
import { RadarGastosSensiveis } from "@/components/radar-gastos-sensiveis";
import { RestosAPagarVendorsChart } from "@/components/restos-a-pagar-vendors-chart";
import { RestosHistoricoLista } from "@/components/restos-historico-lista";
import { secaoIndisponivelSemProvedor } from "@/components/secao-indisponivel";
import { SectionWithHeader } from "@/components/section-with-header";
import { ShowYourWorkButton } from "@/components/show-your-work-button";
import { TermometroOpacidadeFiscal } from "@/components/termometro-opacidade-fiscal";
import { pickTense } from "@/lib/escopo-bloco";
import { createSecaoMunicipalMetadata } from "@/lib/metadata";
import { loadDespesasData } from "./loader";
import { buildDespesasViewModel } from "./view-model";

export const dynamic = "force-dynamic";

interface DespesasPageProps {
  params: Promise<{ portalSlug: string }>;
  searchParams: Promise<{ ano?: string; entidades?: string }>;
}

export async function generateMetadata({
  params,
}: DespesasPageProps): Promise<Metadata> {
  const { portalSlug } = await params;
  return createSecaoMunicipalMetadata("Despesas", portalSlug, {
    description:
      "Auditoria cidadã das despesas municipais: contas sensíveis (combustível, locações, obras, diárias), áreas de investimento e restos a pagar.",
    path: "/despesas",
    keywords: [
      "despesas municipais",
      "radar de gastos",
      "combustível",
      "obras",
      "diárias",
      "restos a pagar",
      "gastos públicos",
    ],
  });
}

export default async function DespesasPage({
  params,
  searchParams,
}: DespesasPageProps) {
  const { portalSlug } = await params;
  const resolvedSearchParams = await searchParams;
  const secaoIndisponivel = await secaoIndisponivelSemProvedor(
    portalSlug,
    "Despesas",
    "como a Prefeitura gasta o dinheiro público",
  );
  if (secaoIndisponivel) return secaoIndisponivel;
  const rawData = await loadDespesasData(portalSlug, resolvedSearchParams);
  const viewModel = buildDespesasViewModel(rawData);

  const {
    selectedYear,
    isCurrentYear,
    partialPeriod,
    metricasGerais,
    areasPorEtapa,
    fornecedoresLinhas,
    radarGastosSensiveis,
    restosResumo,
    restosHistorico,
    restosPagosNoAno,
    opacidadeContabil,
    seloFonte,
  } = viewModel;

  return (
    <div className="space-y-10">
      {/* Header Principal */}
      <PageHeader
        eyebrow={formatExercisePeriod(
          selectedYear,
          isCurrentYear,
          partialPeriod,
        )}
        title="Despesas"
        lede={`Quanto a Prefeitura pagou em ${selectedYear}, para onde foi o dinheiro e quem recebeu.`}
      >
        <AvisoFonte selo={seloFonte} />
      </PageHeader>

      {/* 1. Resumo: reservado, entregue, pago */}
      <section className="space-y-6" data-testid="despesas-resumo">
        <div className="space-y-2" data-testid="despesas-resumo-destaque">
          <h2>
            {pickTense(
              isCurrentYear,
              `Quanto a Prefeitura já pagou em ${selectedYear}?`,
              `Quanto a Prefeitura pagou em ${selectedYear}?`,
            )}
          </h2>
          <p className="stat-value-lg text-brand-text">
            {fmtCompact(metricasGerais.pago)}
          </p>
          <p className="caption">
            Valor que já saiu do caixa e foi pago a quem prestou o serviço ou
            vendeu o produto.
            {metricasGerais.empenhado > 0 && (
              <>
                {" "}
                Isso é{" "}
                <strong>{fmtPercent(metricasGerais.taxaPagamento, 1)}</strong>{" "}
                do que estava reservado ({fmtCompact(metricasGerais.empenhado)}
                ). O restante não é, necessariamente, dívida: pode ser serviço
                em andamento ou pagamento previsto para os próximos meses.
              </>
            )}
          </p>
        </div>

        <IndicatorPanel>
          <Indicator
            label="Reservado (empenhado)"
            value={fmtCompact(metricasGerais.empenhado)}
            note="Valor que a prefeitura separou no orçamento para pagar contratos e compras."
          />
          <Indicator
            label="Serviço entregue (liquidado)"
            value={fmtCompact(metricasGerais.liquidado)}
            note="Parte do reservado em que o serviço ou produto já foi recebido e conferido, mesmo que ainda não tenha sido pago."
          />
        </IndicatorPanel>

        <details className="group">
          <summary className="text-ink flex cursor-pointer items-center justify-between gap-2 text-sm font-semibold select-none">
            <span>
              Como ler estes números: reservado, entregue e pago não se somam
            </span>
            <ChevronDown className="text-mute2 h-4 w-4 shrink-0 transition-transform group-open:rotate-180" />
          </summary>
          <div className="text-ink mt-4 space-y-2.5 text-sm leading-relaxed">
            <p>
              Uma compra pública tem três passos: a prefeitura{" "}
              <strong>reserva</strong> o valor (empenho),{" "}
              <strong>confere</strong> que recebeu o que pediu (liquidação) e
              então <strong>paga</strong>.
            </p>
            <p>
              Por isso, dentro do mesmo ano, o valor pago é igual ou menor que o
              entregue, que é igual ou menor que o reservado. A diferença
              costuma ser serviço ainda em andamento ou pagamento previsto para
              os próximos meses.
            </p>
          </div>
        </details>
        <CardRodape {...sourceLineProps(seloFonte)} />
      </section>

      {/* 2. Para quais áreas o dinheiro foi */}
      {areasPorEtapa.pago.length > 0 && (
        <section className="space-y-6">
          <SectionHeader
            title="Para onde foi o dinheiro?"
            description="Saúde, educação, obras e outras áreas, da maior para a menor. Toque numa área para ver os detalhes."
          />
          <DespesasAreasSection areasPorEtapa={areasPorEtapa} />
          <CardRodape {...sourceLineProps(seloFonte)} />
        </section>
      )}

      {/* 3. Quem mais recebeu */}
      {fornecedoresLinhas.length > 0 && (
        <section className="space-y-6">
          <SectionHeader
            title="Quem mais recebeu da Prefeitura?"
            description={`As empresas e pessoas que mais receberam em ${selectedYear}, com a parte de cada uma no total pago. A folha de pagamento dos servidores não entra nesta lista.`}
          />
          <DespesasFornecedoresSection
            fornecedores={fornecedoresLinhas}
            portalSlug={portalSlug}
            ano={selectedYear}
          />
          <CardRodape {...sourceLineProps(seloFonte)} />
        </section>
      )}

      {/* 4. Gastos que merecem acompanhamento */}
      <section className="space-y-6">
        <SectionHeader
          title="Os gastos que a população mais acompanha subiram?"
          description={`Contas que a população mais acompanha: quanto cada categoria pesa no total pago em ${selectedYear} e como o valor pago mudou em relação a ${radarGastosSensiveis?.anoAnterior ?? selectedYear - 1}.`}
        />

        <RadarGastosSensiveis
          itens={radarGastosSensiveis?.itens ?? []}
          anoAtual={radarGastosSensiveis?.anoAtual ?? selectedYear}
          anoAnterior={radarGastosSensiveis?.anoAnterior ?? selectedYear - 1}
          portalSlug={portalSlug}
          entidades={resolvedSearchParams.entidades}
          totalDespesasPagas={metricasGerais.pago}
        />
        <CardRodape {...sourceLineProps(seloFonte)} />
      </section>

      <ParaFiscalizarSection description="Para conferir o que foi pago sem dizer no quê e as contas que ficaram de anos anteriores.">
        {/* Termômetro de Subitens Genéricos (.99) */}
        {opacidadeContabil?.exercicioAtual && (
          <SectionWithHeader
            id="gastos-em-outros"
            title="Quanto foi pago como “Outros”?"
            summary={`${fmtPercent(opacidadeContabil.exercicioAtual.taxaValorOpacidadePct, 1)} dos pagamentos de ${selectedYear} foram registrados como “Outros”, sem dizer no quê`}
          >
            <div className="space-y-6">
              <TermometroOpacidadeFiscal
                data={opacidadeContabil}
                portalSlug={portalSlug}
                entidades={resolvedSearchParams.entidades}
                showHeader={false}
              />
              <CardRodape {...sourceLineProps(seloFonte)} />
            </div>
          </SectionWithHeader>
        )}

        {/* Dívidas de anos anteriores */}
        <SectionWithHeader
          id="restos-a-pagar"
          title="Quanto a Prefeitura ainda deve de anos anteriores?"
          description={`Compras feitas em anos passados que ainda não foram pagas e foram levadas para ${selectedYear}.`}
          summary={`${fmtCompact(restosResumo.totalPendente)} ainda a pagar a ${restosResumo.fornecedoresAguardando} fornecedores · ${fmtCompact(restosPagosNoAno)} pagos em ${selectedYear}`}
        >
          <div className="space-y-6">
            <IndicatorPanel tone="warn">
              <Indicator
                label="Total pendente"
                value={fmtCompact(restosResumo.totalPendente)}
                tone="warn"
                note={
                  restosResumo.totalLiquidadoPendente > 0
                    ? `${fmtCompact(restosResumo.totalLiquidadoPendente)} liquidados`
                    : `pendentes a ${restosResumo.fornecedoresAguardando} fornecedores`
                }
              />
              <Indicator
                label="Fornecedores aguardando"
                value={restosResumo.fornecedoresAguardando}
                note="Empresas e pessoas com valores em aberto."
              />
              <Indicator
                label="Pendência mais antiga desde"
                value={restosResumo.dividaMaisAntigaAno}
                note="Ano estimado: o portal não informa em que ano a conta surgiu. Quanto mais antiga, mais atenção merece."
              />
              <Indicator
                label={`Já pago em ${selectedYear}`}
                value={fmtCompact(restosPagosNoAno)}
                note={
                  isCurrentYear
                    ? "Pago até agora neste ano por contas de anos anteriores."
                    : "Pago no ano por contas de anos anteriores."
                }
              />
            </IndicatorPanel>

            {restosHistorico.length > 0 && (
              <div className="space-y-3" data-testid="restos-historico">
                <h3>
                  A Prefeitura está pagando as contas de anos anteriores? (
                  {restosHistorico[0].ano}–
                  {restosHistorico[restosHistorico.length - 1].ano})
                </h3>
                <RestosHistoricoLista linhas={restosHistorico} />
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-sm">
                    <thead>
                      <tr>
                        <th scope="col">Ano</th>
                        <th scope="col" className="numeric">
                          Contas levadas para o ano
                        </th>
                        <th scope="col" className="numeric">
                          Pago no ano
                        </th>
                        <th scope="col" className="numeric">
                          Ainda a pagar
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {restosHistorico.map((linha) => (
                        <tr key={linha.ano}>
                          <td>{linha.ano}</td>
                          <td className="numeric">
                            {fmtCompact(linha.restosInscritos)}
                          </td>
                          <td className="numeric">
                            {fmtCompact(linha.restosPagos)}
                          </td>
                          <td className="numeric">
                            {fmtCompact(linha.saldoRestos)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="caption">
                  Cada linha mostra a situação daquele ano. O que não é pago
                  passa para o ano seguinte, então a mesma conta aparece em mais
                  de um ano: somar as linhas contaria a mesma conta várias
                  vezes. Só "Pago no ano" pode ser somado.
                </p>
              </div>
            )}

            <ShowYourWorkButton
              portalSlug={portalSlug}
              tipo="restos_a_pagar"
              ano={selectedYear}
              entidades={resolvedSearchParams.entidades}
              variante="link"
              rotulo={`Baixar os restos a pagar de ${selectedYear} (planilha CSV)`}
              legenda="Traz cada conta de anos anteriores com fornecedor, valor reservado, entregue, pago e o que ainda falta pagar, na situação do ano escolhido."
            />

            {/* Top 5 Credores com Maior Saldo Pendente */}
            {restosResumo.topFornecedores.length > 0 && (
              <RestosAPagarVendorsChart
                items={restosResumo.topFornecedores}
                portalSlug={portalSlug}
                ano={selectedYear}
              />
            )}

            <details className="group">
              <summary className="text-ink flex cursor-pointer items-center justify-between gap-2 text-sm font-semibold select-none">
                <span>O que são restos a pagar?</span>
                <ChevronDown className="text-mute2 h-4 w-4 shrink-0 transition-transform group-open:rotate-180" />
              </summary>
              <div className="text-ink mt-4 space-y-2.5 text-sm leading-relaxed">
                <p>
                  É a conta que sobra de um ano para o outro. Isso é comum:
                  contratos assinados no fim do ano podem ser pagos no começo do
                  seguinte.
                </p>
                <p>Há dois tipos:</p>
                <ul className="space-y-1.5">
                  <li>
                    • <strong>Já entregues e conferidos</strong> (restos
                    processados): o serviço ou o bem já foi recebido e falta só
                    pagar.
                  </li>
                  <li>
                    • <strong>Ainda em andamento</strong> (restos não
                    processados): dependem de conferência antes do pagamento.
                  </li>
                </ul>
                <p className="text-mute2">
                  Ter resto a pagar não indica erro. Boa parte é prazo normal de
                  execução. Para entender cada caso, vale consultar o processo.
                </p>
              </div>
            </details>
            <CardRodape {...sourceLineProps(seloFonte)} />
          </div>
        </SectionWithHeader>
      </ParaFiscalizarSection>
    </div>
  );
}
