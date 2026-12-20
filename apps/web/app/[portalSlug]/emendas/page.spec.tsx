import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { respostaEmendas } from "@/lib/situacao-cidade";
import { emendaComRecebido, makeEmendas, makeFavorecidos } from "./fixtures";

const { semProvedorMock, loadMock, redirectMock } = vi.hoisted(() => ({
  semProvedorMock: vi.fn(),
  loadMock: vi.fn(),
  redirectMock: vi.fn(() => {
    throw new Error("NEXT_REDIRECT");
  }),
}));

vi.mock("@/components/secao-indisponivel", () => ({
  cidadeSemProvedorMunicipal: semProvedorMock,
  SecaoIndisponivel: () => <p>pagina neutra</p>,
}));
vi.mock("next/navigation", () => ({ redirect: redirectMock }));
vi.mock("./loader", () => ({ loadEmendasFederaisData: loadMock }));

const { default: EmendasPage } = await import("./page");

const currentYear = new Date().getFullYear();

const props = {
  params: Promise.resolve({ portalSlug: "cidade" }),
  searchParams: Promise.resolve({}),
};

type Emendas = ReturnType<typeof makeEmendas>;

const loaderData = (
  emendas: Emendas | null,
  overrides: Record<string, unknown> = {},
  year = currentYear,
) => ({
  portalSlug: "cidade",
  selectedYear: year,
  emendas,
  favorecidos: makeFavorecidos(),
  isCurrentYear: year === currentYear,
  anoAnterior: null,
  seloFonte: null,
  resposta: emendas
    ? respostaEmendas({
        resumo: {
          ano: year,
          recebidoFavorecido: emendas.totais.recebidoFavorecido,
          pagoEmenda: emendas.totais.pagoEmenda,
          quantidadeEmendas: emendas.totais.quantidadeEmendas,
          quantidadeChegou: emendas.totais.quantidadeChegou,
        },
        anoAnterior: {
          ano: year - 1,
          recebidoFavorecido: 1_000_000,
          quantidadeChegou: 3,
        },
        isCurrentYear: year === currentYear,
      })
    : null,
  ...overrides,
});

