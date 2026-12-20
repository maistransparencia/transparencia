import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeCompra, makePncp, makeTce } from "./fixtures-tce";

const {
  getTceMock,
  getPncpMock,
  getQuantidadeMock,
  getMaioresMock,
  getPrimeiroAnoMock,
  captureExceptionMock,
} = vi.hoisted(() => ({
  getTceMock: vi.fn(),
  getPncpMock: vi.fn(),
  getQuantidadeMock: vi.fn(),
  getMaioresMock: vi.fn(),
  getPrimeiroAnoMock: vi.fn(),
  captureExceptionMock: vi.fn(),
}));

vi.mock("@transparencia/db", () => ({
  getContratosLicitacoesTce: getTceMock,
  getComprasPncp: getPncpMock,
  getMaioresComprasPncp: getMaioresMock,
  getPrimeiroAnoComprasPncp: getPrimeiroAnoMock,
  getQuantidadeComprasPncp: getQuantidadeMock,
}));
vi.mock("@/posthog-server", () => ({
  getPostHogServer: () => ({ captureException: captureExceptionMock }),
}));
vi.mock("./loader", () => ({
  parseLicitacoesContext: () => ({ selectedYear: 2031, isCurrentYear: false }),
}));

const { loadContratosTceData, LIMITE_COMPRAS_PNCP, LIMITE_LISTA_FONTE } =
  await import("./loader-tce");

describe("loadContratosTceData", () => {
  beforeEach(() => {
    getTceMock.mockReset().mockResolvedValue(makeTce());
    getPncpMock.mockReset().mockResolvedValue(makePncp());
    getQuantidadeMock.mockReset().mockResolvedValue(0);
    getMaioresMock.mockReset().mockResolvedValue([]);
    getPrimeiroAnoMock.mockReset().mockResolvedValue(2024);
    captureExceptionMock.mockClear();
  });

  it("consulta o TCE com o limite e o PNCP com todas as compras do ano", async () => {
    const dados = await loadContratosTceData(" cidade ", {});
    expect(getTceMock).toHaveBeenCalledWith({
      portalSlug: "cidade",
      ano: 2031,
      limit: LIMITE_LISTA_FONTE,
    });
    expect(getPncpMock).toHaveBeenCalledWith(
      expect.objectContaining({
        portalSlug: "cidade",
        ano: 2031,
        limit: LIMITE_COMPRAS_PNCP,
      }),
    );
    expect(dados.tce).not.toBeNull();
    expect(dados.pncp).not.toBeNull();
    expect(dados.primeiroAnoPncp).toBe(2024);
  });

  it("busca a compra do deep link pelo número de controle, sem ano", async () => {
    const compra = makeCompra();
    getPncpMock.mockResolvedValue(makePncp({ compras: [compra] }));
    const dados = await loadContratosTceData("cidade", { compra: " c-9 " });
    expect(getPncpMock).toHaveBeenCalledWith({
      portalSlug: "cidade",
      numeroControlePncp: "c-9",
      limit: 1,
    });
    expect(dados.compraEmDestaque).toEqual(compra);
  });

  it("sem ?compra= não faz a consulta da compra: só o ano e o ano anterior", async () => {
    const dados = await loadContratosTceData("cidade", { ano: "2031" });
    expect(getPncpMock).toHaveBeenCalledTimes(1);
    expect(getQuantidadeMock).toHaveBeenCalledWith({
      portalSlug: "cidade",
      ano: 2030,
    });
    expect(dados.compraEmDestaque).toBeNull();
  });

  it("as maiores compras vêm da consulta própria do ano, e a falha vira nulo", async () => {
    const maior = makeCompra({ numeroControlePncp: "maior" });
    getMaioresMock.mockResolvedValue([maior]);
    const dados = await loadContratosTceData("cidade", { ano: "2031" });
    expect(getMaioresMock).toHaveBeenCalledWith({
      portalSlug: "cidade",
      ano: 2031,
    });
    expect(dados.maioresCompras).toEqual([maior]);
    getMaioresMock.mockRejectedValue(new Error("falhou"));
    expect(
      (await loadContratosTceData("cidade", {})).maioresCompras,
    ).toBeNull();
  });

  it("régua: quantidade do ano anterior; falha da consulta vira nulo", async () => {
    getQuantidadeMock.mockResolvedValue(7);
    expect(
      (await loadContratosTceData("cidade", { ano: "2031" }))
        .comprasAnoAnterior,
    ).toBe(7);
    getQuantidadeMock.mockRejectedValue(new Error("falhou"));
    expect(
      (await loadContratosTceData("cidade", { ano: "2031" }))
        .comprasAnoAnterior,
    ).toBeNull();
  });

  it("?compra= que não existe marca compraNaoEncontrada", async () => {
    getPncpMock.mockResolvedValue(makePncp());
    const dados = await loadContratosTceData("cidade", {
      compra: "inexistente",
    });
    expect(dados.compraNaoEncontrada).toBe(true);
    expect(dados.compraEmDestaque).toBeNull();
  });

  it("?compra= achada ou ausente não marca compraNaoEncontrada", async () => {
    getPncpMock.mockResolvedValue(makePncp({ compras: [makeCompra()] }));
    expect(
      (await loadContratosTceData("cidade", { compra: "c-1" }))
        .compraNaoEncontrada,
    ).toBe(false);
    expect((await loadContratosTceData("cidade", {})).compraNaoEncontrada).toBe(
      false,
    );
  });

  it("falha das consultas auxiliares não derruba a página", async () => {
    getPrimeiroAnoMock.mockRejectedValue(new Error("falha"));
    const dados = await loadContratosTceData("cidade", {});
    expect(dados.primeiroAnoPncp).toBeNull();
    expect(dados.pncp).not.toBeNull();
  });

  it("falha do TCE vira nulo (página neutra) e é registrada; o PNCP segue", async () => {
    const erro = new Error("falha");
    getTceMock.mockRejectedValue(erro);
    const dados = await loadContratosTceData("cidade", {});
    expect(dados.tce).toBeNull();
    expect(dados.pncp).not.toBeNull();
    expect(captureExceptionMock).toHaveBeenCalledWith(erro, {
      properties: { route: "licitacoes:tce" },
    });
  });

  it("falha do PNCP vira nulo e o TCE segue", async () => {
    getPncpMock.mockRejectedValue(new Error("falha"));
    const dados = await loadContratosTceData("cidade", {});
    expect(dados.pncp).toBeNull();
    expect(dados.tce).not.toBeNull();
  });
});
