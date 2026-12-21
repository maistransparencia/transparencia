import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { loadPrevidenciaData } from "./loader";

type RawData = Awaited<ReturnType<typeof loadPrevidenciaData>>;

const { loadPrevidenciaDataMock } = vi.hoisted(() => ({
  loadPrevidenciaDataMock: vi.fn(),
}));

vi.mock("./loader", () => ({
  loadPrevidenciaData: loadPrevidenciaDataMock,
  parsePrevidenciaContext: () => ({
    selectedYear: 2026,
    isCurrentYear: true,
  }),
}));

vi.mock("@transparencia/db", () => ({
  portalSemProvedorMunicipal: (config: { baseHost: string }) =>
    config.baseHost.trim() === "",
  getAnosComCaixaSiconfi: vi.fn().mockResolvedValue([new Date().getFullYear()]),
  getPrevidenciaPatrimonioHistoricoMetrics: vi.fn().mockResolvedValue([
    {
      ano: 2030,
      patrimonioTotal: 40_000_000,
      inconsistenciaDeclaracaoFlag: false,
      variacaoAbs: null,
      variacaoPct: null,
    },
    {
      ano: 2031,
      patrimonioTotal: 50_000_000,
      inconsistenciaDeclaracaoFlag: false,
      variacaoAbs: 10_000_000,
      variacaoPct: 25,
    },
  ]),
  getSiconfiPosicaoFinanceira: vi.fn().mockResolvedValue({
    previdencia: [
      {
        entidadeNome: "Previdência",
        saldoCaixaBancos: 50100000,
        saldoRecursosVinculados: 50100000,
        saldoRecursosLivres: 0,
        mesReferencia: 9,
        saldoDescobertoFlag: false,
        recursosLivresNegativosFlag: false,
      },
    ],
    totalCaixaPrevidencia: 50100000,
    totalRecursosPrevidencia: 50100000,
    mesMaisRecente: 9,
  }),
  getPortalConfig: vi.fn().mockImplementation((slug?: string) => {
    if (slug === "municipio_sem_rpps") {
      return Promise.resolve({
        portalSlug: "municipio_sem_rpps",
        displayName: "Município Sem RPPS",
        baseHost: "https://portal.exemplo",
        previdencia: {
          habilitado: false,
          sigla: "INSS",
          nome: "Regime Geral",
        },
      });
    }
    if (slug === "cidade_sem_provedor") {
      return Promise.resolve({
        portalSlug: "cidade_sem_provedor",
        displayName: "Cidade Sem Provedor",
        baseHost: "",
        previdencia: { habilitado: true, sigla: "", nome: "" },
      });
    }
    if (slug === "natividade") {
      return Promise.resolve({
        portalSlug: "natividade",
        displayName: "Prefeitura de Natividade",
        baseHost: "https://portal.exemplo",
        previdencia: {
          habilitado: true,
          sigla: "NATPREVI",
          nome: "Instituto de Previdência de Natividade",
        },
      });
    }
    return Promise.resolve({
      portalSlug: "porciuncula-rj",
      displayName: "Prefeitura de Porciúncula",
      baseHost: "https://portal.exemplo",
      previdencia: {
        habilitado: true,
        sigla: "CAPREM",
        nome: "Fundo de Previdência",
      },
    });
  }),
}));

const { default: PrevidenciaPage, generateMetadata } = await import("./page");
const { PrevidenciaSemProvedor } = await import("./previdencia-sem-provedor");

