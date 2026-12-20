import { render, screen, within } from "@testing-library/react";
import { withNuqsTestingAdapter } from "nuqs/adapters/testing";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeCompra, makePncp, makeTce } from "./fixtures-tce";

const { semProvedorMock, loadTceMock, loadLicitacoesMock } = vi.hoisted(() => ({
  semProvedorMock: vi.fn(),
  loadTceMock: vi.fn(),
  loadLicitacoesMock: vi.fn(),
}));

vi.mock("@/components/secao-indisponivel", () => ({
  cidadeSemProvedorMunicipal: semProvedorMock,
  SecaoIndisponivel: () => <p>pagina neutra</p>,
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("./loader-tce", () => ({ loadContratosTceData: loadTceMock }));
vi.mock("./loader", () => ({ loadLicitacoesData: loadLicitacoesMock }));

const { default: LicitacoesPage } = await import("./page");

const props = {
  params: Promise.resolve({ portalSlug: "cidade" }),
  searchParams: Promise.resolve({}),
};

describe("LicitacoesPage sem provedor municipal", () => {
  beforeEach(() => {
    semProvedorMock.mockReset();
    loadTceMock.mockReset();
    loadLicitacoesMock.mockReset();
  });

  const comCompras = (extra = {}) => ({
    portalSlug: "cidade",
    selectedYear: 2031,
    isCurrentYear: false,
    comprasAnoAnterior: 40,
    maioresCompras: [
      makeCompra({ numeroControlePncp: "b", valorEstimado: 30 }),
      makeCompra({ numeroControlePncp: "a", valorEstimado: 10 }),
    ],
    tce: makeTce(),
    pncp: makePncp({
      compras: [
        makeCompra({ numeroControlePncp: "a", valorEstimado: 10 }),
        makeCompra({ numeroControlePncp: "b", valorEstimado: 30 }),
      ],
      totais: { quantidadeCompras: 2, valorEstimado: 40, valorHomologado: 0 },
      coberturaCompras: "somente_comprasgov",
      avisoCoberturaCompras: "Lista pode estar incompleta.",
    }),
    ...extra,
  });
  const desenhar = async (searchParams = {}) =>
    render(await LicitacoesPage(props), {
      wrapper: withNuqsTestingAdapter({ searchParams }),
    });

  it("cidade sem provedor: cabeçalho, uma Resposta, maiores, contratos e 'Para fiscalizar' recolhido no fim, nessa ordem", async () => {
    semProvedorMock.mockResolvedValue(true);
    loadTceMock.mockResolvedValue(comCompras());
    const { container } = await desenhar();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(
      screen.getByRole("heading", { name: "Licitações e contratos" }),
    ).toBeInTheDocument();
    expect(container.querySelectorAll(".stat-value-lg")).toHaveLength(1);
    const resposta = screen.getByTestId("compras-resposta");
    expect(
      within(resposta).getByText(
        "Quantas compras a Prefeitura publicou em 2031?",
      ),
    ).toBeInTheDocument();
    expect(within(resposta).getByText("Em 2030 foram 40.")).toBeInTheDocument();
    // O aviso de cobertura abaixo da Resposta basta; a nota curta não o repete.
    expect(
      within(resposta).queryByText(/Só aparecem compras publicadas/),
    ).toBeNull();
    expect(screen.getByTestId("aviso-somente-comprasgov")).toBeInTheDocument();
    expect(screen.getAllByTestId("compra-linha")).toHaveLength(2);
    // Sem tabela no corpo: a tabela vive só em "Para fiscalizar".
    const fiscalizar = container.querySelector(
      "#para-fiscalizar",
    ) as HTMLElement;
    expect(within(fiscalizar).getAllByRole("table").length).toBe(1);
    expect(
      within(screen.getByTestId("compras-resposta")).queryByRole("table"),
    ).toBeNull();
    expect(
      within(
        container.querySelector("#maiores-compras") as HTMLElement,
      ).queryByRole("table"),
    ).toBeNull();
    const ordem = [
      "compras-resposta",
      "maiores-compras",
      "para-fiscalizar",
    ].map((id) => {
      const el =
        id === "compras-resposta"
          ? resposta
          : container.querySelector(`#${id}`);
      return el as Node;
    });
    expect(
      ordem[0].compareDocumentPosition(ordem[1]) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      ordem[1].compareDocumentPosition(ordem[2]) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(container.textContent).not.toMatch(/\(PNCP\)/);
    expect(loadLicitacoesMock).not.toHaveBeenCalled();
  });

  it("sem aviso de cobertura da fonte, a nota curta diz que só entra o ComprasGov", async () => {
    semProvedorMock.mockResolvedValue(true);
    loadTceMock.mockResolvedValue(
      comCompras({
        pncp: makePncp({
          compras: [makeCompra()],
          totais: {
            quantidadeCompras: 1,
            valorEstimado: 1,
            valorHomologado: 0,
          },
          coberturaCompras: "somente_comprasgov",
          avisoCoberturaCompras: null,
        }),
      }),
    );
    await desenhar();
    expect(
      within(screen.getByTestId("compras-resposta")).getByText(
        /Só aparecem compras publicadas no ComprasGov/,
      ),
    ).toBeInTheDocument();
  });

  it("consulta das maiores falhou: some a lista das maiores, a tabela completa continua", async () => {
    semProvedorMock.mockResolvedValue(true);
    loadTceMock.mockResolvedValue(comCompras({ maioresCompras: null }));
    const { container } = await desenhar();
    expect(container.querySelector("#maiores-compras")).toBeNull();
    expect(screen.queryByTestId("compra-linha")).toBeNull();
    expect(
      within(
        container.querySelector("#para-fiscalizar") as HTMLElement,
      ).getByRole("table"),
    ).toBeInTheDocument();
  });

  it("todas sem valor: o título diz 'mais recentes' e a lista qualifica o ComprasGov quando há valor", async () => {
    semProvedorMock.mockResolvedValue(true);
    loadTceMock.mockResolvedValue(
      comCompras({
        pncp: makePncp({
          compras: [makeCompra({ valorEstimado: null })],
          totais: {
            quantidadeCompras: 1,
            valorEstimado: 0,
            valorHomologado: 0,
          },
          coberturaCompras: "somente_comprasgov",
        }),
        maioresCompras: [],
      }),
    );
    await desenhar();
    expect(
      screen.getByRole("heading", {
        name: "Quais são as compras mais recentes do ano?",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("O valor não foi divulgado nestas compras."),
    ).toBeInTheDocument();
  });

  it("com valor em cidade só ComprasGov, a descrição diz 'entre as compras publicadas no ComprasGov'", async () => {
    semProvedorMock.mockResolvedValue(true);
    loadTceMock.mockResolvedValue(comCompras());
    await desenhar();
    expect(
      screen.getByText(/entre as compras publicadas no ComprasGov/),
    ).toBeInTheDocument();
  });

  it("?compra= inexistente em ano sem compras: mostra o aviso mesmo sem lista", async () => {
    semProvedorMock.mockResolvedValue(true);
    loadTceMock.mockResolvedValue(
      comCompras({ pncp: makePncp(), compraNaoEncontrada: true }),
    );
    await desenhar({ compra: "x" });
    expect(screen.getByText(/Compra não encontrada/)).toBeInTheDocument();
  });

  it("ano em andamento: a régua diz que o ano anterior é inteiro", async () => {
    semProvedorMock.mockResolvedValue(true);
    loadTceMock.mockResolvedValue(comCompras({ isCurrentYear: true }));
    await desenhar();
    expect(
      screen.getByText(
        /Em 2030, ano inteiro, foram 40\. 2031 ainda está em andamento/,
      ),
    ).toBeInTheDocument();
  });

  it("ano sem compras: '—', link para o último ano e sem lista nem 'Para fiscalizar'", async () => {
    semProvedorMock.mockResolvedValue(true);
    loadTceMock.mockResolvedValue(
      comCompras({ pncp: makePncp({ ultimoAnoComCompras: 2029 }) }),
    );
    const { container } = await desenhar();
    expect(
      within(screen.getByTestId("compras-resposta")).getByText("—"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /último ano com dado \(2029\)/ }),
    ).toBeInTheDocument();
    expect(container.querySelector("#para-fiscalizar")).toBeNull();
    expect(screen.queryByTestId("compra-linha")).toBeNull();
  });

  it("consulta de compras falha: mensagem de erro, sem Resposta nem 'Para fiscalizar'", async () => {
    semProvedorMock.mockResolvedValue(true);
    loadTceMock.mockResolvedValue(comCompras({ pncp: null }));
    const { container } = await desenhar();
    expect(
      screen.getByText("Não conseguimos carregar as compras agora."),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("compras-resposta")).toBeNull();
    expect(container.querySelector("#para-fiscalizar")).toBeNull();
  });

  it("?compra= abre o item recolhido da tabela e um único modal", async () => {
    semProvedorMock.mockResolvedValue(true);
    loadTceMock.mockResolvedValue(
      comCompras({
        compraEmDestaque: makeCompra({ numeroControlePncp: "z-40" }),
      }),
    );
    const { container } = await desenhar({ compra: "z-40" });
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    expect(
      container.querySelector("#todas-compras details, #todas-compras[open]"),
    ).not.toBeNull();
  });

  it("consulta do TCE falha: página neutra, sem 404", async () => {
    semProvedorMock.mockResolvedValue(true);
    loadTceMock.mockResolvedValue({
      portalSlug: "cidade",
      selectedYear: 2031,
      tce: null,
      pncp: null,
    });
    render(await LicitacoesPage(props));
    expect(screen.getByText("pagina neutra")).toBeInTheDocument();
  });

  it("cidade com provedor municipal: segue o fluxo atual, sem consultar o TCE", async () => {
    semProvedorMock.mockResolvedValue(false);
    loadLicitacoesMock.mockRejectedValue(new Error("fluxo atual"));
    await expect(LicitacoesPage(props)).rejects.toThrow("fluxo atual");
    expect(loadLicitacoesMock).toHaveBeenCalledOnce();
    expect(loadTceMock).not.toHaveBeenCalled();
  });
});
