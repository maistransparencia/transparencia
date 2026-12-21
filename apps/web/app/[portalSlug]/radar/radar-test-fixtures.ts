import type { RadarCivicoAlertaDTO } from "@transparencia/db";
import type { loadRadarData } from "./loader";

type RawData = Awaited<ReturnType<typeof loadRadarData>>;

export const alertaDoAno = (
  ano: number,
  grauSeveridade: RadarCivicoAlertaDTO["grauSeveridade"],
  id: string,
): RadarCivicoAlertaDTO => ({
  anomaliaId: id,
  portalSlug: "cidade-teste",
  ano,
  tipoAnomalia: "concentracao_dispensa",
  dimensaoReferencia: "dispensas",
  grauSeveridade,
  desvioPercentual: 20,
  valorObservado: 50,
  valorEsperado: 30,
  mesInicial: 1,
  mesFinal: 12,
  licitacaoNumero: null,
  numeroControlePncp: null,
  metodoDeteccao: "iqr_processos",
});

export function makeRawRadarData(overrides: Partial<RawData> = {}): RawData {
  const currentYear = new Date().getFullYear();
  return {
    portalSlug: "cidade-teste",
    portalConfig: {
      displayName: "Cidade Teste",
      uf: "UF",
    } as unknown as RawData["portalConfig"],
    entidades: [],
    alertas: [],
    frescorFontes: [],
    anoInicial: null,
    semProvedorMunicipal: false,
    context: { selectedYear: currentYear, currentYear, isCurrentYear: true },
    entidade: undefined,
    ...overrides,
  };
}

export const contextoDe = (selectedYear: number): RawData["context"] => {
  const currentYear = new Date().getFullYear();
  return {
    selectedYear,
    currentYear,
    isCurrentYear: selectedYear === currentYear,
  };
};