describe("EmendasPage", () => {
  beforeEach(() => {
    semProvedorMock.mockReset();
    loadMock.mockReset();
    redirectMock.mockClear();
  });

  it("anatomia: um h1, uma Resposta com um stat-value-lg, Explicação e Para fiscalizar recolhido no fim", async () => {
    semProvedorMock.mockResolvedValue(false);
    loadMock.mockResolvedValue(loaderData(makeEmendas()));
    const { container } = render(await EmendasPage(props));
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(container.querySelectorAll(".stat-value-lg")).toHaveLength(1);
    expect(
      screen.getByRole("heading", {
        name: "Quanto dinheiro de emendas federais chegou à cidade?",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/em 1 emenda pagas em/)).toBeInTheDocument();
    expect(container.textContent).toMatch(/chegaram R\$/);
    const ids = Array.from(container.querySelectorAll("section[id]")).map(
      (secao) => secao.id,
    );
    expect(ids.indexOf("emendas-federais")).toBeLessThan(
      ids.indexOf("emendas-maiores"),
    );
    expect(ids.at(-1)).toBe("emendas-lista");
    expect(ids).toContain("para-fiscalizar");
    // Recolhida: a lista só abre pelo clique ou pelo hash.
    expect(
      container.querySelector("#emendas-lista details"),
    ).not.toHaveAttribute("open");
    expect(container.textContent).not.toMatch(/\(20\d\d–20\d\d\)/);
  });

  it("quando só parte das emendas recebeu, diz o critério da contagem; quando todas, texto simples", async () => {
    semProvedorMock.mockResolvedValue(false);
    // makeEmendas() tem 2 emendas, só 1 com dinheiro recebido.
    loadMock.mockResolvedValue(loaderData(makeEmendas()));
    const { container, unmount } = render(await EmendasPage(props));
    expect(container.textContent).toMatch(
      new RegExp(
        `Lista com 2 emendas \\(1 delas com dinheiro recebido em ${currentYear}\\)`,
      ),
    );
    unmount();
    loadMock.mockResolvedValue(
      loaderData(makeEmendas([emendaComRecebido, emendaComRecebido])),
    );
    const todas = render(await EmendasPage(props));
    expect(todas.container.textContent).toMatch(/Lista com 2 emendas, busca/);
    expect(todas.container.textContent).not.toMatch(/delas com dinheiro/);
  });

  it("autor da emenda fica visível nas maiores, sem ranking", async () => {
    semProvedorMock.mockResolvedValue(false);
    loadMock.mockResolvedValue(loaderData(makeEmendas()));
    render(await EmendasPage(props));
    const linha = screen.getByTestId("emenda-maior-linha");
    expect(linha.textContent).toMatch(/Autor da emenda: Marcos Soares/);
    expect(screen.queryByText(/quem mais/i)).toBeNull();
  });

  it("pago da União só em texto, sem número grande nem soma", async () => {
    semProvedorMock.mockResolvedValue(false);
    loadMock.mockResolvedValue(loaderData(makeEmendas()));
    render(await EmendasPage(props));
    expect(
      screen.getByRole("heading", {
        name: "O que a União registra como pago?",
      }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("emendas-pago-uniao").textContent).toMatch(
      /outro critério e não se soma/,
    );
  });

  it("pago da União zero: diz que ainda não registrou, sem R$ 0", async () => {
    semProvedorMock.mockResolvedValue(false);
    loadMock.mockResolvedValue(
      loaderData(makeEmendas([{ ...emendaComRecebido, pagoEmenda: 0 }])),
    );
    render(await EmendasPage(props));
    const bloco = screen.getByTestId("emendas-pago-uniao");
    expect(bloco.textContent).toMatch(/ainda não registrou pagamento/);
    expect(bloco.textContent).not.toMatch(/R\$\s?0/);
  });

  it("ano em andamento: eyebrow parcial e régua do ano anterior inteiro", async () => {
    semProvedorMock.mockResolvedValue(false);
    loadMock.mockResolvedValue(loaderData(makeEmendas()));
    const { container } = render(await EmendasPage(props));
    expect(container.textContent).toMatch(`Exercício ${currentYear}`);
    expect(container.textContent).toMatch(/o ano inteiro/);
  });

  it("ano fechado, outro estado e histórico de 2017 a 2027: sem ano fixo no título", async () => {
    semProvedorMock.mockResolvedValue(false);
    const emendas = {
      ...makeEmendas(),
      periodo: { anoMin: 2017, anoMax: 2027 },
    };
    loadMock.mockResolvedValue(loaderData(emendas, {}, 2027));
    const { container } = render(
      await EmendasPage({
        ...props,
        searchParams: Promise.resolve({ ano: "2027" }),
      }),
    );
    expect(loadMock).toHaveBeenCalledWith("cidade", 2027, {
      isCurrentYear: false,
    });
    expect(container.textContent).toMatch(/Exercício 2027/);
    expect(container.textContent).not.toMatch(/2017/);
  });

  it("aviso de conferência vira nota da Resposta", async () => {
    semProvedorMock.mockResolvedValue(false);
    loadMock.mockResolvedValue(loaderData(makeEmendas()));
    render(await EmendasPage(props));
    expect(
      screen.getAllByText(/não conseguiu comparar estes valores/),
    ).toHaveLength(1);
  });

  it("cidade sem provedor: o lede diz que os dados vêm da União", async () => {
    semProvedorMock.mockResolvedValue(true);
    loadMock.mockResolvedValue(loaderData(makeEmendas()));
    const { container } = render(await EmendasPage(props));
    expect(container.textContent).toMatch(
      /ainda não tem o portal da Prefeitura/,
    );
  });

  it("mostra a data do arquivo em dd/mm/aaaa e a fonte com link oficial", async () => {
    semProvedorMock.mockResolvedValue(false);
    loadMock.mockResolvedValue(loaderData(makeEmendas()));
    const { container } = render(await EmendasPage(props));
    expect(container.textContent).toMatch(/dados até 01\/04\/2031/);
    const fonte = screen.getAllByRole("link", {
      name: /Portal da Transparência/,
    })[0];
    expect(fonte).toHaveAttribute("target", "_blank");
    expect(container.textContent).not.toMatch(/\d{4}-\d{2}-\d{2}/);
  });

  it("cidade sem nenhuma emenda federal: redireciona para a página da cidade", async () => {
    semProvedorMock.mockResolvedValue(false);
    loadMock.mockResolvedValue(loaderData(makeEmendas([])));
    await expect(EmendasPage(props)).rejects.toThrow("NEXT_REDIRECT");
    expect(redirectMock).toHaveBeenCalledWith("/cidade");
  });

  it("ano sem pagamento: traço e a frase do ano, sem blocos vazios nem Para fiscalizar", async () => {
    semProvedorMock.mockResolvedValue(false);
    loadMock
      .mockResolvedValueOnce(loaderData(makeEmendas([]), {}, 2024))
      .mockResolvedValueOnce(loaderData(makeEmendas(), { resposta: null }));
    const { container } = render(await EmendasPage(props));
    expect(
      screen.getByText(/Nenhuma emenda federal foi paga à cidade em 2024/),
    ).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/R\$\s*0,00/);
    expect(container.querySelector("#para-fiscalizar")).toBeNull();
    expect(container.querySelector("#emendas-maiores")).toBeNull();
  });

  it("consulta principal falha: página neutra, sem 404", async () => {
    semProvedorMock.mockResolvedValue(false);
    loadMock.mockResolvedValue(loaderData(null));
    render(await EmendasPage(props));
    expect(screen.getByText("pagina neutra")).toBeInTheDocument();
  });

  it("nada recebido pela Prefeitura: traço com a causa, sem R$ 0 e sem maiores", async () => {
    semProvedorMock.mockResolvedValue(false);
    loadMock.mockResolvedValue(
      loaderData(
        makeEmendas([
          {
            ...emendaComRecebido,
            recebidoFavorecido: null,
            chegouComBaseNoRecebido: false,
          },
        ]),
        { favorecidos: null },
      ),
    );
    const { container } = render(await EmendasPage(props));
    expect(
      screen.getByText(/Nenhuma emenda aparece como recebida/),
    ).toBeInTheDocument();
    expect(container.querySelector("#emendas-maiores")).toBeNull();
  });
});
