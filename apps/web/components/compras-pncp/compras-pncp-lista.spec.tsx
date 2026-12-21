import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { withNuqsTestingAdapter } from "nuqs/adapters/testing";
import { describe, expect, it, vi } from "vitest";
import {
  makeCompra,
  makePncp,
  makeTce,
} from "@/app/[portalSlug]/licitacoes/fixtures-tce";
import {
  buildContratosTceViewModel,
  type CompraPncpLinha,
} from "@/app/[portalSlug]/licitacoes/view-model-tce";
import { ComprasPncpLista } from "./compras-pncp-lista";

const linhas = (
  ...compras: ReturnType<typeof makeCompra>[]
): CompraPncpLinha[] =>
  buildContratosTceViewModel({
    portalSlug: "cidade",
    selectedYear: 2031,
    tce: makeTce(),
    pncp: makePncp({ compras }),
  }).comprasPncp;

interface Opcoes {
  compras: CompraPncpLinha[];
  view?: "lista" | "tabela";
  observarUrl?: boolean;
  searchParams?: Record<string, string>;
  destaque?: CompraPncpLinha | null;
  compraNaoEncontrada?: boolean;
  onUrlUpdate?: (event: { queryString: string }) => void;
}

const desenhar = ({
  compras,
  view = "tabela",
  observarUrl = true,
  searchParams = {},
  destaque = null,
  compraNaoEncontrada = false,
  onUrlUpdate,
}: Opcoes) =>
  render(
    <ComprasPncpLista
      compras={compras}
      compraEmDestaque={destaque}
      compraNaoEncontrada={compraNaoEncontrada}
      view={view}
      observarUrl={observarUrl}
      fullTableHref="#todas-compras"
      totalNaTabela={compras.length}
    />,
    { wrapper: withNuqsTestingAdapter({ searchParams, onUrlUpdate }) },
  );

describe("ComprasPncpLista", () => {
  it("lista: objeto em CAIXA ALTA como veio, com clamp e título inteiro", () => {
    const objeto = "AQUISICAO DE MEDICAMENTOS PARA A REDE";
    desenhar({ compras: linhas(makeCompra({ objeto })), view: "lista" });
    const texto = screen.getByText(objeto);
    expect(texto).toHaveClass("line-clamp-2");
    expect(texto).toHaveAttribute("title", objeto);
  });

  it("lista: compra sem valor mostra 'Não divulgado', nunca R$ 0", () => {
    desenhar({
      compras: linhas(makeCompra({ valorEstimado: 0 })),
      view: "lista",
    });
    expect(screen.getByText("Não divulgado")).toBeInTheDocument();
    expect(screen.queryByText(/R\$\s?0/)).toBeNull();
  });

  it("lista: link para a tabela completa com o total, e rótulo próprio para uma só", () => {
    const { unmount } = desenhar({
      compras: linhas(
        makeCompra({ numeroControlePncp: "a" }),
        makeCompra({ numeroControlePncp: "b" }),
      ),
      view: "lista",
    });
    expect(
      screen.getByRole("link", { name: "Ver todas as 2 compras" }),
    ).toHaveAttribute("href", "#todas-compras");
    unmount();
    desenhar({ compras: linhas(makeCompra()), view: "lista" });
    expect(
      screen.getByRole("link", { name: "Ver na tabela completa" }),
    ).toBeInTheDocument();
  });

  it("lista: 'Ver detalhes' abre um único modal, sem Sala de Disputa na linha", () => {
    desenhar({
      compras: linhas(makeCompra({ linkSistemaOrigem: "https://x.test" })),
      view: "lista",
    });
    expect(screen.queryByText("Sala de Disputa")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Ver detalhes/ }));
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
  });

  it("deep link ?compra= de compra fora da lista abre o modal", () => {
    const [destaque] = linhas(
      makeCompra({
        numeroControlePncp: "destaque-1",
        objeto: "Objeto do Radar",
      }),
    );
    desenhar({
      compras: linhas(makeCompra()),
      view: "lista",
      searchParams: { compra: "destaque-1" },
      destaque,
    });
    const modal = screen.getByRole("dialog");
    expect(
      within(modal).getByText("Detalhes da Licitação"),
    ).toBeInTheDocument();
    expect(within(modal).getByText("Objeto do Radar")).toBeInTheDocument();
  });

  it("instância da tabela sem observarUrl não abre modal pela URL", () => {
    desenhar({
      compras: linhas(makeCompra({ numeroControlePncp: "p1" })),
      observarUrl: false,
      searchParams: { compra: "p1" },
    });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("compra inexistente: avisa, não abre modal e limpa o parâmetro", async () => {
    const onUrlUpdate = vi.fn();
    desenhar({
      compras: linhas(makeCompra()),
      view: "lista",
      searchParams: { compra: "nao-existe" },
      compraNaoEncontrada: true,
      onUrlUpdate,
    });
    expect(
      screen.getByText(
        "Compra não encontrada. O link pode estar desatualizado.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
    expect(
      new URLSearchParams(onUrlUpdate.mock.calls.at(-1)?.[0].queryString).has(
        "compra",
      ),
    ).toBe(false);
  });

  it("tabela: 10 compras por página e busca pelo fornecedor", () => {
    const compras = Array.from({ length: 12 }, (_, indice) =>
      makeCompra({
        numeroControlePncp: `c-${indice}`,
        fornecedores: indice === 3 ? ["Auto Mecânica São José Ltda"] : [],
      }),
    );
    desenhar({ compras: linhas(...compras) });
    expect(within(screen.getByRole("table")).getAllByRole("row")).toHaveLength(
      11,
    );
    fireEvent.change(
      screen.getByPlaceholderText(/Buscar por objeto, processo/),
      {
        target: { value: "são josé" },
      },
    );
    expect(within(screen.getByRole("table")).getAllByRole("row")).toHaveLength(
      2,
    );
  });

  it("tabela: o accordion mostra o objeto completo e as ações de origem", () => {
    const objeto = "Objeto longo ".repeat(40).trim();
    desenhar({
      compras: linhas(
        makeCompra({ objeto, linkSistemaOrigem: "https://x.test" }),
      ),
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Expandir detalhes da linha" }),
    );
    expect(screen.getAllByText(objeto, { exact: true }).length).toBeGreaterThan(
      0,
    );
    // A linha aberta aparece nas duas versões (celular e tabela); o CSS esconde uma.
    expect(screen.getAllByText("Sala de Disputa").length).toBeGreaterThan(0);
  });

  it("tabela: no celular cada compra tem resumo com objeto, valor e data", () => {
    desenhar({
      compras: linhas(makeCompra({ objeto: "Compra de merenda escolar" })),
    });
    const resumo = screen
      .getAllByText("Compra de merenda escolar")
      .find((el) => el.closest(".sm\\:hidden"));
    expect(resumo).toBeDefined();
  });

  it("nenhum texto usa 'inexequível'", () => {
    const { container } = desenhar({ compras: linhas(makeCompra()) });
    expect(container.textContent).not.toMatch(/inexequ/i);
  });
});
