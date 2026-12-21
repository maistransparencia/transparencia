import { describe, expect, it } from "vitest";
import { buildRadarCivicoCards } from "../view-model";
import {
  alertaDoAno,
  contextoDe,
  makeRawRadarData,
} from "./radar-test-fixtures";
import { buildRadarViewModel, buildResumoAnoLabel } from "./view-model";

describe("buildRadarViewModel", () => {
  it("sem provedor municipal: Resposta '—' e nenhum aviso listado", () => {
    const vm = buildRadarViewModel(
      makeRawRadarData({
        semProvedorMunicipal: true,
        alertas: [alertaDoAno(2025, "critico", "a")],
      }),
    );

    expect(vm.semDadosMunicipais).toBe(true);
    expect(vm.resposta.valor).toBe("—");
    expect(vm.cards).toHaveLength(0);
    expect(vm.anosAnteriores).toHaveLength(0);
  });

  it("ano sem aviso: 'Nenhum aviso', sem a palavra conformidade", () => {
    const vm = buildRadarViewModel(
      makeRawRadarData({
        alertas: [alertaDoAno(2024, "moderado", "a")],
        context: contextoDe(2025),
      }),
    );

    expect(vm.resposta.valor).toBe("Nenhum aviso");
    expect(JSON.stringify(vm.resposta).toLowerCase()).not.toContain(
      "conformidade",
    );
  });

  it("conta os avisos só do ano em foco, por gravidade, e põe a régua do ano anterior", () => {
    const vm = buildRadarViewModel(
      makeRawRadarData({
        alertas: [
          alertaDoAno(2025, "critico", "a"),
          alertaDoAno(2025, "alto", "b"),
          alertaDoAno(2025, "moderado", "c"),
          alertaDoAno(2024, "moderado", "d"),
          alertaDoAno(2023, "moderado", "e"),
        ],
        context: contextoDe(2025),
      }),
    );

    expect(vm.resposta.valor).toBe("3 avisos");
    expect(vm.resposta.segmentos.map((s) => s.quantidade)).toEqual([1, 1, 1]);
    expect(vm.resposta.regua).toBe("Em 2024, foi 1 aviso");
    expect(vm.cards).toHaveLength(3);
    expect(vm.anosAnteriores.map((a) => a.ano)).toEqual([2024, 2023]);
  });

  it("primeiro ano da série não tem régua", () => {
    const vm = buildRadarViewModel(
      makeRawRadarData({
        alertas: [alertaDoAno(2023, "moderado", "a")],
        context: contextoDe(2023),
      }),
    );

    expect(vm.resposta.regua).toBeNull();
  });

  it("ano antes do início dos dados da cidade: não analisado, sem avisos e sem régua", () => {
    const vm = buildRadarViewModel(
      makeRawRadarData({
        alertas: [alertaDoAno(2021, "moderado", "a")],
        anoInicial: 2021,
        context: contextoDe(2020),
      }),
    );

    expect(vm.resposta.valor).toBe("—");
    expect(vm.resposta.medida).toContain("não analisou 2020");
    expect(vm.resposta.regua).toBeNull();
  });

  it("com o início dos dados conhecido, o ano anterior ao corrente tem régua mesmo sem avisos nele", () => {
    const vm = buildRadarViewModel(
      makeRawRadarData({
        alertas: [alertaDoAno(2024, "moderado", "a")],
        anoInicial: 2021,
        context: contextoDe(2023),
      }),
    );

    expect(vm.resposta.regua).toBe("Em 2022, não houve aviso");
  });

  it("ano depois do exercício corrente: '—', o Radar ainda não analisou", () => {
    const proximoAno = new Date().getFullYear() + 1;
    const vm = buildRadarViewModel(
      makeRawRadarData({ context: contextoDe(proximoAno) }),
    );

    expect(vm.resposta.valor).toBe("—");
    expect(vm.resposta.medida).toContain("ainda não analisou");
  });
});

describe("paridade com o feed da home", () => {
  it("a contagem da Resposta é a mesma de buildRadarCivicoCards, que alimenta o feed da home", () => {
    const alertas = [
      alertaDoAno(2025, "critico", "a"),
      alertaDoAno(2025, "alto", "b"),
      alertaDoAno(2025, "moderado", "c"),
      alertaDoAno(2024, "critico", "d"),
    ];
    const vm = buildRadarViewModel(
      makeRawRadarData({ alertas, context: contextoDe(2025) }),
    );
    const feedDaHome = buildRadarCivicoCards(
      alertas.filter((alerta) => alerta.ano === 2025),
      "porciuncula",
      { portalName: "Porciúncula", anoContexto: 2025 },
    );

    expect(vm.cards.map((card) => card.anomaliaId)).toEqual(
      feedDaHome.map((card) => card.anomaliaId),
    );
    expect(vm.resposta.valor).toBe(`${feedDaHome.length} avisos`);
  });
});

describe("buildResumoAnoLabel", () => {
  it("singular, plural e atenção especial", () => {
    expect(buildResumoAnoLabel(1, 0)).toBe("1 aviso");
    expect(buildResumoAnoLabel(3, 2)).toBe("3 avisos: 2 de atenção especial");
    expect(buildResumoAnoLabel(2, 2)).toBe(
      "2 avisos, todos de atenção especial",
    );
  });
});
