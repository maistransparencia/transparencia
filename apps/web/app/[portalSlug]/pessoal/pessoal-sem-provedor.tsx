import {
  getAnosComRgfPessoal,
  getAvisoRgfAusente,
  getRgfPessoalPorAno,
} from "@transparencia/db";
import {
  AnswerBlock,
  CardRodape,
  fmtCompact,
  fmtPercent,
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
        <AnswerBlock
          eyebrow={formatExercisePeriod(selectedYear, false)}
          question={perguntaLimite}
          value={mancheteLrfPessoal(rgf)}
          valueTone={rgf.dadoAConferir ? "ink" : "brand"}
          measure="Gasto com pessoal sobre a receita"
          finding={
            limites && !rgf.dadoAConferir
              ? `Limite legal: ${fmtPercent(limites.maximo)}. Alerta a partir de ${fmtPercent(limites.alerta)}; prudencial a partir de ${fmtPercent(limites.prudencial)}.`
              : undefined
          }
          gauge={
            limites && !rgf.dadoAConferir ? (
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
            ) : undefined
          }
          notes={[
            ...(rgf.ocultoPorAnoAnterior ? [TEXTOS_PERIODO_OCULTO.motivo] : []),
            ...(rgf.dadoAConferir && !rgf.ocultoPorAnoAnterior
              ? [TEXTOS_DADO_A_CONFERIR.nota]
              : []),
            `${
              rgf.ocultoPorAnoAnterior
                ? ""
                : `Este é o número oficial do RGF (${periodo}) enviado pela Prefeitura ao Tesouro; não é calculado por nós. `
            }A folha de pagamento por servidor vem do portal da cidade e ainda não está aqui.`,
          ]}
          footer={
            <div className="space-y-4">
              {rgf.ocultoPorAnoAnterior ? null : (
                <div className="border-line space-y-1 border-t pt-4">
                  <h3>Gasto com pessoal em 12 meses</h3>
                  <p className="stat-value text-brand-text">
                    {fmtCompact(rgf.despesaPessoal12Meses)}
                  </p>
                  <p className="caption">
                    Receita-base do limite (receita corrente líquida ajustada):{" "}
                    {fmtCompact(rgf.receitaCorrenteLiquidaAjustada)}.
                  </p>
                </div>
              )}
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
            </div>
          }
        />
      </section>
    </div>
  );
}
