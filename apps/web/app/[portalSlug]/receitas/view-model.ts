import { getPartialYearPeriod } from "@transparencia/ui";
import { buildSourceSeal } from "@/lib/frescor-fontes";
import { respostaArrecadacao } from "@/lib/situacao-cidade";
import { buildEmendasFederaisViewModel } from "../emendas/view-model";
import { buildRadarCivicoCards } from "../view-model";
import type { loadReceitasData } from "./loader";

/** Fonte de origem dos números de /receitas (conferida pelo lineage do dbt). */
const FONTE_RECEITAS = "portal_municipal";

type ReceitasRawData = Awaited<ReturnType<typeof loadReceitasData>>;

export function buildReceitasViewModel(raw: ReceitasRawData) {
  const rec = raw.fonte || {
    receitaPropria: 0,
    transferenciasUniao: 0,
    transferenciasEstado: 0,
    receitaExtraOrcamentaria: 0,
    total: 0,
    pctPropria: 0,
    pctPropriaPrevisto: 0,
    alertaDependencia: false,
    receitaPropriaPrevisto: 0,
    receitaPropriaArrecadado: 0,
    transferenciasUniaoPrevisto: 0,
    transferenciasUniaoArrecadado: 0,
    transferenciasEstadoPrevisto: 0,
    transferenciasEstadoArrecadado: 0,
    receitaExtraOrcamentariaArrecadado: 0,
    totalPrevisto: 0,
    totalArrecadado: 0,
    totalPctChange: null,
    fpmArrecadado: 0,
    icmsArrecadado: 0,
    issIptuArrecadado: 0,
  };

  const totalArr = rec.totalArrecadado;
  const totalPrev = rec.totalPrevisto;

  const origensData = [
    {
      fonte: "Transferências da União",
      previsto: rec.transferenciasUniaoPrevisto,
      arrecadado: rec.transferenciasUniaoArrecadado,
      pctRealizado:
        rec.transferenciasUniaoPrevisto > 0
          ? (rec.transferenciasUniaoArrecadado /
              rec.transferenciasUniaoPrevisto) *
            100
          : 0,
    },
    {
      fonte: "Transferências do Estado",
      previsto: rec.transferenciasEstadoPrevisto,
      arrecadado: rec.transferenciasEstadoArrecadado,
      pctRealizado:
        rec.transferenciasEstadoPrevisto > 0
          ? (rec.transferenciasEstadoArrecadado /
              rec.transferenciasEstadoPrevisto) *
            100
          : 0,
    },
    {
      fonte: "Receita própria",
      previsto: rec.receitaPropriaPrevisto,
      arrecadado: rec.receitaPropriaArrecadado,
      pctRealizado:
        rec.receitaPropriaPrevisto > 0
          ? (rec.receitaPropriaArrecadado / rec.receitaPropriaPrevisto) * 100
          : 0,
    },
  ];

  // Dinheiro que passa pelo caixa sem ser da Prefeitura: não tem previsão e vai para "Para fiscalizar".
  const entradasForaOrcamento =
    rec.receitaExtraOrcamentariaArrecadado > 0
      ? {
          fonte: "Entradas fora do orçamento",
          semPrevisao: true,
          previsto: rec.receitaExtraOrcamentariaArrecadado,
          arrecadado: rec.receitaExtraOrcamentariaArrecadado,
          pctRealizado: 100,
          origem: raw.origemExtra,
        }
      : null;

  // Ano em andamento acumula só parte dos meses; contra o ano anterior inteiro a variação sairia falsa.
  const comparacaoArrecadacao = ((): {
    direcao: "alta" | "queda" | null;
    texto: string;
  } | null => {
    if (raw.context.isCurrentYear) {
      return {
        direcao: null,
        texto:
          "Ano em andamento: ainda não dá para comparar com o ano anterior inteiro.",
      };
    }
    if (rec.totalPctChange === null) return null;
    const percentual = Math.abs(rec.totalPctChange)
      .toFixed(1)
      .replace(".", ",");
    const anoAnterior = raw.context.selectedYear - 1;
    if (rec.totalPctChange >= 0) {
      return {
        direcao: "alta",
        texto: `A Prefeitura arrecadou ${percentual}% a mais que em ${anoAnterior}, sem descontar a inflação.`,
      };
    }
    return {
      direcao: "queda",
      texto: `A Prefeitura arrecadou ${percentual}% a menos que em ${anoAnterior}, sem descontar a inflação.`,
    };
  })();

  const partialPeriod = getPartialYearPeriod(
    raw.portalConfig?.dataExtracaoDate ?? raw.portalConfig?.dataExtracao,
  );
  const resposta = respostaArrecadacao({
    totalArrecadado: totalArr,
    totalPrevisto: totalPrev,
    isCurrentYear: raw.context.isCurrentYear,
    selectedYear: raw.context.selectedYear,
    partialPeriod,
  });

  const emendasFederaisModelo =
    raw.emendasFederais && raw.emendasFederais.totais.quantidadeEmendas > 0
      ? buildEmendasFederaisViewModel({
          portalSlug: raw.portalSlug,
          selectedYear: raw.context.selectedYear,
          emendas: raw.emendasFederais,
          favorecidos: null,
        })
      : null;

  const radarCards = buildRadarCivicoCards(raw.radarAlertas, raw.portalSlug, {
    portalName: raw.portalConfig?.displayName,
    anoContexto: raw.context.selectedYear,
  });

  const cardDependencia =
    radarCards.find((c) => c.tipoAnomalia === "dependencia_transferencias") ??
    null;

  return {
    selectedYear: raw.context.selectedYear,
    isCurrentYear: raw.context.isCurrentYear,
    partialPeriod,
    resposta,
    emendasFederais: emendasFederaisModelo,
    emendasReceitas: raw.emendasReceitas?.temEmendas
      ? raw.emendasReceitas
      : null,
    emendasCadastro: raw.emendasCadastro,
    emendasEstaduais: raw.emendasEstaduais,
    comparacaoReceitaEstadual: raw.comparacaoReceitaEstadual ?? undefined,
    fontesEmendas: raw.fontesEmendas,
    rec,
    totalArr,
    totalPrev,
    origensData,
    entradasForaOrcamento,
    totalExtraOrcamentario: rec.receitaExtraOrcamentariaArrecadado,
    comparacaoArrecadacao,
    cardDependencia,
    seloFonte: buildSourceSeal(
      raw.frescorFontes,
      FONTE_RECEITAS,
      raw.portalSlug,
    ),
  };
}
