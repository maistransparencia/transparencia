import { describe, expect, it } from "vitest";
import {
  contratoPessoaFisicaEmConferencia,
  makeCompra,
  makePncp,
  makeTce,
} from "./fixtures-tce";
import { buildContratosTceViewModel } from "./view-model-tce";

const base = { portalSlug: "cidade", selectedYear: 2031 };

describe("buildContratosTceViewModel", () => {
  it("sem contratos marcados: um só total", () => {
    const viewModel = buildContratosTceViewModel({
      ...base,
      tce: makeTce(),
      pncp: makePncp(),
    });
    expect(viewModel.doisTotais).toBe(false);
    expect(viewModel.semContratos).toBe(false);
  });

  it("com contrato marcado: dois totais lado a lado", () => {
    const tce = makeTce({
      contratos: [contratoPessoaFisicaEmConferencia],
      totais: {
        ...makeTce().totais,
        quantidadeValorAConferir: 1,
        pagoContrato: 5500,
        pagoContratoSemConferir: 500,
      },
    });
    const viewModel = buildContratosTceViewModel({
      ...base,
      tce,
      pncp: makePncp(),
    });
    expect(viewModel.doisTotais).toBe(true);
  });

  it("sem contrato no ano", () => {
    const tce = makeTce({
      contratos: [],
      totais: { ...makeTce().totais, quantidadeContratos: 0 },
    });
    const viewModel = buildContratosTceViewModel({
      ...base,
      tce,
      pncp: makePncp(),
    });
    expect(viewModel.semContratos).toBe(true);
  });

  it("PNCP: vazio sinaliza sem compras; falha (nulo) não sinaliza vazio", () => {
    expect(
      buildContratosTceViewModel({ ...base, tce: makeTce(), pncp: makePncp() })
        .semComprasPncp,
    ).toBe(true);
    const falhou = buildContratosTceViewModel({
      ...base,
      tce: makeTce(),
      pncp: null,
    });
    expect(falhou.pncp).toBeNull();
    expect(falhou.semComprasPncp).toBe(false);
  });

  it("compra do PNCP: processo antes do número da compra e rótulo da data pelo código", () => {
    const pncp = makePncp({
      compras: [
        makeCompra({ processo: "55/2031" }),
        makeCompra({
          numeroControlePncp: "p2",
          dataPrincipal: { tipo: "publicacao", data: "2031-03-01" },
        }),
        makeCompra({ numeroControlePncp: "p3", dataPrincipal: null }),
      ],
      totais: { quantidadeCompras: 3, valorEstimado: 300, valorHomologado: 0 },
      ultimoAnoComCompras: 2030,
    });
    const viewModel = buildContratosTceViewModel({
      ...base,
      tce: makeTce(),
      pncp,
    });
    const [comProcesso, publicada, semData] = viewModel.comprasPncp;
    expect(comProcesso?.numeroExibicao).toBe("55/2031");
    expect(comProcesso?.dataRotulo).toBe("Abertura das propostas");
    expect(publicada?.numeroExibicao).toBe("10/2031");
    expect(publicada?.dataRotulo).toBe("Publicado em");
    expect(semData?.dataExibicao).toBe("");
    expect(viewModel.ultimoAnoComComprasPncp).toBe(2030);
  });
});

describe("resposta e maiores compras", () => {
  const compraComValor = (id: string, valorEstimado: number | null) =>
    makeCompra({ numeroControlePncp: id, valorEstimado });
  const montar = (
    compras: ReturnType<typeof makeCompra>[],
    extra: Partial<Parameters<typeof buildContratosTceViewModel>[0]> = {},
  ) =>
    buildContratosTceViewModel({
      portalSlug: "outra-cidade",
      selectedYear: 2027,
      tce: makeTce(),
      pncp: makePncp({
        compras,
        totais: {
          quantidadeCompras: compras.length,
          valorEstimado: 0,
          valorHomologado: 0,
        },
      }),
      ...extra,
    });

  it("as 5 maiores por valor estimado; sem valor fica fora", () => {
    const vm = montar([
      compraComValor("a", 10),
      compraComValor("sem", null),
      compraComValor("zero", 0),
      ...[50, 40, 30, 20, 60].map((v) => compraComValor(`v${v}`, v)),
    ]);
    expect(vm.maiores.map((c) => c.numeroControlePncp)).toEqual([
      "v60",
      "v50",
      "v40",
      "v30",
      "v20",
    ]);
    expect(vm.maioresSemValor).toBe(false);
  });

  it("com a consulta do ano, as maiores são as dela, mesmo fora da lista carregada", () => {
    const vm = montar([compraComValor("recente", 10)], {
      maioresCompras: [compraComValor("antiga-maior", 900000)],
    });
    expect(vm.maiores.map((c) => c.numeroControlePncp)).toEqual([
      "antiga-maior",
    ]);
    expect(vm.maioresSemValor).toBe(false);
  });

  it("consulta do ano vazia com compras sem valor: as mais recentes, com sinal", () => {
    const vm = montar([compraComValor("a", null)], { maioresCompras: [] });
    expect(vm.maiores.map((c) => c.numeroControlePncp)).toEqual(["a"]);
    expect(vm.maioresSemValor).toBe(true);
  });

  it("menos de 5 compras: mostra todas com valor", () => {
    expect(
      montar([compraComValor("a", 1), compraComValor("b", 2)]).maiores,
    ).toHaveLength(2);
  });

  it("todas sem valor: as mais recentes na ordem da query, com sinal", () => {
    const vm = montar(
      ["a", "b", "c", "d", "e", "f"].map((id) => compraComValor(id, null)),
    );
    expect(vm.maiores.map((c) => c.numeroControlePncp)).toEqual([
      "a",
      "b",
      "c",
      "d",
      "e",
    ]);
    expect(vm.maioresSemValor).toBe(true);
  });

  it("resposta usa o total do ano, não o tamanho da lista cortada", () => {
    const vm = buildContratosTceViewModel({
      portalSlug: "x",
      selectedYear: 2017,
      tce: makeTce(),
      pncp: makePncp({
        compras: [compraComValor("a", 1)],
        comprasTruncadas: true,
        totais: {
          quantidadeCompras: 730,
          valorEstimado: 0,
          valorHomologado: 0,
        },
      }),
      comprasAnoAnterior: 650,
      isCurrentYear: true,
    });
    expect(vm.resposta).toEqual({
      quantidadeCompras: 730,
      isCurrentYear: true,
      anoAnterior: { ano: 2016, quantidadeCompras: 650 },
    });
  });

  it("ano anterior ausente ou sem compras: só o número", () => {
    expect(montar([compraComValor("a", 1)]).resposta?.anoAnterior).toBeNull();
    expect(
      montar([compraComValor("a", 1)], { comprasAnoAnterior: 0 }).resposta
        ?.anoAnterior,
    ).toBeNull();
  });

  it("consulta falha: sem resposta", () => {
    expect(montar([], { pncp: null }).resposta).toBeNull();
  });
});
