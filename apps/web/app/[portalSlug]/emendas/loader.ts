import {
  type EmendasFederaisDTO,
  type EmendasFederaisFavorecidosDTO,
  getEmendasFederais,
  getEmendasFederaisFavorecidos,
} from "@transparencia/db";
import { createCachedDataLoader } from "@/lib/cache";
import {
  buildSourceSeal,
  type FonteDaPaginaViewModel,
  loadSourceFreshnessOrEmpty,
} from "@/lib/frescor-fontes";
import { type RespostaEmendas, respostaEmendas } from "@/lib/situacao-cidade";
import { getPostHogServer } from "@/posthog-server";

const FONTE_EMENDAS = "emendas_federais";

export interface RawEmendasFederaisData {
  portalSlug: string;
  /** Ano do pagamento escolhido; sem ele, todos os anos. */
  selectedYear?: number;
  /** Nulo quando a consulta falhou: a página vira a página neutra. */
  emendas: EmendasFederaisDTO | null;
  /** Nulo quando a consulta falhou: a seção segue sem a lista de favorecidos. */
  favorecidos: EmendasFederaisFavorecidosDTO | null;
  /** Ano do seletor é o ano corrente: o recebido ainda é parcial. */
  isCurrentYear: boolean;
  /** Ano anterior para a régua; nulo sem ano escolhido ou quando a consulta falhou. */
  anoAnterior: EmendasFederaisDTO | null;
  /** Calculada no servidor (a mesma função da home); nula sem ano escolhido ou sem a consulta principal. */
  resposta: RespostaEmendas | null;
  seloFonte: FonteDaPaginaViewModel | null;
}

// Cache por consulta: a falha é lançada (não é cacheada) e tratada fora do cache.
const loadEmendasCached = createCachedDataLoader(
  getEmendasFederais,
  "emendas-federais",
);
const loadFavorecidosCached = createCachedDataLoader(
  getEmendasFederaisFavorecidos,
  "emendas-federais-favorecidos",
);

const reportFailure =
  (route: string) =>
  (erro: unknown): null => {
    getPostHogServer()?.captureException(erro as Error, {
      properties: { route },
    });
    return null;
  };

/** Contexto da página `/emendas`; só com ele o loader busca o ano anterior e a frescura da fonte (a home não precisa). */
export interface EmendasPageContext {
  /** Vem de `parseLicitacoesContext`, o mesmo do seletor de ano. */
  isCurrentYear: boolean;
}

/** Sem ano escolhido (só para saber se a cidade tem emendas em algum ano), ou sem o contexto da página, nada além da consulta principal e dos favorecidos é buscado. */
export async function loadEmendasFederaisData(
  portalSlug: string,
  selectedYear?: number,
  pageContext?: EmendasPageContext,
): Promise<RawEmendasFederaisData> {
  const tenantSlug = portalSlug.trim();
  const params = { portalSlug: tenantSlug, ano: selectedYear };
  const [emendas, favorecidos, anoAnterior, frescorFontes] = await Promise.all([
    loadEmendasCached(params).catch(reportFailure("emendas:federais")),
    loadFavorecidosCached(params).catch(reportFailure("emendas:favorecidos")),
    selectedYear === undefined
      ? null
      : loadEmendasCached({
          portalSlug: tenantSlug,
          ano: selectedYear - 1,
        }).catch(reportFailure("emendas:federais-ano-anterior")),
    selectedYear === undefined ? [] : loadSourceFreshnessOrEmpty(tenantSlug),
  ]);
  const isCurrentYear = pageContext?.isCurrentYear ?? false;
  return {
    portalSlug: tenantSlug,
    selectedYear,
    emendas,
    favorecidos,
    isCurrentYear,
    anoAnterior,
    resposta:
      emendas && selectedYear !== undefined && pageContext
        ? respostaEmendas({
            resumo: {
              ano: selectedYear,
              recebidoFavorecido: emendas.totais.recebidoFavorecido,
              pagoEmenda: emendas.totais.pagoEmenda,
              quantidadeEmendas: emendas.totais.quantidadeEmendas,
              quantidadeChegou: emendas.totais.quantidadeChegou,
              dataArquivo: emendas.dataArquivo,
            },
            anoAnterior: anoAnterior
              ? {
                  ano: selectedYear - 1,
                  recebidoFavorecido: anoAnterior.totais.recebidoFavorecido,
                  quantidadeChegou: anoAnterior.totais.quantidadeChegou,
                }
              : null,
            isCurrentYear,
          })
        : null,
    seloFonte: buildSourceSeal(frescorFontes, FONTE_EMENDAS, tenantSlug),
  };
}
