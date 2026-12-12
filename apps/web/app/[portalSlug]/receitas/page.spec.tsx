import { render, screen } from "@testing-library/react";
import type { EmendasReceitasDTO } from "@transparencia/db";
import { describe, expect, it, vi } from "vitest";
import { makeEmendas } from "../emendas/fixtures";
import type { loadReceitasData } from "./loader";

// Sem banco nos testes de página: nenhuma cidade fica sem provedor municipal.
vi.mock("@transparencia/db", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@transparencia/db")>()),
  getPortalConfig: vi.fn().mockResolvedValue(null),
}));

type RawData = Awaited<ReturnType<typeof loadReceitasData>>;

const { loadReceitasDataMock } = vi.hoisted(() => ({
  loadReceitasDataMock: vi.fn(),
}));

vi.mock("./loader", () => ({
  loadReceitasData: loadReceitasDataMock,
}));

const { default: ReceitasPage } = await import("./page");

function makeFonte(overrides: Record<string, unknown> = {}) {
  return {
    receitaPropriaPrevisto: 1000,
    receitaPropriaArrecadado: 900,
    transferenciasUniaoPrevisto: 500,
    transferenciasUniaoArrecadado: 400,
    transferenciasEstadoPrevisto: 300,
    transferenciasEstadoArrecadado: 200,
    receitaExtraOrcamentariaArrecadado: 50,
    totalPrevisto: 1800,
    totalArrecadado: 1550,
    pctPropria: 58,
    alertaDependencia: false,
    totalPctChange: 5,
    fpmArrecadado: 0,
    icmsArrecadado: 0,
    issIptuArrecadado: 0,
    ...overrides,
  };
}

function makeRaw(overrides: Record<string, unknown> = {}): RawData {
  return {
    portalSlug: "porciuncula-rj",
    context: {
      selectedYear: 2024,
      isCurrentYear: false,
      entidadesIds: undefined,
    },
    fonte: makeFonte(),
    emendasReceitas: null,
    emendasCadastro: {
      totalAutorizado: 0,
      totalEmpenhado: 0,
      totalRecebidoFundo: 0,
      totalReceitaPossivel: 0,
      taxaEmpenho: 0,
      maiorEmenda: 0,
      lista: [],
    },
    emendasEstaduais: {
      ano: null,
      situacao: "sem_fonte",
      fontes: [],
      emendas: [],
      totalChegaPrefeitura: 0,
      totalEstadoExecuta: 0,
      totalOrganizacao: 0,
      totalNaoIdentificado: 0,
      totalIndicado: 0,
      posicaoExecucao: null,
    },
    comparacaoReceitaEstadual: null,
    fontesEmendas: [],
    frescorFontes: [
      {
        fonte: "portal_municipal",
        descricaoDados: "sistema contábil da Prefeitura",
        frequenciaEsperada: "diaria",
        ultimaColetaEm: "2026-11-12T08:00:00.000Z",
        situacao: "coleta_em_dia",
      },
    ],
    ...overrides,
  } as unknown as RawData;
}

const props = {
  params: Promise.resolve({ portalSlug: "porciuncula-rj" }),
  searchParams: Promise.resolve({}),
};