function makeRaw(
  overrides: { previdencia?: Record<string, unknown> } & Record<
    string,
    unknown
  > = {},
): RawData {
  const { previdencia: prevOverride, ...rest } = overrides;
  return {
    context: { selectedYear: 2024, isCurrentYear: false },
    portalSlug: "porciuncula-rj",
    seloFonte: null,
    seloCaixa: null,
    resposta: {
      estado: "aporte",
      pergunta:
        "A Prefeitura repassou o aporte que reservou no orçamento em 2024?",
      manchete: "80%",
      unidade: "do aporte reservado no orçamento foi repassado",
      achado: "Repassado R$ 400 de R$ 500 reservados. Faltam R$ 100.",
      estimativa: true,
      segmentos: [
        { rotulo: "Repassado", quantidade: 400, tom: "ok" },
        { rotulo: "Falta repassar", quantidade: 100, tom: "warn" },
      ],
      notas: [
        "O valor reservado é o ponto de partida: não substitui o cálculo atuarial do instituto, que diz quanto o aporte deveria ser.",
      ],
    },
    contribuintesInstituto: {
      ano: 2024,
      total: 784,
      mesReferencia: 12,
      anoAnterior: { ano: 2023, total: 790, mesReferencia: 12 },
    },
    portalConfig: {
      portalSlug: "porciuncula-rj",
      displayName: "Prefeitura de Porciúncula",
      baseHost: "https://portal.exemplo",
      previdencia: {
        habilitado: true,
        sigla: "CAPREM",
        nome: "Fundo de Previdência",
      },
    },
    previdencia: {
      entidades: [],
      natureza: [],
      cadprevParcelamentos: [],
      actuarialTrend: [],
      totalEmpenhado: 1000,
      totalLiquidado: 900,
      totalPago: 800,
      taxaExecucao: 0.8,
      totalAporteAtuarial: 500,
      totalDividaResgatada: 100,
      totalCaspPlanoSaude: 0,
      actuarialRisk: {
        totalAporteExigido: 500,
        totalAporteQuitado: 400,
        romboAporteNaoRepassado: 100,
        taxaAdimplenciaAporte: 80,
        totalEmpenhadoPatronal: 300,
        totalPagoPatronal: 250,
        romboPatronalNaoRepassado: 50,
        deficitMedioMensal: 5,
        totalAmortizacaoDivida: 100,
        variacaoAmortizacaoPct: 0,
      },
      ...prevOverride,
    },
    caprem: {
      entidades: [],
      natureza: [],
      cadprevParcelamentos: [],
      actuarialTrend: [],
      totalEmpenhado: 1000,
      totalLiquidado: 900,
      totalPago: 800,
      taxaExecucao: 0.8,
      totalAporteAtuarial: 500,
      totalDividaResgatada: 100,
      totalCaspPlanoSaude: 0,
      actuarialRisk: {
        totalAporteExigido: 500,
        totalAporteQuitado: 400,
        romboAporteNaoRepassado: 100,
        taxaAdimplenciaAporte: 80,
        totalEmpenhadoPatronal: 300,
        totalPagoPatronal: 250,
        romboPatronalNaoRepassado: 50,
        deficitMedioMensal: 5,
        totalAmortizacaoDivida: 100,
        variacaoAmortizacaoPct: 0,
      },
      ...prevOverride,
    },
    ...rest,
  } as unknown as RawData;
}

const serieDoPatrimonio = [
  {
    ano: 2023,
    patrimonioFinanceiroTotal: 100,
    inconsistenciaDeclaracaoFlag: false,
    variacaoPatrimonioAbs: null,
    variacaoPatrimonioPct: null,
  },
  {
    ano: 2024,
    patrimonioFinanceiroTotal: 90,
    inconsistenciaDeclaracaoFlag: false,
    variacaoPatrimonioAbs: -10,
    variacaoPatrimonioPct: -10,
  },
];

const props = {
  params: Promise.resolve({ portalSlug: "porciuncula-rj" }),
  searchParams: Promise.resolve({}),
};

