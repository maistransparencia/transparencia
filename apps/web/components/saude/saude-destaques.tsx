import type {
  FontesReceitaSaudeDTO,
  SaudeFarmaciaResumoDTO,
  SaudeRedeAnoDTO,
  SaudeRedePorMilMoradoresDTO,
} from "@transparencia/db";
import {
  CardRodape,
  cn,
  fmtCompact,
  fmtDate,
  fmtNumber,
  Indicator,
  IndicatorPanel,
  SectionHeader,
  ThresholdMeter,
} from "@transparencia/ui";
import Link from "next/link";
import type { ReactNode } from "react";
import { LeiLink } from "@/components/lei-e-fonte";
import { SaudeRedeDetalhes } from "./saude-rede-sus";

/**
 * Anatomia comum dos blocos do hero: cabeçalho, medida, régua/notas e rodapé em
 * quatro faixas. No desktop a grade da página alinha as faixas por subgrid; sem
 * suporte, o bloco empilha na ordem do DOM.
 */
export const BLOCO_EM_QUATRO_FAIXAS =
  "space-y-4 md:row-span-4 md:grid md:grid-rows-subgrid md:space-y-0 md:[&>:last-child]:row-start-4";

const formatCompetencia = (competencia: number): string =>
  `${String(competencia % 100).padStart(2, "0")}/${Math.floor(competencia / 100)}`;

const numeroOuTraco = (valor: number | null): string =>
  valor === null ? "—" : fmtNumber(valor);

type MetricaRede = "totalLeitosSus" | "totalProfissionaisSus";

/** Régua é o ano anterior: sem meta fixa, só "Em AAAA eram X". */
const referenciaRede = (
  serie: SaudeRedeAnoDTO[],
  metrica: MetricaRede,
  cadastro: (ano: SaudeRedeAnoDTO) => string,
) => {
  const comDado = serie.filter((ano) => ano[metrica] !== null);
  const atual = comDado.at(-1);
  const anterior = comDado.at(-2);
  if (!atual) return { atual, nota: "sem dado da fonte" };
  const base = cadastro(atual);
  return {
    atual,
    nota: anterior
      ? `${base}. Em ${anterior.ano} eram ${numeroOuTraco(anterior[metrica])}`
      : base,
  };
};

/** "De onde vem o dinheiro da saúde?": a fatia do Governo Federal e o total que entrou no Fundo. */
export function SaudeDestaqueOrigem({
  fontes,
  ano,
  isCurrentYear = true,
  eyebrow,
  portalUrl = null,
  dataColeta = null,
  className,
}: {
  fontes: FontesReceitaSaudeDTO;
  ano: number;
  isCurrentYear?: boolean;
  /** Exercício do dado; só aparece no desktop, onde repete o da Resposta ao lado. */
  eyebrow?: ReactNode;
  portalUrl?: string | null;
  /** Data (AAAA-MM-DD) da coleta no portal da Prefeitura. */
  dataColeta?: string | null;
  className?: string;
}) {
  const temDados = fontes.totalEntrada > 0;
  return (
    <section
      aria-label="De onde vem o dinheiro da saúde"
      className={cn(BLOCO_EM_QUATRO_FAIXAS, className)}
      data-testid="saude-destaque-origem"
    >
      <div>
        <SectionHeader
          eyebrow={eyebrow}
          title={`De onde ${isCurrentYear ? "vem" : "veio"} o dinheiro da saúde em ${ano}?`}
          className="pb-3 max-md:[&>.eyebrow]:hidden"
        />
        {temDados && (
          <p className="flex flex-wrap items-baseline gap-x-3">
            <span className="stat-value text-ink">
              R$ {fontes.percentualUniaoSus}
            </span>
            <span className="text-sm font-semibold">
              de cada R$ 100 vêm do Governo Federal
            </span>
          </p>
        )}
      </div>
      {temDados ? (
        <>
          <div className="space-y-2">
            <p className="flex flex-wrap items-baseline justify-between gap-x-4 text-sm font-semibold tabular-nums">
              <span>Governo Federal: {fontes.percentualUniaoSus}%</span>
              <span>Outras fontes: {100 - fontes.percentualUniaoSus}%</span>
            </p>
            <ThresholdMeter
              value={fontes.percentualUniaoSus}
              label="Parte que vem do Governo Federal"
              valueText={`${fontes.percentualUniaoSus}% do que entrou no Fundo vem do Governo Federal`}
            />
          </div>
          <p className="caption">
            Entraram {fmtCompact(fontes.totalEntrada)} no Fundo Municipal de
            Saúde em {ano}.
          </p>
          <CardRodape
            stackOnMobile
            narrow
            source={
              portalUrl ? (
                <LeiLink
                  label="Portal da Transparência da Prefeitura"
                  url={portalUrl}
                />
              ) : (
                "Portal da Transparência da Prefeitura"
              )
            }
            verifiedOn={dataColeta ? fmtDate(dataColeta) : null}
            href="#o-que-entrou"
            actionLabel="Ver de onde veio cada parte"
          />
        </>
      ) : (
        <p className="caption">
          O portal não tem entradas do Fundo Municipal de Saúde registradas em{" "}
          {ano}.
        </p>
      )}
    </section>
  );
}

