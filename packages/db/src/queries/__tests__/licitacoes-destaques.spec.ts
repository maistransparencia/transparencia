import { describe, expect, it } from "vitest";
import { somarEmpenhadoContratosVigentes } from "../contratos-servicos-vigentes";
import {
  calcularTaxaContratacaoDireta,
  ehLicitacaoAtiva,
  maioresLicitacoesPorValor,
  origemTaxaContratacaoDireta,
  temBaseTaxaContratacaoDireta,
} from "../licitacoes-destaques";
import { contarLicitacoesAtivas } from "../licitacoes-metrics";

describe("contarLicitacoesAtivas", () => {
  it("conta em andamento e abertas, ignorando as demais", () => {
    expect(
      contarLicitacoesAtivas([
        { situacao: "Em andamento", situacaoCodigo: "em_andamento" },
        { situacao: "Aberta", situacaoCodigo: "nao_informada" },
        { situacao: "Em aberto", situacaoCodigo: "classificada" },
        { situacao: "Homologada", situacaoCodigo: "homologada" },
      ]),
    ).toBe(3);
  });

  it("devolve zero para lista vazia", () => {
    expect(contarLicitacoesAtivas([])).toBe(0);
  });
});

describe("somarEmpenhadoContratosVigentes", () => {
  it("soma o empenhado dos contratos", () => {
    expect(
      somarEmpenhadoContratosVigentes([
        { totalEmpenhado: 100.5 },
        { totalEmpenhado: 50 },
      ]),
    ).toBe(150.5);
  });

  it("devolve zero sem contratos", () => {
    expect(somarEmpenhadoContratosVigentes([])).toBe(0);
  });
});

describe("calcularTaxaContratacaoDireta", () => {
  it("divide o valor sem licitação própria pelo total das modalidades", () => {
    expect(
      calcularTaxaContratacaoDireta(
        [
          { modalidade: "pregao_eletronico", valorTotal: 75 },
          { modalidade: "dispensa", valorTotal: 15 },
          { modalidade: "adesao_ata_externa", valorTotal: 10 },
        ],
        null,
      ),
    ).toBe(25);
  });

  it("cai no valor observado do alerta quando não há modalidades", () => {
    expect(calcularTaxaContratacaoDireta([], { valorObservado: 62.5 })).toBe(
      62.5,
    );
  });

  it("devolve zero sem modalidades e sem alerta", () => {
    expect(calcularTaxaContratacaoDireta([], null)).toBe(0);
  });
});

describe("temBaseTaxaContratacaoDireta", () => {
  it("há base com valor nas modalidades ou com o valor observado do alerta", () => {
    expect(temBaseTaxaContratacaoDireta([{ valorTotal: 10 }], null)).toBe(true);
    expect(temBaseTaxaContratacaoDireta([], { valorObservado: 0 })).toBe(true);
  });

  it("não há base sem valor nas modalidades e sem alerta", () => {
    expect(temBaseTaxaContratacaoDireta([{ valorTotal: 0 }], null)).toBe(false);
    expect(
      temBaseTaxaContratacaoDireta([], { valorObservado: Number.NaN }),
    ).toBe(false);
  });
});

describe("maioresLicitacoesPorValor", () => {
  const base = { valor: null, dataAbertura: null };
  it("ordena por valor estimado, depois valor, e corta no limite", () => {
    const lista = [
      { id: "a", ...base, valorEstimado: 10 },
      { id: "b", ...base, valorEstimado: null, valor: 50 },
      { id: "c", ...base, valorEstimado: 30 },
      { id: "d", ...base, valorEstimado: 20 },
    ];
    expect(maioresLicitacoesPorValor(lista, 3).map((i) => i.id)).toEqual([
      "b",
      "c",
      "d",
    ]);
  });

  it("desempata pela abertura mais recente e não altera a lista original", () => {
    const lista = [
      { id: "a", valorEstimado: 5, valor: null, dataAbertura: "2026-01-01" },
      { id: "b", valorEstimado: 5, valor: null, dataAbertura: "2026-03-01" },
    ];
    expect(maioresLicitacoesPorValor(lista, 2).map((i) => i.id)).toEqual([
      "b",
      "a",
    ]);
    expect(lista[0]?.id).toBe("a");
  });
});

describe("taxa limitada e origem", () => {
  it("limita a taxa entre 0 e 100", () => {
    expect(calcularTaxaContratacaoDireta([], { valorObservado: 130 })).toBe(
      100,
    );
    expect(calcularTaxaContratacaoDireta([], { valorObservado: -4 })).toBe(0);
  });

  it("origem: modalidades, estimativa do alerta de dispensa ou nenhuma", () => {
    const modalidades = [{ modalidade: "dispensa", valorTotal: 10 }];
    expect(origemTaxaContratacaoDireta(modalidades, null)).toBe("modalidades");
    expect(origemTaxaContratacaoDireta([], { valorObservado: 30 })).toBe(
      "estimativa_dispensa",
    );
    expect(origemTaxaContratacaoDireta([], null)).toBeNull();
  });
});

describe("ehLicitacaoAtiva", () => {
  it("em andamento e aberta são ativas; homologada não", () => {
    expect(
      ehLicitacaoAtiva({ situacao: "x", situacaoCodigo: "em_andamento" }),
    ).toBe(true);
    expect(
      ehLicitacaoAtiva({
        situacao: "Em aberto",
        situacaoCodigo: "classificada",
      }),
    ).toBe(true);
    expect(
      ehLicitacaoAtiva({
        situacao: "Homologada",
        situacaoCodigo: "homologada",
      }),
    ).toBe(false);
  });
});
