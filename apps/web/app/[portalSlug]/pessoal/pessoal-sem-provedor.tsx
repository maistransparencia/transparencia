import {
  getAnosComRgfPessoal,
  getAvisoRgfAusente,
  getRgfPessoalPorAno,
} from "@transparencia/db";
import {
  CardRodape,
  fmtCompact,
  fmtPercent,
  SectionHeader,
  ThresholdMeter,
} from "@transparencia/ui";
import { redirect } from "next/navigation";
import { AvisoRgfAusente } from "@/components/aviso-rgf-ausente";
import { LeiLink } from "@/components/lei-e-fonte";
import { formatExercisePeriod, PageHeader } from "@/components/page-header";
import {
  SecaoIndisponivel,
  SecaoSemDadoNoAno,
} from "@/components/secao-indisponivel";
import {
  resolverAnoDaSecao,
  TEXTOS_SEM_DADO_NO_ANO,
  urlDaSecaoNoAno,
} from "@/lib/ano-padrao-secao";
import { FONTES_OFICIAIS } from "@/lib/constants/fontes-oficiais";
import { urlLegislacao } from "@/lib/constants/legislacao";
import {
  TEXTOS_DADO_A_CONFERIR,
  TEXTOS_PERIODO_OCULTO,
} from "@/lib/dado-a-conferir";
import { pickTense } from "@/lib/escopo-bloco";
import { utcReferenceDate } from "@/lib/frescor-fontes";
import { mancheteLrfPessoal } from "@/lib/situacao-cidade";

export interface PessoalSemProvedorProps {
  portalSlug: string;
  searchParams: { ano?: string; entidades?: string };
}

/** Cidade sem portal municipal: só o limite de gasto com pessoal do RGF enviado ao Tesouro. */
export async function PessoalSemProvedor({
  portalSlug,
  searchParams,
}: PessoalSemProvedorProps) {
  const anos = await getAnosComRgfPessoal(portalSlug);
  const escolha = resolverAnoDaSecao({
    anoPedido: searchParams.ano,
    anos,
    anoCorrente: new Date().getFullYear(),
  });
  if (escolha.tipo === "sem_dado") {
    return <SecaoIndisponivel portalSlug={portalSlug} titulo="Pessoal" />;
  }
  if (escolha.tipo === "redirecionar") {
    redirect(
      urlDaSecaoNoAno({
        portalSlug,
        caminho: "pessoal",
        ano: escolha.ano,
        searchParams,
      }),
    );
  }
  if (escolha.tipo === "sem_dado_no_ano") {
    return (
      <SecaoSemDadoNoAno
        portalSlug={portalSlug}
        titulo="Pessoal"
        mensagem={TEXTOS_SEM_DADO_NO_ANO.pessoal(escolha.ano)}
        ultimoAno={escolha.ultimoAno}
        caminho="pessoal"
      />
    );
  }
  const selectedYear = escolha.ano;
  const [rgfPorAno, avisoRgfAusente] = await Promise.all([
    getRgfPessoalPorAno({ years: [selectedYear], portalSlug }).catch(
      () => null,
    ),
    getAvisoRgfAusente(portalSlug, utcReferenceDate(), selectedYear).catch(
      () => null,
    ),
  ]);
  const dadosAno = rgfPorAno?.get(selectedYear);
  const rgf = dadosAno?.rgf ?? null;
  const limites = dadosAno?.limitesLrf ?? null;

  if (!rgf) {
    return <SecaoIndisponivel portalSlug={portalSlug} titulo="Pessoal" />;
  }

  const periodo = `${rgf.periodo}º ${rgf.periodicidade === "semestral" ? "semestre" : "quadrimestre"} de ${selectedYear}`;

  const perguntaLimite = pickTense(
    selectedYear === new Date().getFullYear(),
    "A Prefeitura respeita o limite de gasto com pessoal?",
    `A Prefeitura respeitou o limite de gasto com pessoal em ${selectedYear}?`,
  );

  return (
    <div className="space-y-8 pb-10">
      <PageHeader
        eyebrow={formatExercisePeriod(selectedYear, false)}
        title="Gasto com pessoal"
        lede={
          <>
            A{" "}
            <LeiLink
              label="Lei de Responsabilidade Fiscal"
              url={urlLegislacao("lrf", "art20")}
            />{" "}
            limita quanto da receita a Prefeitura pode gastar com pessoal.
          </>
        }
      />

      <AvisoRgfAusente texto={avisoRgfAusente} />

      <section
        className="space-y-3"
        id="limite-pessoal"
        data-testid="pessoal-lrf-destaque"
      >
        <SectionHeader title={perguntaLimite} />
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-1">
            <p className="eyebrow">Gasto com pessoal sobre a receita</p>
            <p
              className={`stat-value-lg ${rgf.dadoAConferir ? "" : "text-brand-text"}`}
            >
              {mancheteLrfPessoal(rgf)}
            </p>
            {limites && !rgf.dadoAConferir ? (
              <p className="caption">
                Limite legal: {fmtPercent(limites.maximo)}. Alerta a partir de{" "}
                {fmtPercent(limites.alerta)}; prudencial a partir de{" "}
                {fmtPercent(limites.prudencial)}.
              </p>
            ) : null}
          </div>
          {rgf.ocultoPorAnoAnterior ? null : (
            <div className="space-y-1">
              <p className="eyebrow">Gasto com pessoal em 12 meses</p>
              <p className="stat-value-lg">
                {fmtCompact(rgf.despesaPessoal12Meses)}
              </p>
              <p className="caption">
                Receita-base do limite (receita corrente líquida ajustada):{" "}
                {fmtCompact(rgf.receitaCorrenteLiquidaAjustada)}.
              </p>
            </div>
          )}
        </div>
        {limites && !rgf.dadoAConferir ? (
          <ThresholdMeter
            value={rgf.percentualDespesaPessoal}
            max={Math.ceil(limites.maximo / 10) * 10}
            bands={[
              { from: 0, tone: "ok" },
              { from: limites.alerta, tone: "warn" },
              { from: limites.prudencial, tone: "danger" },
            ]}
            label="Gasto com pessoal sobre a receita"
            valueText={`${fmtPercent(rgf.percentualDespesaPessoal, 2)} da receita; teto de ${fmtPercent(limites.maximo)}`}
          />
        ) : null}
        {rgf.ocultoPorAnoAnterior ? (
          <p className="caption">{TEXTOS_PERIODO_OCULTO.motivo}</p>
        ) : null}
        {rgf.dadoAConferir && !rgf.ocultoPorAnoAnterior ? (
          <>
            <p>
              {TEXTOS_DADO_A_CONFERIR.valoresEnviados(
                fmtCompact(rgf.despesaPessoal12Meses),
                fmtCompact(rgf.receitaCorrenteLiquidaAjustada),
                periodo,
              )}
            </p>
            <p className="caption">{TEXTOS_DADO_A_CONFERIR.nota}</p>
          </>
        ) : null}
        <p className="caption">
          {rgf.ocultoPorAnoAnterior
            ? null
            : `Este é o número oficial do RGF (${periodo}) enviado pela Prefeitura ao Tesouro; não é calculado por nós. `}
          A folha de pagamento por servidor vem do portal da cidade e ainda não
          está aqui.
        </p>
        <CardRodape
          source={
            <>
              <LeiLink
                label={`${FONTES_OFICIAIS.siconfi.nome} (Tesouro Nacional)`}
                url={FONTES_OFICIAIS.siconfi.url}
              />
              , Relatório de Gestão Fiscal
            </>
          }
        />
      </section>
    </div>
  );
}
