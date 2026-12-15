import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { loadOrcamentoData } from "./loader";

// Sem banco nos testes de página: nenhuma cidade fica sem provedor municipal.
vi.mock("@transparencia/db", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@transparencia/db")>()),
  getPortalConfig: vi.fn().mockResolvedValue(null),
}));

type RawData = Awaited<ReturnType<typeof loadOrcamentoData>>;

const { loadOrcamentoDataMock } = vi.hoisted(() => ({
  loadOrcamentoDataMock: vi.fn(),
}));

vi.mock("./loader", () => ({
  loadOrcamentoData: loadOrcamentoDataMock,
}));

const { default: OrcamentoPage } = await import("./page");

function makeRaw(overrides: Record<string, unknown> = {}): RawData {
  return {
    portalSlug: "porciuncula-rj",
    context: {
      selectedYear: 2024,
      isCurrentYear: false,
      entidadesIds: undefined,
    },
    items: [],
    funcionalData: [],
    summary: {
      totalDotacao: 1000,
      totalEmpenhado: 800,
      totalLiquidado: 700,
      totalPago: 600,
      taxaExecucao: 80,
    },
    execucaoAnoAnterior: {
      anoAnterior: 2023,
      percentualPago: null,
    },
    restosPagosNoAno: 0,
    frescorFontes: [],
    ...overrides,
  } as unknown as RawData;
}

const props = {
  params: Promise.resolve({ portalSlug: "porciuncula-rj" }),
  searchParams: Promise.resolve({}),
};