describe("PrevidenciaPage", () => {
  it("abre com h1 curto, a pergunta única da Resposta e sem selo de veredito", async () => {
    loadPrevidenciaDataMock.mockResolvedValue(makeRaw());

    render(await PrevidenciaPage(props));

    expect(
      screen.getByRole("heading", { level: 1, name: "Previdência" }),
    ).toBeInTheDocument();
    const [primeiroH2] = screen.getAllByRole("heading", { level: 2 });
    expect(primeiroH2.textContent).toBe(
      "A Prefeitura repassou o aporte que reservou no orçamento em 2024?",
    );
    expect(
      within(screen.getByTestId("previdencia-resposta")).getByText(
        /ponto de partida/,
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /Aporte atuarial/ })).toBeVisible();
    expect(screen.queryByText("Merece atenção")).not.toBeInTheDocument();
  });

  it("a Resposta traz o exercício, o percentual repassado em stat-value-lg, o selo Estimativa e o valor em reais", async () => {
    loadPrevidenciaDataMock.mockResolvedValue(makeRaw());

    const { container } = render(await PrevidenciaPage(props));

    const resposta = within(screen.getByTestId("previdencia-resposta"));
    expect(resposta.getByText("Exercício 2024")).toHaveClass("eyebrow");
    expect(resposta.getByText("80%")).toHaveClass("stat-value-lg");
    expect(resposta.getByText("Estimativa")).toBeInTheDocument();
    expect(resposta.getByText(/Faltam R\$ 100/)).toBeInTheDocument();
    expect(
      resposta.getByRole("link", { name: /Lei 9\.717\/1998/ }),
    ).toBeInTheDocument();
    // O exercício saiu do topo: só o AnswerBlock o mostra, e há um único stat-value-lg.
    expect(screen.getAllByText("Exercício 2024")).toHaveLength(1);
    expect(container.querySelectorAll(".stat-value-lg")).toHaveLength(1);
  });

  it("no ano em andamento o exercício dentro da Resposta diz que é parcial", async () => {
    loadPrevidenciaDataMock.mockResolvedValue(
      makeRaw({
        context: { selectedYear: 2030, isCurrentYear: true },
        portalConfig: {
          portalSlug: "porciuncula-rj",
          displayName: "Prefeitura de Porciúncula",
          baseHost: "https://portal.exemplo",
          dataExtracaoDate: new Date("2030-11-20T12:00:00Z"),
          previdencia: { habilitado: true, sigla: "CAPREM", nome: "Fundo" },
        },
      }),
    );

    render(await PrevidenciaPage(props));

    expect(
      within(screen.getByTestId("previdencia-resposta")).getByText(
        "Exercício 2030 (parcial, Jan–Nov)",
      ),
    ).toBeInTheDocument();
  });

  it("usa o nome do instituto do tenant, sem literal", async () => {
    loadPrevidenciaDataMock.mockResolvedValue(
      makeRaw({
        portalConfig: {
          portalSlug: "natividade",
          displayName: "Prefeitura de Natividade",
          baseHost: "https://portal.exemplo",
          previdencia: {
            habilitado: true,
            sigla: "NATPREVI",
            nome: "Instituto de Previdência de Natividade",
          },
        },
      }),
    );

    render(
      await PrevidenciaPage({
        params: Promise.resolve({ portalSlug: "natividade" }),
        searchParams: Promise.resolve({}),
      }),
    );

    expect(screen.getByText(/\(NATPREVI\)/)).toBeInTheDocument();
  });

  it("não mostra o bloco de repasses nem os lançamentos sem natureza", async () => {
    loadPrevidenciaDataMock.mockResolvedValue(
      makeRaw({ previdencia: { natureza: [] } }),
    );

    render(await PrevidenciaPage(props));

    expect(
      screen.queryByText("Onde foi cada lançamento do dinheiro repassado?"),
    ).not.toBeInTheDocument();
  });

  it("põe os lançamentos contábeis em Para fiscalizar, recolhidos", async () => {
    loadPrevidenciaDataMock.mockResolvedValue(
      makeRaw({
        previdencia: {
          natureza: [
            {
              elemento: "97",
              descricao: "Aporte",
              destino: "aporte_atuarial_caprem",
              empenhado: 100,
              pago: 90,
            },
          ],
        },
      }),
    );

    const { container } = render(await PrevidenciaPage(props));

    const paraFiscalizar = container.querySelector("#para-fiscalizar");
    expect(paraFiscalizar).toBeInTheDocument();
    const lancamentos = paraFiscalizar?.querySelector("#lancamentos details");
    expect(lancamentos).toBeInTheDocument();
    expect(lancamentos).not.toHaveAttribute("open");
  });

  it("mantém as âncoras públicas como id de itens recolhidos que abrem por hash", async () => {
    loadPrevidenciaDataMock.mockResolvedValue(
      makeRaw({ previdencia: { actuarialTrend: serieDoPatrimonio } }),
    );

    const { container } = render(await PrevidenciaPage(props));

    ["patrimonio", "cadprev"].forEach((ancora) => {
      expect(container.querySelector(`#${ancora}`)).toBeInTheDocument();
    });
    ["atuarial", "patronal"].forEach((ancora) => {
      const item = container.querySelector(`#para-fiscalizar #${ancora}`);
      expect(item).toBeInTheDocument();
      expect(item?.querySelector("details")).toBeInTheDocument();
    });
  });

  it.each(["#atuarial", "#patronal"])(
    "abre o item de Para fiscalizar ao chegar pela âncora %s do Radar",
    async (ancora) => {
      loadPrevidenciaDataMock.mockResolvedValue(makeRaw());
      window.location.hash = ancora;

      const { container } = render(await PrevidenciaPage(props));

      expect(container.querySelector(`${ancora} details`)).toHaveAttribute(
        "open",
      );
      window.location.hash = "";
    },
  );

  it("mostra o caixa do instituto com a pergunta do bloco e o CSV como link no fim", async () => {
    loadPrevidenciaDataMock.mockResolvedValue(
      makeRaw({
        posicaoFinanceira: {
          totalCaixaPrevidencia: 8500000,
          mesMaisRecente: 12,
          previdencia: [
            {
              saldoCaixaBancos: 8500000,
              saldoRecursosLivres: 0,
              saldoRecursosVinculados: 8500000,
              variacaoAnualPercentual: 13.3,
              saldoDescobertoFlag: false,
              mesReferencia: 12,
            },
          ],
        },
      }),
    );

    render(await PrevidenciaPage(props));

    expect(
      screen.getByRole("heading", {
        name: "O instituto tem dinheiro guardado?",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("R$ 8,5 mi")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Baixar o caixa do instituto/ }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/livres/i)).not.toBeInTheDocument();
  });

  it("calcula o intervalo do patrimônio a partir da série, sem ano fixo", async () => {
    loadPrevidenciaDataMock.mockResolvedValue(
      makeRaw({
        previdencia: {
          actuarialTrend: [
            {
              ano: 2017,
              patrimonioFinanceiroTotal: 100,
              inconsistenciaDeclaracaoFlag: false,
              variacaoPatrimonioAbs: null,
              variacaoPatrimonioPct: null,
            },
            {
              ano: 2027,
              patrimonioFinanceiroTotal: 90,
              inconsistenciaDeclaracaoFlag: false,
              variacaoPatrimonioAbs: -10,
              variacaoPatrimonioPct: -10,
            },
          ],
        },
      }),
    );

    render(await PrevidenciaPage(props));

    expect(
      screen.getByRole("heading", {
        name: "O dinheiro guardado está crescendo ou diminuindo?",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/^2017–2027:/)).toBeInTheDocument();
    expect(screen.getByText("Maior valor guardado")).toBeInTheDocument();
  });

  it("declara um bloco por pergunta, na ordem da página", async () => {
    loadPrevidenciaDataMock.mockResolvedValue(
      makeRaw({
        context: { selectedYear: 2030, isCurrentYear: false },
        posicaoFinanceira: { previdencia: [] },
        previdencia: {
          actuarialTrend: serieDoPatrimonio,
          natureza: [
            {
              elemento: "97",
              descricao: "Aporte",
              destino: "aporte_atuarial_caprem",
              empenhado: 100,
              pago: 90,
            },
          ],
        },
      }),
    );

    render(await PrevidenciaPage(props));

    const titulos = screen
      .getAllByRole("heading", { level: 2 })
      .map((titulo) => titulo.textContent);
    expect(titulos).toEqual([
      "A Prefeitura repassou o aporte que reservou no orçamento em 2024?",
      "Quantos servidores contribuem para o instituto?",
      "O instituto tem dinheiro guardado?",
      "O dinheiro guardado está crescendo ou diminuindo?",
      "Quanto foi pago com previdência em 2030 e de onde veio o dinheiro?",
      "A Prefeitura tem dívidas parceladas com o instituto?",
      "Para fiscalizar",
      "Onde foi cada lançamento do dinheiro repassado?",
      "Como o aporte atuarial evoluiu ano a ano?",
      "A parte da Prefeitura nas contribuições foi paga em 2030?",
    ]);
  });

  it("o bloco de contribuintes fica na Explicação, fora de Para fiscalizar, com a lei linkada e sem razão por aposentado", async () => {
    loadPrevidenciaDataMock.mockResolvedValue(makeRaw());

    const { container } = render(await PrevidenciaPage(props));

    const bloco = within(screen.getByTestId("previdencia-contribuintes"));
    expect(bloco.getByText("784")).toHaveClass("stat-value");
    expect(bloco.getByText(/contribuíam para o CAPREM/)).toBeInTheDocument();
    expect(
      bloco.getByText(/folha de dezembro de 2023, eram 790/),
    ).toBeInTheDocument();
    expect(
      bloco.getByRole("link", { name: /Constituição, art\. 40/ }),
    ).toHaveAttribute("href", expect.stringContaining("planalto.gov.br"));
    expect(container.querySelector("section#base-servidores")).not.toBeNull();
    expect(container.querySelector("details#base-servidores")).toBeNull();
    expect(
      screen.queryByText(/efetivos|temporários|por aposentado cada/i),
    ).toBeNull();
  });

  it("sem contribuintes do instituto (folha sem RPPS), o bloco não existe", async () => {
    loadPrevidenciaDataMock.mockResolvedValue(
      makeRaw({ contribuintesInstituto: null }),
    );

    render(await PrevidenciaPage(props));

    expect(screen.queryByTestId("previdencia-contribuintes")).toBeNull();
    expect(
      screen.queryByText("Quantos servidores contribuem para o instituto?"),
    ).toBeNull();
  });

  it("município sem RPPS mostra só o painel neutro, sem blocos de dados", async () => {
    loadPrevidenciaDataMock.mockResolvedValue(
      makeRaw({
        portalConfig: {
          portalSlug: "municipio_sem_rpps",
          displayName: "Município Sem RPPS",
          baseHost: "https://portal.exemplo",
          previdencia: {
            habilitado: false,
            sigla: "INSS",
            nome: "Regime Geral",
          },
        },
      }),
    );

    const { container } = render(
      await PrevidenciaPage({
        params: Promise.resolve({ portalSlug: "municipio_sem_rpps" }),
        searchParams: Promise.resolve({}),
      }),
    );

    expect(
      screen.getByText(/INSS \(Regime Geral de Previdência Social\)/i),
    ).toBeInTheDocument();
    expect(
      screen.queryByTestId("previdencia-resposta"),
    ).not.toBeInTheDocument();
    expect(container.querySelector("#para-fiscalizar")).toBeNull();
  });

  it("mostra os acordos do CADPREV com pergunta própria", async () => {
    loadPrevidenciaDataMock.mockResolvedValue(
      makeRaw({
        previdencia: {
          cadprevParcelamentos: [
            {
              numeroCadprev: "00999/2024",
              descricao: "Termo de Confissão Cadprev Teste",
              elemento: "71",
              empenhado: 50000,
              pago: 45000,
            },
          ],
        },
      }),
    );

    render(await PrevidenciaPage(props));

    expect(
      screen.getByRole("heading", {
        name: "A Prefeitura tem dívidas parceladas com o instituto?",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText("Termo de Confissão Cadprev Teste").length,
    ).toBeGreaterThan(0);
  });
});

describe("generateMetadata", () => {
  it("gera metadata dinâmica com a sigla e nome da previdência (ex: CAPREM)", async () => {
    const meta = await generateMetadata({
      params: Promise.resolve({ portalSlug: "porciuncula-rj" }),
      searchParams: Promise.resolve({}),
    });

    expect(meta.title).toBe("CAPREM | Prefeitura de Porciúncula");
    expect(meta.description).toContain("CAPREM");
    expect(meta.description).toContain("Fundo de Previdência");
    expect(meta.keywords).toContain("CAPREM");
    expect(meta.keywords).toContain("RPPS");
  });

  it("gera metadata dinâmica para outra autarquia (ex: NATPREVI)", async () => {
    const meta = await generateMetadata({
      params: Promise.resolve({ portalSlug: "natividade" }),
      searchParams: Promise.resolve({}),
    });

    expect(meta.title).toBe("NATPREVI | Prefeitura de Natividade");
    expect(meta.description).toContain("NATPREVI");
    expect(meta.keywords).toContain("NATPREVI");
  });

  it("gera metadata com fallback quando previdência está desabilitada (habilitado === false)", async () => {
    const meta = await generateMetadata({
      params: Promise.resolve({ portalSlug: "municipio_sem_rpps" }),
      searchParams: Promise.resolve({}),
    });

    expect(meta.title).toBe("Previdência | Município Sem RPPS");
    expect(meta.description).toContain(
      "não possui Regime Próprio de Previdência Social",
    );
    expect(meta.keywords).toContain("RGPS");
    expect(meta.keywords).toContain("INSS");
  });

  it("cidade sem provedor mostra o caixa do RPPS pelo SICONFI sem afirmar ausência de fundo", async () => {
    const ui = await PrevidenciaPage({
      params: Promise.resolve({ portalSlug: "cidade_sem_provedor" }),
      searchParams: Promise.resolve({}),
    });
    expect(ui.type).toBe(PrevidenciaSemProvedor);
    render(await PrevidenciaSemProvedor(ui.props));

    expect(
      screen.getByRole("heading", { level: 1, name: "Previdência" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: /Quanto dinheiro o instituto de aposentadoria tem em caixa/,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/portal da cidade e ainda não/)).toBeTruthy();
    expect(screen.queryByText(/não tem fundo próprio/i)).toBeNull();
    expect(loadPrevidenciaDataMock).not.toHaveBeenCalled();

    // Evolução do patrimônio (Siconfi) com o intervalo dos anos da série, sem literal de ano.
    expect(screen.getByText(/^2030–2031:/)).toBeTruthy();
    expect(
      screen.getByText(/contas que a Prefeitura enviou ao Tesouro/),
    ).toBeTruthy();
    // Sem portal municipal não há aporte, adimplência nem dívida: nada disso pode aparecer como fato.
    expect(screen.queryByText(/adimplência/i)).toBeNull();
    expect(screen.queryByText(/Diagnóstico de Sustentabilidade/)).toBeNull();
    expect(screen.queryByText(/100%/)).toBeNull();
  });
});
