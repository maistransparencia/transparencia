import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { buildSituacaoCidadeCards } from "@/lib/situacao-cidade";
import type { loadPessoalData } from "./loader";

// Sem banco nos testes de página: nenhuma cidade fica sem provedor municipal.
vi.mock("@transparencia/db", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@transparencia/db")>()),
  getPortalConfig: vi.fn().mockResolvedValue(null),
}));

type RawData = Awaited<ReturnType<typeof loadPessoalData>>;

const { loadPessoalDataMock } = vi.hoisted(() => ({
  loadPessoalDataMock: vi.fn(),
}));

vi.mock("./loader", () => ({
  loadPessoalData: loadPessoalDataMock,
}));

const { default: PessoalPage } = await import("./page");

const rgfDe = (percentualDespesaPessoal: number, statusLrf: string) => ({
  periodicidade: "quadrimestral",
  periodo: 3,
  despesaPessoal12Meses: 1000,
  receitaCorrenteLiquidaAjustada: 2000,
  percentualDespesaPessoal,
  statusLrf,
});

function makeRaw(overrides: Record<string, unknown> = {}): RawData {
  return {
    context: {
      selectedYear: 2024,
      isCurrentYear: false,
      entidadesIds: undefined,
    },
    folhaData: [
      {
        totalFolha: 1000,
        totalPago: 900,
        receitaCorrenteLiquida: 2000,
        percentualFolha: 45,
      },
    ],
    pctChefias: 60,
    decimo13: {
      ano: 2026,
      anoAnterior: 2025,
      mesReferencia: 6,
      pago: 90,
      pagoAnoAnterior: null,
      pagoAnoAnteriorAteMesmoMes: null,
      anoAnteriorPagouSoDepois: false,
      grupos: [
        {
          grupo: "ativos",
          pago: 40,
          pagoAnoAnterior: 100,
          pagoAnoAnteriorAteMesmoMes: 50,
          abaixoDoMesmoPeriodo: false,
          temRegua: true,
          semPagamentoNosDoisPeriodos: false,
        },
        {
          grupo: "inativos_pensionistas",
          pago: 50,
          pagoAnoAnterior: 100,
          pagoAnoAnteriorAteMesmoMes: 50,
          abaixoDoMesmoPeriodo: false,
          temRegua: true,
          semPagamentoNosDoisPeriodos: false,
        },
      ],
    },
    distribuicaoProventos: [],
    regimeMetrics: [],
    ...overrides,
  } as unknown as RawData;
}

const props = {
  params: Promise.resolve({ portalSlug: "porciuncula-rj" }),
  searchParams: Promise.resolve({}),
};

