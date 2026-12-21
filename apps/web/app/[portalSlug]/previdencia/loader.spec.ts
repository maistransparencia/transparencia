import { describe, expect, it } from "vitest";
import { contribuintesDoInstituto } from "./loader";

const metricas = (total: number, mes: number | null) => ({
  servidoresContribuintesInstituto: total,
  mesReferenciaFolha: mes,
});

describe("contribuintesDoInstituto", () => {
  it("traz o número, o mês e a folha do ano anterior", () => {
    expect(
      contribuintesDoInstituto(2026, metricas(523, 10), metricas(530, 12)),
    ).toEqual({
      ano: 2026,
      total: 523,
      mesReferencia: 10,
      anoAnterior: { ano: 2025, total: 530, mesReferencia: 12 },
    });
  });

  it("sem folha do ano anterior devolve só o número", () => {
    expect(
      contribuintesDoInstituto(2026, metricas(523, 10), null)?.anoAnterior,
    ).toBeNull();
    expect(
      contribuintesDoInstituto(2026, metricas(523, 10), metricas(0, 12))
        ?.anoAnterior,
    ).toBeNull();
  });

  it("sem RPPS na folha ou sem mês de referência, o bloco não existe", () => {
    expect(contribuintesDoInstituto(2026, metricas(0, 10), null)).toBeNull();
    expect(contribuintesDoInstituto(2026, metricas(5, null), null)).toBeNull();
    expect(contribuintesDoInstituto(2026, null, null)).toBeNull();
  });
});