describe("ReceitasPage", () => {
  it("happy-path: renderiza cabeçalho e totais principais", async () => {
    loadReceitasDataMock.mockResolvedValue(makeRaw());

    const element = await ReceitasPage(props);
    render(element);

    expect(
      screen.getByRole("heading", { level: 1, name: "Receitas" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Quanto dinheiro entrou em 2024?",
      }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("nota-receita-propria")).toHaveTextContent(
      "Receita própria é estimativa do portal",
    );
    expect(
      screen.getByText("Que dinheiro passou pelo caixa sem ser da Prefeitura?"),
    ).toBeInTheDocument();
  });

  it("mostra a barra com o previsto na régua e a comparação com o ano anterior", async () => {
    loadReceitasDataMock.mockResolvedValue(makeRaw());
    render(await ReceitasPage(props));

    const destaque = screen.getByTestId("receitas-destaque");
    expect(destaque).toHaveTextContent("Previsto para o ano:");
    expect(destaque).toHaveTextContent(
      "A Prefeitura arrecadou 5,0% a mais que em 2023, sem descontar a inflação.",
    );
    expect(
      screen.getByRole("meter", {
        name: "Quanto da previsão já foi arrecadado",
      }),
    ).toBeInTheDocument();
    expect(destaque.querySelector("dl")).toBeNull();
  });

  it("sem previsão informada mostra uma linha neutra no lugar da barra", async () => {
    loadReceitasDataMock.mockResolvedValue(
      makeRaw({ fonte: makeFonte({ totalPrevisto: 0 }) }),
    );
    render(await ReceitasPage(props));
    expect(screen.getByTestId("receitas-destaque")).toHaveTextContent(
      "Previsão do ano não informada.",
    );
    expect(screen.queryByRole("meter")).not.toBeInTheDocument();
  });

  it("quando arrecada mais que o previsto, diz que ficou acima da previsão", async () => {
    loadReceitasDataMock.mockResolvedValue(
      makeRaw({
        fonte: makeFonte({ totalArrecadado: 2000 }),
      }),
    );
    render(await ReceitasPage(props));
    expect(screen.getByTestId("receitas-destaque")).toHaveTextContent(
      /arrecadados, acima dos .* previstos/,
    );
  });

  it("não exibe o card de anomalia de dependência quando não há alerta", async () => {
    loadReceitasDataMock.mockResolvedValue(makeRaw({ radarAlertas: [] }));

    const element = await ReceitasPage(props);
    render(element);

    expect(screen.queryByTestId("radar-anomalia-card")).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Alta Dependência de Transferências Externas/),
    ).not.toBeInTheDocument();
  });

  it("exibe o RadarAnomaliaCard canônico quando há anomalia de dependência apurada", async () => {
    loadReceitasDataMock.mockResolvedValue(
      makeRaw({
        radarAlertas: [
          {
            anomaliaId: "anomalia-dep-1",
            portalSlug: "porciuncula-rj",
            ano: 2024,
            tipoAnomalia: "dependencia_transferencias",
            dimensaoReferencia: "receita_propria",
            grauSeveridade: "critico",
            desvioPercentual: 5.0,
            valorObservado: 5.0,
            valorEsperado: 10.0,
            mesInicial: 1,
            mesFinal: 12,
            licitacaoNumero: null,
            numeroControlePncp: null,
            metodoDeteccao: "art11_lrf_arrecadacao_propria",
          },
        ],
      }),
    );

    const element = await ReceitasPage(props);
    render(element);

    expect(screen.getByTestId("radar-anomalia-card")).toBeInTheDocument();
    expect(
      screen.getByText("Dependência de Transferências Externas"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/Alta Dependência de Transferências Externas/),
    ).not.toBeInTheDocument();
  });

  it("não quebra quando não há fonte de receita disponível (loader retorna undefined)", async () => {
    loadReceitasDataMock.mockResolvedValue(makeRaw({ fonte: undefined }));

    const element = await ReceitasPage(props);
    render(element);

    expect(
      screen.getByRole("heading", { level: 1, name: "Receitas" }),
    ).toBeInTheDocument();
  });

  it("mostra o selo da fonte em cada seção, com o aviso só na primeira", async () => {
    loadReceitasDataMock.mockResolvedValue(
      makeRaw({
        frescorFontes: [
          {
            fonte: "portal_municipal",
            descricaoDados: "sistema contábil da Prefeitura",
            frequenciaEsperada: "diaria",
            ultimaColetaEm: "2026-10-01T08:00:00.000Z",
            situacao: "coleta_atrasada",
          },
        ],
      }),
    );
    render(await ReceitasPage(props));
    expect(screen.getAllByTestId("card-rodape")).toHaveLength(5);
    expect(screen.getAllByText(/verificado em 01\/10\/2026/)).toHaveLength(5);
    expect(
      screen.getAllByText(/Não conseguimos verificar esta fonte desde/),
    ).toHaveLength(1);
  });

  it("lista as emendas federais em Para fiscalizar e liga o bloco a elas", async () => {
    loadReceitasDataMock.mockResolvedValue(
      makeRaw({ emendasFederais: makeEmendas() }),
    );
    render(await ReceitasPage(props));
    expect(
      screen.getByText("Que emendas federais chegaram à cidade em 2024?"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Ver emendas, uma a uma" }),
    ).toHaveAttribute("href", "#emendas-federais-receitas");
    expect(screen.getByText(/mostra só emendas federais/)).toBeInTheDocument();
  });

  it("sem emendas federais não há tabela nem link", async () => {
    loadReceitasDataMock.mockResolvedValue(makeRaw({ emendasFederais: null }));
    render(await ReceitasPage(props));
    expect(
      screen.queryByRole("link", { name: "Ver emendas, uma a uma" }),
    ).not.toBeInTheDocument();
  });

  it("mostra o recebido da União separado do programado e sem chamar de estimativa", async () => {
    loadReceitasDataMock.mockResolvedValue(
      makeRaw({ emendasReceitas: makeEmendasReceitas() }),
    );
    render(await ReceitasPage(props));
    expect(
      screen.getByText(/Segundo o Portal da Transparência da União/),
    ).toBeInTheDocument();
    expect(screen.getByText(/Programado pela Prefeitura/)).toBeInTheDocument();
    expect(screen.getByText("Federais de bancada")).toBeInTheDocument();
    expect(screen.getByText("Ver como calculamos")).toBeInTheDocument();
    expect(
      screen.queryByText(/Separamos Pix e individuais pelo texto/i),
    ).not.toBeInTheDocument();
  });

  it("cidade sem dado da União mostra o aviso e só o programado", async () => {
    const base = makeEmendasReceitas();
    loadReceitasDataMock.mockResolvedValue(
      makeRaw({
        emendasReceitas: {
          ...base,
          federal: { ...base.federal, recebido: null, semDadoDaUniao: true },
        },
      }),
    );
    render(await ReceitasPage(props));
    expect(
      screen.getByText(
        /ainda não tem os valores que a União diz ter repassado/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/Segundo o Portal da Transparência da União/),
    ).not.toBeInTheDocument();
    expect(screen.getByText(/Programado pela Prefeitura/)).toBeInTheDocument();
  });

  it("só estadual: não inventa R$ 0 federal e chama de previsto pelo Estado", async () => {
    const base = makeEmendasReceitas();
    loadReceitasDataMock.mockResolvedValue(
      makeRaw({
        emendasReceitas: {
          ...base,
          federal: {
            ...base.federal,
            recebido: null,
            programado: { ...base.federal.programado, total: 0, bancada: 0 },
          },
        },
      }),
    );
    render(await ReceitasPage(props));
    expect(
      screen.getByText(/Previsto no arquivo do Governo Estadual/),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/Segundo o Portal da Transparência da União/),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/pago pelo Governo Estadual/i),
    ).not.toBeInTheDocument();
  });

  it("sem emendas no ano o bloco não aparece", async () => {
    loadReceitasDataMock.mockResolvedValue(makeRaw({ emendasReceitas: null }));
    render(await ReceitasPage(props));
    expect(
      screen.queryByText(/Programado pela Prefeitura/),
    ).not.toBeInTheDocument();
  });

  it("lista em Para fiscalizar todas as emendas cadastradas pela Prefeitura", async () => {
    loadReceitasDataMock.mockResolvedValue(
      makeRaw({
        emendasCadastro: {
          totalAutorizado: 1769411,
          totalEmpenhado: 0,
          totalRecebidoFundo: 0,
          totalReceitaPossivel: 0,
          taxaEmpenho: 0,
          maiorEmenda: 1769411,
          lista: [
            {
              id: "a-1",
              numero: "202511",
              objeto: "Atenção especializada",
              valorAutorizado: 1769411,
              empenhado: null,
              autor: "Bancada",
              tipoEmenda: "BANCADA",
              esferaOrigem: "FEDERAL",
              atoNormativo: "",
              destinacao: "",
            },
          ],
        },
      }),
    );
    render(await ReceitasPage(props));
    expect(
      screen.getByText("Emendas cadastradas pela Prefeitura em 2024"),
    ).toBeInTheDocument();
    // "Recebido" só vem de fonte que mede recebimento: a conferência por valor igual na receita fica de fora.
    expect(screen.queryByText("Confirmada na receita")).not.toBeInTheDocument();
    expect(
      screen.queryByText("O dinheiro das emendas chegou?"),
    ).not.toBeInTheDocument();
  });

  it("sem emendas cadastradas a seção não aparece", async () => {
    loadReceitasDataMock.mockResolvedValue(makeRaw());
    render(await ReceitasPage(props));
    expect(
      screen.queryByText("Emendas cadastradas pela Prefeitura em 2024"),
    ).not.toBeInTheDocument();
  });
});

function makeEmendasReceitas(): EmendasReceitasDTO {
  return {
    ano: 2024,
    federal: {
      recebido: {
        total: 500000,
        transferenciaEspecial: 100000,
        demais: 400000,
        quantidadeEmendas: 3,
        dataArquivo: "2024-12-01",
      },
      semDadoDaUniao: false,
      programado: {
        total: 1769411,
        transferenciaEspecial: 0,
        individuais: 0,
        bancada: 1769411,
        comissao: 0,
        demais: 0,
      },
    },
    estadual: {
      transferenciaEspecial: {
        previsto: 300000,
        pago: null,
        quantidadeEmendas: 2,
        emendasSemPagoInformado: 2,
        posicaoExecucao: null,
        arrecadadoOutrasTransferencias: null,
      },
      programado: { total: 0, transferenciaEspecial: 0, demais: 0 },
    },
    empenhadoCadastro: 0,
    temEmendas: true,
  };
}