describe("PessoalPage", () => {
  it("happy-path: renderiza cabeçalho e KPIs principais", async () => {
    loadPessoalDataMock.mockResolvedValue(makeRaw());

    const element = await PessoalPage(props);
    render(element);

    expect(
      screen.getByRole("heading", { level: 1, name: "Folha de pagamento" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Chefias ocupadas por concursados"),
    ).toBeInTheDocument();
  });

  it("ano fechado: legenda da soma dos proventos brutos no ano", async () => {
    loadPessoalDataMock.mockResolvedValue(makeRaw());
    render(await PessoalPage(props));
    expect(screen.getByTestId("pessoal-destaque")).toHaveTextContent(
      "Salários e vantagens pagos aos servidores no ano, antes dos descontos.",
    );
  });

  it("ano parcial: legenda inclui o período", async () => {
    loadPessoalDataMock.mockResolvedValue(
      makeRaw({
        context: {
          selectedYear: 2024,
          isCurrentYear: true,
          entidadesIds: undefined,
        },
      }),
    );
    render(await PessoalPage(props));
    expect(screen.getByTestId("pessoal-destaque")).toHaveTextContent(
      /Salários e vantagens pagos aos servidores no período \(.+\), antes dos descontos/,
    );
  });

  it("exibe o card de 13º salário quando decimo13 está disponível", async () => {
    loadPessoalDataMock.mockResolvedValue(makeRaw());

    const element = await PessoalPage(props);
    render(element);

    expect(
      screen.queryByText(/Sem dados de 13º salário/),
    ).not.toBeInTheDocument();
  });

  it("exibe mensagem de fallback quando decimo13 é null", async () => {
    loadPessoalDataMock.mockResolvedValue(makeRaw({ decimo13: null }));

    const element = await PessoalPage(props);
    render(element);

    expect(screen.getByText(/Sem dados de 13º salário/)).toBeInTheDocument();
  });

  it("mostra 'N/D' quando pctChefias é null", async () => {
    loadPessoalDataMock.mockResolvedValue(makeRaw({ pctChefias: null }));

    const element = await PessoalPage(props);
    render(element);

    expect(screen.getByText("N/D")).toBeInTheDocument();
  });

  it("renderiza a seção de quadro e folha por regime jurídico", async () => {
    loadPessoalDataMock.mockResolvedValue(
      makeRaw({
        regimeMetrics: [
          {
            categoriaRegime: "efetivo_concurso",
            categoriaRegimeRotulo: "Concursados (Efetivos)",
            totalProfissionais: 150,
            totalProventos: 600000,
            proventoMedio: 4000,
            percentualProfissionais: 100,
            percentualFolha: 100,
          },
        ],
      }),
    );

    const element = await PessoalPage(props);
    const { container } = render(element);

    // Âncora de saída do Radar (`/pessoal#regime`).
    expect(container.querySelector("section#regime")).toBeInTheDocument();

    expect(
      screen.getByRole("heading", {
        name: "Quantos servidores a Prefeitura tem e de que tipo?",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Concursados (Efetivos)" }),
    ).toBeInTheDocument();
    const csv = screen.getByRole("button", {
      name: /Baixar servidores por tipo de vínculo de 2024/,
    });
    expect(csv.closest("[data-testid='card-rodape']")).toHaveClass("flex-col");
  });

  it("promove o gasto com pessoal (LRF) ao lado do total pago, com barra em faixas de alerta e prudencial", async () => {
    loadPessoalDataMock.mockResolvedValue(
      makeRaw({
        folhaData: [
          {
            ano: 2024,
            totalFolha: 1000,
            totalPago: 900,
            receitaCorrenteLiquida: 2000,
            percentualFolha: 40,
            rgf: rgfDe(47.16, "normal"),
            rgfAnoAnteriorMesmoPeriodo: null,
            limitesLrf: { maximo: 54, prudencial: 51.3, alerta: 48.6 },
          },
        ],
      }),
    );
    render(await PessoalPage(props));

    const destaque = screen.getByTestId("pessoal-lrf-destaque");
    expect(destaque).toHaveTextContent("Gasto com pessoal sobre a receita");
    expect(destaque).toHaveTextContent(/A Prefeitura respeitou o limite/);
    expect(destaque.querySelector(".stat-value-lg")?.textContent).toBe(
      "47,16%",
    );
    expect(destaque).toHaveTextContent("Teto: 54%");
    expect(destaque).toHaveTextContent("Alerta: a partir de 48,6%");
    expect(destaque).toHaveTextContent("Prudencial: a partir de 51,3%");
    expect(destaque).toHaveTextContent("3º quadrimestre de 2024");
    expect(destaque).toHaveTextContent("Dentro dos limites da lei.");
    expect(screen.getByTestId("pessoal-lrf-detalhes")).toHaveTextContent(
      "Ver detalhes",
    );
    // Os valores do limite ficam à vista; "Ver detalhes" guarda só a nota técnica.
    const valores = screen.getByTestId("pessoal-lrf-valores");
    expect(valores).toHaveTextContent("Gasto com pessoal em 12 meses");
    expect(valores).toHaveTextContent("Receita-base do limite");
    expect(screen.getByTestId("pessoal-lrf-detalhes").contains(valores)).toBe(
      false,
    );
    const barra = screen.getByRole("meter", {
      name: "Gasto com pessoal sobre a receita",
    });
    expect(barra.getAttribute("aria-valuenow")).toBe("47.16");
  });

  it("sem RGF publicado mostra estimativa rotulada, sem barra de limites e sem veredito", async () => {
    loadPessoalDataMock.mockResolvedValue(
      makeRaw({
        context: {
          selectedYear: 2024,
          isCurrentYear: true,
          entidadesIds: undefined,
        },
        folhaData: [
          {
            ano: 2024,
            totalFolha: 1000,
            totalPago: 900,
            receitaCorrenteLiquida: 2000,
            percentualFolha: 52,
            rgf: null,
            rgfAnoAnteriorMesmoPeriodo: null,
            limitesLrf: { maximo: 54, prudencial: 51.3, alerta: 48.6 },
          },
        ],
      }),
    );
    render(await PessoalPage(props));

    const destaque = screen.getByTestId("pessoal-lrf-destaque");
    expect(destaque).toHaveTextContent(
      "Gasto com pessoal sobre a receita (estimativa)",
    );
    expect(destaque).toHaveTextContent("Estimativa do portal");
    expect(destaque).not.toHaveTextContent("Teto:");
    expect(destaque).not.toHaveTextContent("Acima do");
    expect(destaque).not.toHaveTextContent("Dentro dos limites");
    expect(screen.queryByRole("meter")).not.toBeInTheDocument();
    expect(
      screen.queryByTestId("pessoal-lrf-detalhes"),
    ).not.toBeInTheDocument();
  });

  it("com órgão filtrado não desenha a barra de limites", async () => {
    loadPessoalDataMock.mockResolvedValue(
      makeRaw({
        context: {
          selectedYear: 2024,
          isCurrentYear: false,
          entidadesIds: ["1"],
        },
        folhaData: [
          {
            ano: 2024,
            totalFolha: 1000,
            totalPago: 900,
            receitaCorrenteLiquida: 2000,
            percentualFolha: 20,
            rgf: rgfDe(50, "normal"),
            limitesLrf: { maximo: 54, prudencial: 51.3, alerta: 48.6 },
          },
        ],
      }),
    );
    render(await PessoalPage(props));

    expect(screen.getByTestId("pessoal-lrf-destaque")).toBeInTheDocument();
    expect(screen.queryByRole("meter")).not.toBeInTheDocument();
  });

  it("renderiza indicadores de tendência YoY nos KPICards quando há histórico do ano anterior", async () => {
    loadPessoalDataMock.mockResolvedValue(
      makeRaw({
        context: { selectedYear: 2024, isCurrentYear: false },
        folhaData: [
          {
            ano: 2024,
            totalFolha: 1100,
            totalPago: 1000,
            receitaCorrenteLiquida: 2000,
            percentualFolha: 55,
            rgf: rgfDe(55, "excedido"),
            rgfAnoAnteriorMesmoPeriodo: rgfDe(50, "alerta"),
          },
          {
            ano: 2023,
            totalFolha: 1000,
            totalPago: 900,
            receitaCorrenteLiquida: 2000,
            percentualFolha: 50,
          },
        ],
        pctChefias: 70,
        prevPctChefias: 60,
      }),
    );

    const element = await PessoalPage(props);
    render(element);

    expect(
      screen.getByText("+5 p.p. vs 3º quadrimestre de 2023"),
    ).toBeInTheDocument();
    expect(screen.getByText("+10 p.p. vs 2023")).toBeInTheDocument();
    expect(screen.getByText("+10% vs 2023")).toBeInTheDocument();
  });

  it("o primeiro h2 é a pergunta do limite, no tempo certo do ano", async () => {
    const comRgf = (isCurrentYear: boolean) =>
      makeRaw({
        context: { selectedYear: 2024, isCurrentYear, entidadesIds: undefined },
        folhaData: [
          {
            ano: 2024,
            totalFolha: 1000,
            totalPago: 900,
            receitaCorrenteLiquida: 2000,
            percentualFolha: 40,
            rgf: rgfDe(47.16, "normal"),
            rgfAnoAnteriorMesmoPeriodo: null,
            limitesLrf: { maximo: 54, prudencial: 51.3, alerta: 48.6 },
          },
        ],
      });
    loadPessoalDataMock.mockResolvedValue(comRgf(true));
    const { unmount } = render(await PessoalPage(props));
    expect(screen.getAllByRole("heading", { level: 2 })[0]).toHaveTextContent(
      "A Prefeitura respeita o limite de gasto com pessoal?",
    );
    unmount();
    loadPessoalDataMock.mockResolvedValue(comRgf(false));
    render(await PessoalPage(props));
    expect(screen.getAllByRole("heading", { level: 2 })[0]).toHaveTextContent(
      "A Prefeitura respeitou o limite de gasto com pessoal em 2024?",
    );
  });

  it.each([
    ["número oficial", {}],
    ["período a conferir", { dadoAConferir: true }],
    ["período oculto", { ocultoPorAnoAnterior: true }],
  ])(
    "paridade com o card da home: a manchete é idêntica (%s)",
    async (_, parcial) => {
      const rgf = { ...rgfDe(53.87, "alerta"), ...parcial };
      loadPessoalDataMock.mockResolvedValue(
        makeRaw({
          folhaData: [
            {
              ano: 2024,
              totalFolha: 1000,
              totalPago: 900,
              receitaCorrenteLiquida: 2000,
              percentualFolha: 40,
              rgf,
              rgfAnoAnteriorMesmoPeriodo: null,
              limitesLrf: { maximo: 54, prudencial: 51.3, alerta: 48.6 },
            },
          ],
        }),
      );
      render(await PessoalPage(props));
      const mancheteDaPagina = screen
        .getByTestId("pessoal-lrf-destaque")
        .querySelector(".stat-value-lg")?.textContent;
      const cardDaHome = buildSituacaoCidadeCards({
        vereditos: [],
        ano: 2024,
        isCurrentYear: false,
        lrfPessoal: { ...rgf, ano: 2024, limites: null } as never,
        lrfDetailUrl: "/p/pessoal",
      } as never).find((c) => c.area === "lrf");
      expect(mancheteDaPagina).toBe(cardDaHome?.manchete);
    },
  );

  it("com órgão filtrado a pergunta é a do órgão e não há barra de limites", async () => {
    loadPessoalDataMock.mockResolvedValue(
      makeRaw({
        context: {
          selectedYear: 2024,
          isCurrentYear: false,
          entidadesIds: ["1"],
        },
      }),
    );
    render(await PessoalPage(props));
    expect(screen.getAllByRole("heading", { level: 2 })[0]).toHaveTextContent(
      "Quanto a folha deste órgão pesa na receita do município?",
    );
    expect(screen.queryByRole("meter")).not.toBeInTheDocument();
  });

  it("'Para fiscalizar' traz proventos e vínculos recolhidos; sem conteúdo, não aparece", async () => {
    loadPessoalDataMock.mockResolvedValue(makeRaw());
    const { unmount } = render(await PessoalPage(props));
    expect(document.getElementById("para-fiscalizar")).toBeNull();
    unmount();

    loadPessoalDataMock.mockResolvedValue(
      makeRaw({
        distribuicaoProventos: [
          { faixa: "Até R$ 2 mil", min: 0, max: 2000, count: 30 },
          { faixa: "R$ 2 a 4 mil", min: 2000, max: 4000, count: 20 },
        ],
        totalDivergencias: 2,
        servidoresDivergentes: [
          {
            matricula: "1",
            cargo: "Assessor",
            orgaoNome: "Gabinete",
            categoriaRegime: "comissionado",
            categoriaFuncional: "Comissionado",
            vinculo: "Estatutário",
            formaProvimento: "Nomeação",
            proventos: 1000,
          },
        ],
      }),
    );
    render(await PessoalPage(props));
    const zona = document.getElementById("para-fiscalizar");
    expect(zona).not.toBeNull();
    expect(zona).toHaveTextContent("Quanto ganham os servidores, por faixa?");
    expect(zona).toHaveTextContent("50 servidores, em 2 faixas de proventos");
    expect(zona).toHaveTextContent(
      "Quais servidores têm o vínculo reclassificado?",
    );
    expect(zona).toHaveTextContent("2 servidores, com busca e planilha");
    expect(document.getElementById("vinculos-reclassificados")).not.toBeNull();
  });

  it("sem vínculos reclassificados o item da zona não aparece", async () => {
    loadPessoalDataMock.mockResolvedValue(
      makeRaw({
        distribuicaoProventos: [
          { faixa: "Até R$ 2 mil", min: 0, max: 2000, count: 30 },
        ],
        totalDivergencias: 0,
      }),
    );
    render(await PessoalPage(props));
    expect(document.getElementById("vinculos-reclassificados")).toBeNull();
    expect(document.getElementById("proventos-por-faixa")).not.toBeNull();
  });
});
