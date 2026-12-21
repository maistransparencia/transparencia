import { getPartialYearPeriod } from "@transparencia/ui";
import { buildSourceSeal } from "@/lib/frescor-fontes";
import { TIPOS_ANOMALIA_MONITORADOS } from "@/lib/radar-url";
import {
  type RespostaRadar,
  respostaRadar,
  resumoRadar,
} from "@/lib/situacao-cidade";
import { buildRadarCivicoCards, type RadarCivicoCardItem } from "../view-model";
import type { loadRadarData } from "./loader";

type RadarRawData = Awaited<ReturnType<typeof loadRadarData>>;

/** O Radar lê a coleta do portal da Prefeitura: é o frescor que o selo da página mostra. */
export const FONTE_RADAR = "portal_municipal";

export interface RadarAnoAnterior {
  ano: number;
  total: number;
  atencaoEspecial: number;
  /** "3 avisos: 1 de atenção especial". */
  resumo: string;
  cards: RadarCivicoCardItem[];
}

export interface RadarViewModel {
  portalSlug: string;
  portalName: string;
  selectedYear: number;
  isCurrentYear: boolean;
  /** "jan–nov" quando o exercício está em andamento. */
  partialPeriod: string | null;
  seloFonte: ReturnType<typeof buildSourceSeal>;
  /** Calculada aqui, no servidor: os componentes de cliente só recebem o resultado. */
  resposta: RespostaRadar;
  /** Avisos do ano em foco, na ordem do mart (maior desvio primeiro). */
  cards: RadarCivicoCardItem[];
  /** Anos com aviso, do mais recente ao mais antigo, sem o ano em foco. */
  anosAnteriores: RadarAnoAnterior[];
  semDadosMunicipais: boolean;
  totalTemasMonitorados: number;
}

export function buildResumoAnoLabel(
  total: number,
  atencaoEspecial: number,
): string {
  const avisos = `${total} ${total === 1 ? "aviso" : "avisos"}`;
  if (atencaoEspecial === 0) return avisos;
  if (atencaoEspecial === total) return `${avisos}, todos de atenção especial`;
  return `${avisos}: ${atencaoEspecial} de atenção especial`;
}

export function buildRadarViewModel(raw: RadarRawData): RadarViewModel {
  const { portalSlug, portalConfig, context } = raw;
  const portalName = portalConfig?.displayName || portalSlug;
  const alertas = raw.alertas ?? [];
  const { selectedYear, currentYear, isCurrentYear } = context;

  const cardsDoAno = (ano: number) =>
    buildRadarCivicoCards(
      alertas.filter((alerta) => alerta.ano === ano),
      portalSlug,
      { portalName, anoContexto: ano, entidade: raw.entidade },
    );
  const resumoDoAno = (ano: number) => {
    const cards = cardsDoAno(ano);
    return {
      cards,
      resumo: resumoRadar(
        cards.map((card) => ({
          ano,
          grauSeveridade: card.grauSeveridade,
        })),
        ano,
      ),
    };
  };

  const anosComAviso = Array.from(
    new Set(
      alertas.map((alerta) => alerta.ano).filter((ano): ano is number => !!ano),
    ),
  ).sort((a, b) => b - a);
  // Sem dado do ano anterior o Radar não analisou aquele ano: não há régua.
  const primeiroAnoDaSerie =
    raw.anoInicial ??
    (anosComAviso.length > 0 ? Math.min(...anosComAviso) : null);
  const temAnoAnterior =
    primeiroAnoDaSerie !== null && selectedYear - 1 >= primeiroAnoDaSerie;

  const emFoco = resumoDoAno(selectedYear);
  const anterior = temAnoAnterior ? resumoDoAno(selectedYear - 1) : null;

  const anosAnteriores = anosComAviso
    .filter((ano) => ano !== selectedYear)
    .map((ano): RadarAnoAnterior => {
      const { cards, resumo } = resumoDoAno(ano);
      return {
        ano,
        total: resumo.total,
        atencaoEspecial: resumo.atencaoEspecial,
        resumo: buildResumoAnoLabel(resumo.total, resumo.atencaoEspecial),
        cards,
      };
    });

  const semDadosMunicipais = raw.semProvedorMunicipal;
  const totalTemasMonitorados = TIPOS_ANOMALIA_MONITORADOS.length;

  return {
    portalSlug,
    portalName,
    selectedYear,
    isCurrentYear,
    partialPeriod: isCurrentYear
      ? getPartialYearPeriod(
          portalConfig?.dataExtracaoDate ?? portalConfig?.dataExtracao,
        )
      : null,
    seloFonte: semDadosMunicipais
      ? null
      : buildSourceSeal(raw.frescorFontes, FONTE_RADAR, portalSlug),
    resposta: respostaRadar({
      ano: selectedYear,
      anoCorrente: currentYear,
      semProvedorMunicipal: semDadosMunicipais,
      resumo: emFoco.resumo,
      resumoAnoAnterior: anterior?.resumo ?? null,
      totalTemasMonitorados,
      anoInicial: raw.anoInicial,
    }),
    cards: semDadosMunicipais ? [] : emFoco.cards,
    anosAnteriores: semDadosMunicipais ? [] : anosAnteriores,
    semDadosMunicipais,
    totalTemasMonitorados,
  };
}
