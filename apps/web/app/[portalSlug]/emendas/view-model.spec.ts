import { describe, expect, it } from "vitest";
import { emendaMultipla, makeEmendas, makeFavorecidos } from "./fixtures";
import { buildEmendasFederaisViewModel } from "./view-model";

const base = { portalSlug: "cidade" };

describe("buildEmendasFederaisViewModel", () => {
  it("agrupa os fornecedores por emenda e traduz os códigos em rótulos", () => {
    const viewModel = buildEmendasFederaisViewModel({
      ...base,
      emendas: makeEmendas(),
      favorecidos: makeFavorecidos(),
    });
    const [primeira, segunda] = viewModel.linhas;
    expect(primeira.tipoRotulo).toBe("Individual, repasse direto");
    expect(primeira.fornecedores).toHaveLength(2);
    expect(segunda.fornecedores).toEqual([]);
    expect(viewModel.semRecebido).toBe(false);
  });

  it("empresário individual sem nome vira o rótulo da categoria, nunca vazio", () => {
    const viewModel = buildEmendasFederaisViewModel({
      ...base,
      emendas: makeEmendas(),
      favorecidos: makeFavorecidos(),
    });
    expect(viewModel.linhas[0].fornecedores.map((f) => f.nomeExibicao)).toEqual(
      ["EMPRESA X LTDA", "Empresário individual"],
    );
  });

  it("só emenda de vários municípios: não diz que chegou", () => {
    const viewModel = buildEmendasFederaisViewModel({
      ...base,
      emendas: makeEmendas([emendaMultipla]),
      favorecidos: null,
    });
    expect(viewModel.semRecebido).toBe(true);
    expect(viewModel.entesMunicipais).toEqual([]);
  });

  it("sem emendas", () => {
    const viewModel = buildEmendasFederaisViewModel({
      ...base,
      emendas: makeEmendas([]),
      favorecidos: null,
    });
    expect(viewModel.semEmendas).toBe(true);
  });
});

describe("autor da emenda", () => {
  it("mais de um autor: mostra todos os nomes, cada um em maiúsculas e minúsculas; bancada como vem", () => {
    const emenda = {
      ...emendaMultipla,
      nomeAutorEmenda: "GLAUBER BRAGA; MARCOS SOARES",
    };
    const bancada = {
      ...emendaMultipla,
      codigoEmenda: "203100000009",
      nomeAutorEmenda: "BANCADA DO RJ",
    };
    const vm = buildEmendasFederaisViewModel({
      portalSlug: "cidade",
      emendas: makeEmendas([emenda, bancada]),
      favorecidos: null,
    });
    expect(vm.linhas.map((l) => l.autorExibicao)).toEqual([
      "Glauber Braga; Marcos Soares",
      "BANCADA DO RJ",
    ]);
  });
});

describe("finalidade da emenda", () => {
  it("texto em MAIÚSCULAS vira frase; texto misto fica como está; ausente fica nulo", () => {
    const vm = buildEmendasFederaisViewModel({
      portalSlug: "cidade",
      emendas: makeEmendas([
        {
          ...emendaMultipla,
          nomeAcao: "APOIO A MANUTENCAO DE UNIDADES DE SAUDE",
          nomePrograma: "Programa Misto",
          nomeSubfuncao: null,
        },
        { ...emendaMultipla, codigoEmenda: "203100000008", nomeAcao: null },
      ]),
      favorecidos: null,
    });
    expect(vm.linhas[0].finalidadeExibicao).toBe(
      "Apoio a manutencao de unidades de saude",
    );
    expect(vm.linhas[0].programaExibicao).toBe("Programa Misto");
    expect(vm.linhas[0].subfuncaoExibicao).toBeNull();
    expect(vm.linhas[1].finalidadeExibicao).toBeNull();
  });

  it("mantém em maiúsculas as siglas entre parênteses", () => {
    const vm = buildEmendasFederaisViewModel({
      portalSlug: "cidade",
      emendas: makeEmendas([
        {
          ...emendaMultipla,
          nomeAcao: "ATENCAO BASICA (SUS) E PROTECAO SOCIAL (SUAS)",
        },
      ]),
      favorecidos: null,
    });
    expect(vm.linhas[0].finalidadeExibicao).toBe(
      "Atencao basica (SUS) e protecao social (SUAS)",
    );
  });

  it("as cinco maiores por recebido, sem as que nada receberam", () => {
    const emendas = Array.from({ length: 7 }, (_, indice) => ({
      ...emendaMultipla,
      codigoEmenda: `E${indice}`,
      recebidoFavorecido: indice === 6 ? null : (indice + 1) * 100,
    }));
    const viewModel = buildEmendasFederaisViewModel({
      ...base,
      emendas: makeEmendas(emendas),
      favorecidos: null,
    });
    expect(viewModel.maiores.map((linha) => linha.codigoEmenda)).toEqual([
      "E5",
      "E4",
      "E3",
      "E2",
      "E1",
    ]);
    expect(viewModel.quantidadeEmendasTexto).toBe("7 emendas");
  });

  it("repassa a resposta calculada no servidor; sem ela, nula", () => {
    const viewModel = buildEmendasFederaisViewModel({
      ...base,
      emendas: makeEmendas(),
      favorecidos: null,
    });
    expect(viewModel.resposta).toBeNull();
    expect(viewModel.partialPeriod).toBe("");
  });

  it("diz quantas emendas da lista receberam só quando nem todas receberam", () => {
    const parcial = buildEmendasFederaisViewModel({
      ...base,
      selectedYear: 2031,
      emendas: makeEmendas(),
      favorecidos: null,
    });
    expect(parcial.quantidadeRecebidaTexto).toBe(
      "1 delas com dinheiro recebido em 2031",
    );
    const todas = buildEmendasFederaisViewModel({
      ...base,
      emendas: makeEmendas(
        [emendaMultipla].map((e) => ({ ...e, chegouComBaseNoRecebido: true })),
      ),
      favorecidos: null,
    });
    expect(todas.quantidadeRecebidaTexto).toBeNull();
  });
});
