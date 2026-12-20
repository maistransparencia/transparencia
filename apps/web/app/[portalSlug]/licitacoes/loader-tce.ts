import {
  type CompraPncpDTO,
  type ComprasPncpDTO,
  type ContratosLicitacoesTceDTO,
  getComprasPncp,
  getContratosLicitacoesTce,
  getMaioresComprasPncp,
  getPrimeiroAnoComprasPncp,
  getQuantidadeComprasPncp,
} from "@transparencia/db";
import { createCachedDataLoader } from "@/lib/cache";
import { getPostHogServer } from "@/posthog-server";
import { type LicitacoesSearchParams, parseLicitacoesContext } from "./loader";

/** Compras do PNCP carregadas de uma vez; busca, ordem e páginas são da tabela no navegador. */
export const LIMITE_COMPRAS_PNCP = 500;

/** Os contratos do Tribunal de Contas mostram até este número de linhas; os totais cobrem todos. */
export const LIMITE_LISTA_FONTE = 100;

export interface RawContratosTceData {
  portalSlug: string;
  selectedYear: number;
  /** Nulo quando a consulta falhou: a página vira a página neutra. */
  tce: ContratosLicitacoesTceDTO | null;
  /** Nulo quando a consulta falhou: a lista do PNCP mostra a causa e o TCE segue. */
  pncp: ComprasPncpDTO | null;
  /** Primeiro ano com compras no PNCP, para o aviso de cobertura; nulo se a consulta falhou ou não há compras. */
  primeiroAnoPncp: number | null;
  /** Compra pedida por `?compra=` (deep link do Radar), mesmo fora da página atual; nula sem o parâmetro ou se não existe. */
  compraEmDestaque: CompraPncpDTO | null;
  /** As maiores compras do ano (todas as do ano, não só as 500 da lista); nulo se a consulta falhou. */
  maioresCompras: CompraPncpDTO[] | null;
  /** O ano pedido é o ano corrente: a Resposta avisa que o ano anterior é inteiro. */
  isCurrentYear: boolean;
  /** Quantidade de compras do ano anterior, régua da Resposta; nulo se a consulta falhou. */
  comprasAnoAnterior: number | null;
  /** `?compra=` veio na URL e a consulta não achou a compra; a tela avisa e limpa o parâmetro. */
  compraNaoEncontrada: boolean;
}

// Cache por consulta: a falha é lançada (não é cacheada) e tratada fora do cache.
const loadTceCached = createCachedDataLoader(
  getContratosLicitacoesTce,
  "licitacoes-tce",
);
const loadPncpCached = createCachedDataLoader(
  getComprasPncp,
  "licitacoes-pncp",
);

const loadMaioresCached = createCachedDataLoader(
  getMaioresComprasPncp,
  "licitacoes-pncp-maiores",
);

const loadQuantidadeCached = createCachedDataLoader(
  getQuantidadeComprasPncp,
  "licitacoes-pncp-quantidade",
);

const loadPrimeiroAnoCached = createCachedDataLoader(
  getPrimeiroAnoComprasPncp,
  "licitacoes-pncp-primeiro-ano",
);
const reportFailure =
  (route: string) =>
  (erro: unknown): null => {
    getPostHogServer()?.captureException(erro as Error, {
      properties: { route },
    });
    return null;
  };

export async function loadContratosTceData(
  portalSlug: string,
  searchParams: LicitacoesSearchParams & { compra?: string | string[] },
): Promise<RawContratosTceData> {
  const tenantSlug = portalSlug.trim();
  const { selectedYear, isCurrentYear } = parseLicitacoesContext(searchParams);
  const purchaseFromUrl = Array.isArray(searchParams.compra)
    ? searchParams.compra[0]
    : searchParams.compra;
  const highlightedControlNumber = purchaseFromUrl?.trim() || undefined;
  const [tce, pncp, primeiroAnoPncp, destaque, anoAnterior, maiores] =
    await Promise.all([
      loadTceCached({
        portalSlug: tenantSlug,
        ano: selectedYear,
        limit: LIMITE_LISTA_FONTE,
      }).catch(reportFailure("licitacoes:tce")),
      loadPncpCached({
        portalSlug: tenantSlug,
        ano: selectedYear,
        limit: LIMITE_COMPRAS_PNCP,
      }).catch(reportFailure("licitacoes:pncp")),
      loadPrimeiroAnoCached(tenantSlug).catch(
        reportFailure("licitacoes:pncp-primeiro-ano"),
      ),
      highlightedControlNumber
        ? loadPncpCached({
            portalSlug: tenantSlug,
            numeroControlePncp: highlightedControlNumber,
            limit: 1,
          }).catch(reportFailure("licitacoes:pncp-compra"))
        : Promise.resolve(null),
      loadQuantidadeCached({
        portalSlug: tenantSlug,
        ano: selectedYear - 1,
      }).catch(reportFailure("licitacoes:pncp-ano-anterior")),
      loadMaioresCached({ portalSlug: tenantSlug, ano: selectedYear }).catch(
        reportFailure("licitacoes:pncp-maiores"),
      ),
    ]);
  return {
    portalSlug: tenantSlug,
    selectedYear,
    isCurrentYear,
    comprasAnoAnterior: anoAnterior,
    maioresCompras: maiores,
    tce,
    pncp,
    primeiroAnoPncp,
    compraEmDestaque: destaque?.compras[0] ?? null,
    compraNaoEncontrada:
      highlightedControlNumber !== undefined &&
      destaque !== null &&
      destaque.compras.length === 0,
  };
}