describe("OrcamentoPage", () => {
  it("happy-path: renderiza cabeçalho e KPIs de execução", async () => {
    loadOrcamentoDataMock.mockResolvedValue(makeRaw());

    const element = await OrcamentoPage(props);
    render(element);

    expect(
      screen.getByRole("heading", { level: 1, name: "Execução do orçamento" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Reservado (empenhado)")).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 2 })[0]).toHaveTextContent(
      "Quanto do orçamento a Prefeitura já pagou em 2024?",
    );
  });

  it("ano em andamento: pergunta no presente e aviso de acúmulo", async () => {
    loadOrcamentoDataMock.mockResolvedValue(
      makeRaw({
        context: {
          selectedYear: 2026,
          isCurrentYear: true,
          entidadesIds: undefined,
        },
      }),
    );

    render(await OrcamentoPage(props));

    expect(screen.getAllByRole("heading", { level: 2 })[0]).toHaveTextContent(
      "Quanto do orçamento a Prefeitura já pagou?",
    );
    expect(screen.getByTestId("orcamento-destaque")).toHaveTextContent(
      "se acumulam até dezembro",
    );
  });

  it("pago acima do autorizado: percentual com 1 casa", async () => {
    loadOrcamentoDataMock.mockResolvedValue(
      makeRaw({
        summary: {
          totalDotacao: 1000,
          totalEmpenhado: 1000,
          totalLiquidado: 1000,
          totalPago: 1013,
          taxaExecucao: 100,
        },
      }),
    );

    render(await OrcamentoPage(props));

    expect(screen.getByTestId("orcamento-destaque")).toHaveTextContent(
      "101,3%",
    );
  });

  it("a tabela de órgãos fica em 'Para fiscalizar', recolhida, com a contagem", async () => {
    loadOrcamentoDataMock.mockResolvedValue(
      makeRaw({
        items: [
          {
            ano: 2024,
            empresa: "1",
            codigo: "1",
            descricao: "Secretaria de Saúde",
            empenhado: 10,
            liquidado: 9,
            pago: 8,
            dotacaoAtualizada: 20,
            taxaExecucao: 50,
            percentualPago: 40,
            alerta: "normal",
          },
        ],
      }),
    );

    const { container } = render(await OrcamentoPage(props));

    const secao = container.querySelector("#para-fiscalizar");
    expect(secao).not.toBeNull();
    const orgaos = container.querySelector("#execucao-por-orgao");
    expect(secao?.contains(orgaos)).toBe(true);
    expect(orgaos).toHaveTextContent("1 órgão");
  });

  it("destaca o percentual do orçamento já pago", async () => {
    loadOrcamentoDataMock.mockResolvedValue(makeRaw());

    const element = await OrcamentoPage(props);
    render(element);

    expect(screen.getByTestId("orcamento-destaque")).toHaveTextContent("60,0%");
    expect(
      screen.queryByTestId("orcamento-ano-anterior"),
    ).not.toBeInTheDocument();
  });

  it("mostra traço e explicação quando não há orçamento autorizado", async () => {
    loadOrcamentoDataMock.mockResolvedValue(
      makeRaw({
        summary: {
          totalDotacao: 0,
          totalEmpenhado: 0,
          totalLiquidado: 0,
          totalPago: 0,
          taxaExecucao: 0,
        },
      }),
    );

    const element = await OrcamentoPage(props);
    render(element);

    const destaque = screen.getByTestId("orcamento-destaque");
    expect(destaque).toHaveTextContent("—");
    expect(destaque).toHaveTextContent(
      "Ainda não há orçamento autorizado registrado para 2024.",
    );
    expect(destaque).not.toHaveTextContent("0%");
  });

  it("compara com o ano anterior inteiro quando há dado", async () => {
    loadOrcamentoDataMock.mockResolvedValue(
      makeRaw({
        execucaoAnoAnterior: { anoAnterior: 2023, percentualPago: 85 },
      }),
    );

    const element = await OrcamentoPage(props);
    render(element);

    expect(screen.getByTestId("orcamento-ano-anterior")).toHaveTextContent(
      "Em 2023, o ano inteiro terminou com 85,0% pago.",
    );
  });

  it("mostra o pago de anos anteriores à parte quando há restos a pagar pagos", async () => {
    loadOrcamentoDataMock.mockResolvedValue(
      makeRaw({ restosPagosNoAno: 15_440_000 }),
    );

    const element = await OrcamentoPage(props);
    render(element);

    expect(screen.getByTestId("orcamento-restos-pagos")).toHaveTextContent(
      "contas de anos anteriores (restos a pagar)",
    );
  });

  it("não mostra o aviso de restos a pagar quando não houve pagamento", async () => {
    loadOrcamentoDataMock.mockResolvedValue(makeRaw());

    const element = await OrcamentoPage(props);
    render(element);

    expect(screen.queryByTestId("orcamento-restos-pagos")).toBeNull();
  });

  it("esconde a seção 'por função' quando não há dados funcionais", async () => {
    loadOrcamentoDataMock.mockResolvedValue(makeRaw({ funcionalData: [] }));

    const element = await OrcamentoPage(props);
    render(element);

    expect(
      screen.queryByText("Em que áreas a Prefeitura mais pagou?"),
    ).not.toBeInTheDocument();
  });

  it("exibe a seção 'por função' quando há dados funcionais", async () => {
    loadOrcamentoDataMock.mockResolvedValue(
      makeRaw({
        funcionalData: [{ funcaoNome: "Saúde", empenhado: 100, pago: 90 }],
      }),
    );

    const element = await OrcamentoPage(props);
    render(element);

    expect(
      screen.getByText("Em que áreas a Prefeitura mais pagou?"),
    ).toBeInTheDocument();
  });

  it("renderiza a seção de disponibilidade financeira em caixa por entidade na página de orçamento", async () => {
    loadOrcamentoDataMock.mockResolvedValue(
      makeRaw({
        posicaoFinanceira: {
          portalSlug: "porciuncula-rj",
          ano: 2024,
          mesMaisRecente: 12,
          dataHomologacao: "2024-12-31",
          totalCaixaGeral: 11200000,
          totalOficial: 11200000,
          statusReconciliacao: "confere",
          fonteTotal: "siconfi",
          periodoReferencia: { ano: 2024, mes: 12 },
          detalhamentoConfiavel: true,
          totalRecursosLivres: 5000000,
          totalRecursosVinculados: 6200000,
          totalCaixaPrevidencia: 8000000,
          totalRecursosPrevidencia: 8000000,
          entidades: [
            {
              poderOrgao: "Executivo",
              entidadeNome: "Prefeitura Municipal",
              cnpj: "29.138.342/0001-30",
              empresaId: "1",
              grupoDestinacao: "livre",
              saldoCaixaBancos: 6200000,
              saldoRecursosLivres: 5000000,
              saldoRecursosVinculados: 1200000,
              mesReferencia: 12,
              dataReferencia: "2024-12-31",
            },
            {
              poderOrgao: "Executivo",
              entidadeNome: "Fundo Municipal de Saúde",
              cnpj: "11.222.333/0001-44",
              empresaId: "2",
              grupoDestinacao: "saude",
              saldoCaixaBancos: 5000000,
              saldoRecursosLivres: 0,
              saldoRecursosVinculados: 5000000,
              mesReferencia: 12,
              dataReferencia: "2024-12-31",
            },
          ],
          previdencia: [
            {
              poderOrgao: "10132",
              entidadeNome: "CAPREM",
              cnpj: "33.444.555/0001-66",
              empresaId: "4",
              grupoDestinacao: "previdencia",
              saldoCaixaBancos: 8000000,
              saldoRecursosLivres: 0,
              saldoRecursosVinculados: 8000000,
              mesReferencia: 12,
              dataReferencia: "2024-12-31",
            },
          ],
        },
      }),
    );

    const element = await OrcamentoPage(props);
    const { container } = render(element);

    // Âncora de saída do Radar (`/orcamento#disponibilidade-caixa`).
    expect(
      container.querySelector("#disponibilidade-caixa"),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", {
        name: /quanto dinheiro a prefeitura tem em caixa e nos bancos/i,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("Prefeitura Municipal")).toBeInTheDocument();
    expect(screen.getByText("Fundo Municipal de Saúde")).toBeInTheDocument();
    expect(screen.queryByText("CAPREM")).not.toBeInTheDocument();
  });

  it("renderiza o aviso pedagógico de visão consolidada quando filtro de entidades está ativo", async () => {
    loadOrcamentoDataMock.mockResolvedValue(
      makeRaw({
        context: {
          selectedYear: 2024,
          isCurrentYear: false,
          entidadesIds: ["1"],
        },
        posicaoFinanceira: {
          portalSlug: "porciuncula-rj",
          ano: 2024,
          mesMaisRecente: 12,
          dataHomologacao: "2024-12-31",
          totalCaixaGeral: 11200000,
          totalOficial: 11200000,
          statusReconciliacao: "confere",
          fonteTotal: "siconfi",
          periodoReferencia: { ano: 2024, mes: 12 },
          detalhamentoConfiavel: true,
          totalRecursosLivres: 5000000,
          totalRecursosVinculados: 6200000,
          totalCaixaPrevidencia: 8000000,
          totalRecursosPrevidencia: 8000000,
          entidades: [
            {
              poderOrgao: "Executivo",
              entidadeNome: "Prefeitura Municipal",
              cnpj: "29.138.342/0001-30",
              empresaId: "1",
              grupoDestinacao: "livre",
              saldoCaixaBancos: 6200000,
              saldoRecursosLivres: 5000000,
              saldoRecursosVinculados: 1200000,
              mesReferencia: 12,
              dataReferencia: "2024-12-31",
            },
          ],
          previdencia: [],
        },
      }),
    );

    const element = await OrcamentoPage(props);
    render(element);

    expect(
      screen.getByText(/Este saldo é do município todo/i),
    ).toBeInTheDocument();
    const csv = screen.getByRole("button", {
      name: /Baixar o caixa por entidade de 2024/,
    });
    expect(csv.closest("[data-testid='card-rodape']")).toHaveClass("flex-col");
  });

  it("renderiza a seção de evolução mensal e queima de caixa quando evolucaoMensal for fornecido", async () => {
    loadOrcamentoDataMock.mockResolvedValue(
      makeRaw({
        posicaoFinanceira: {
          portalSlug: "porciuncula-rj",
          ano: 2024,
          mesMaisRecente: 12,
          dataHomologacao: "2024-12-31",
          totalCaixaGeral: 5000000,
          totalOficial: 5000000,
          statusReconciliacao: "confere",
          fonteTotal: "siconfi",
          periodoReferencia: { ano: 2024, mes: 12 },
          detalhamentoConfiavel: true,
          totalRecursosLivres: 3000000,
          totalRecursosVinculados: 2000000,
          totalCaixaPrevidencia: 0,
          totalRecursosPrevidencia: 0,
          entidades: [
            {
              poderOrgao: "Executivo",
              entidadeNome: "Prefeitura Municipal",
              cnpj: "29.138.342/0001-30",
              empresaId: "1",
              grupoDestinacao: "livre",
              saldoCaixaBancos: 5000000,
              saldoRecursosLivres: 3000000,
              saldoRecursosVinculados: 2000000,
              mesReferencia: 12,
              dataReferencia: "2024-12-31",
            },
          ],
          previdencia: [],
        },
        evolucaoMensal: {
          portalSlug: "porciuncula-rj",
          ano: 2024,
          pontos: [
            {
              mesReferencia: 1,
              mesNome: "Janeiro",
              mesAbreviado: "Jan",
              saldoCaixaBancos: 10000000,
              saldoRecursosLivres: 8000000,
              saldoRecursosVinculados: 2000000,
            },
            {
              mesReferencia: 12,
              mesNome: "Dezembro",
              mesAbreviado: "Dez",
              saldoCaixaBancos: 5000000,
              saldoRecursosLivres: 3000000,
              saldoRecursosVinculados: 2000000,
            },
          ],
          mediaRecursosLivres: 5500000,
          minRecursosLivres: 3000000,
          mesMinRecursosLivres: 12,
          maxRecursosLivres: 8000000,
          mesMaxRecursosLivres: 1,
          variacaoIntraAnualLivresPct: -62.5,
          queimaPicoRecursosLivres: 5000000,
        },
      }),
    );

    const element = await OrcamentoPage(props);
    render(element);

    expect(
      screen.getByText("Como o caixa mudou mês a mês"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Média mensal dos recursos livres"),
    ).toBeInTheDocument();
    expect(screen.getByText("Menor saldo do ano")).toBeInTheDocument();
    expect(screen.getByText("Queda desde o maior saldo")).toBeInTheDocument();
  });

  it("mostra a dívida em #divida quando o RGF do ano existe e não mostra sem ele", async () => {
    const divida = {
      ano: 2024,
      periodo: 2,
      periodicidade: "quadrimestral",
      origemAnexo: "divida_consolidada",
      dividaConsolidada: 150_000_000,
      deducoesDividaConsolidada: 90_000_000,
      dividaConsolidadaLiquida: 60_000_000,
      limiteDividaReais: 120_000_000,
      limitePercentualReceita: 120,
      alertaPercentualDoLimite: 90,
      percentualDoLimite: 50,
      statusDivida: "abaixo_do_alerta",
      baseLegalLimite: null,
    };
    loadOrcamentoDataMock.mockResolvedValue(
      makeRaw({
        lrfDivida: { ano: 2024, rgf: divida, baseLegalLimite: null },
      }),
    );
    const { container } = render(await OrcamentoPage(props));

    expect(
      screen.getByRole("heading", {
        name: "A Prefeitura deve mais do que tem?",
      }),
    ).toBeInTheDocument();
    expect(container.querySelector("#divida")).toContainElement(
      screen.getByTestId("divida-manchete"),
    );
  });

  it("sem RGF da dívida no ano, a seção não aparece", async () => {
    loadOrcamentoDataMock.mockResolvedValue(makeRaw());
    const { container } = render(await OrcamentoPage(props));

    expect(container.querySelector("#divida")).toBeNull();
    expect(screen.queryByTestId("secao-divida")).not.toBeInTheDocument();
  });
});