/** "Quantos leitos e profissionais o SUS tem?": números absolutos do cadastro mais recente do CNES. */
export function SaudeDestaqueRede({
  rede,
  className,
  standalone = false,
  eyebrow,
  source,
}: {
  rede: SaudeRedePorMilMoradoresDTO | null;
  className?: string;
  /** Ao lado da Resposta, sem dividir as 4 faixas dela: o rodapé desce até o fim do bloco. */
  standalone?: boolean;
  eyebrow?: ReactNode;
  /** Fonte do rodapé (o cadastro do Ministério da Saúde) quando não há linha de Fonte da faixa "hoje". */
  source?: ReactNode;
}) {
  const titulo = "Quantos leitos e profissionais o SUS tem hoje?";
  const classeDoBloco = cn(
    standalone
      ? "space-y-4 md:row-span-4 md:flex md:flex-col md:gap-4 md:space-y-0 md:[&>:last-child]:mt-auto"
      : BLOCO_EM_QUATRO_FAIXAS,
    className,
  );
  if (!rede) {
    return (
      <section
        aria-label={titulo}
        className={classeDoBloco}
        data-testid="saude-destaque-rede"
      >
        <SectionHeader eyebrow={eyebrow} title={titulo} className="pb-3" />
        <p className="caption">O portal ainda não tem esse dado.</p>
      </section>
    );
  }
  const competencia = (valor: number | null) =>
    valor ? ` em ${formatCompetencia(valor)}` : "";
  const leitos = referenciaRede(
    rede.serie,
    "totalLeitosSus",
    (ano) =>
      `${numeroOuTraco(ano.totalLeitosSus)} dos ${numeroOuTraco(ano.totalLeitosExistentes)} leitos da cidade. Cadastro do CNES${competencia(ano.competenciaLeitos)}`,
  );
  const profissionais = referenciaRede(
    rede.serie,
    "totalProfissionaisSus",
    (ano) =>
      `${numeroOuTraco(ano.totalProfissionaisSus)} dos ${numeroOuTraco(ano.totalProfissionais)} profissionais da cidade. Cadastro do CNES${competencia(ano.competenciaProfissionais)}`,
  );
  return (
    <section
      aria-label={titulo}
      className={classeDoBloco}
      data-testid="saude-destaque-rede"
    >
      <SectionHeader eyebrow={eyebrow} title={titulo} className="pb-3" />
      <IndicatorPanel columns={2}>
        <Indicator
          label="Leitos do SUS"
          value={numeroOuTraco(leitos.atual?.totalLeitosSus ?? null)}
          note={leitos.nota}
        />
        <Indicator
          label="Profissionais do SUS"
          value={numeroOuTraco(
            profissionais.atual?.totalProfissionaisSus ?? null,
          )}
          note={profissionais.nota}
        />
      </IndicatorPanel>
      <p className="caption">
        Cadastro do Ministério da Saúde (CNES). Não mostra se os leitos estão
        ocupados.
      </p>
      <CardRodape
        stackOnMobile
        narrow
        source={source}
        action={<SaudeRedeDetalhes rede={rede} />}
      />
    </section>
  );
}

/** Âncora da Farmácia SUS. Fora do estado "conforme" mostra só o texto e o botão, sem afirmar que há remédio. */
export function SaudeDestaqueFarmacia({
  farmacia,
  portalSlug,
  className,
}: {
  farmacia: SaudeFarmaciaResumoDTO;
  portalSlug: string;
  className?: string;
}) {
  const titulo = "Tem o meu remédio na Farmácia SUS hoje?";
  const data = farmacia.dataPosicaoMaisRecente
    ? ` (lista de ${fmtDate(farmacia.dataPosicaoMaisRecente)})`
    : "";
  return (
    <section
      aria-label={titulo}
      className={cn(BLOCO_EM_QUATRO_FAIXAS, className)}
      data-testid="saude-destaque-farmacia"
    >
      <SectionHeader title={titulo} className="pb-3" />
      <div>
        {farmacia.totalUnidadesAtivas !== null && (
          <IndicatorPanel columns={2}>
            <Indicator
              label="Unidades de saúde"
              value={fmtNumber(farmacia.totalUnidadesAtivas)}
              note={`informaram estoque${data}`}
            />
            {farmacia.essenciaisNoEstoque !== null &&
              farmacia.totalEssenciais !== null && (
                <Indicator
                  label="Remédios essenciais"
                  value={`${fmtNumber(farmacia.essenciaisNoEstoque)} de ${fmtNumber(farmacia.totalEssenciais)}`}
                  note="aparecem na lista de estoque"
                />
              )}
          </IndicatorPanel>
        )}
      </div>
      <div className="space-y-1">
        {farmacia.status === "apagao" && (
          <p className="caption">
            A lista de estoque está desatualizada
            {farmacia.dataPosicaoMaisRecente
              ? ` (última de ${fmtDate(farmacia.dataPosicaoMaisRecente)})`
              : ""}
            ; por isso o portal não mostra os números de estoque.
          </p>
        )}
        <p className="caption">
          A lista mostra o que cada unidade informou. Antes de ir, confirme com
          a unidade.
        </p>
      </div>
      <CardRodape
        stackOnMobile
        narrow
        href={`/${portalSlug}/farmacia`}
        actionLabel="Buscar remédio na Farmácia SUS"
        linkComponent={Link}
      />
    </section>
  );
}
