import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const { loadMock } = vi.hoisted(() => ({ loadMock: vi.fn() }));

vi.mock("@transparencia/db", () => ({
  getPortalSlugs: vi.fn().mockResolvedValue(["portal_x"]),
}));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));
vi.mock("./loader", () => ({ loadMetodologiaData: loadMock }));
vi.mock("@/lib/metadata", () => ({ createPortalMetadata: vi.fn() }));

const { default: MetodologiaPage } = await import("./page");

const renderizar = async (frescorFontes: unknown[], lacunas: unknown[]) => {
  loadMock.mockResolvedValue({
    portalSlug: "portal_x",
    frescorFontes,
    portalUrl: null,
    portalNome: null,
    fonteEmendasEstaduais: null,
    lacunas,
  });
  render(
    await MetodologiaPage({
      params: Promise.resolve({ portalSlug: "portal_x" }),
    }),
  );
};

describe("MetodologiaPage", () => {
  it("gera fontes e lacunas dos dados e linka para Como atualizamos", async () => {
    await renderizar(
      [
        {
          fonte: "pncp",
          descricaoDados: "as compras publicadas",
          nomeFonte: "PNCP",
          urlFonte: "https://pncp.gov.br",
          esferaFonte: "nacional",
          frequenciaEsperada: "semanal",
          ultimaColetaEm: null,
          situacao: "nao_monitorado",
        },
      ],
      [
        {
          codigo: "x",
          fonte: "todas_as_fontes",
          tipo: "lacuna",
          textoCidadao: "Texto da lacuna vindo do catálogo.",
        },
      ],
    );
    expect(screen.getByText("As compras publicadas")).toBeInTheDocument();
    expect(screen.getByText("PNCP")).toBeInTheDocument();
    expect(
      screen.getByText("Texto da lacuna vindo do catálogo."),
    ).toBeInTheDocument();
    expect(screen.getByTestId("metodologia-cobertura")).toHaveTextContent(
      "Ainda não acompanhamos o dia em que o portal busca as fontes",
    );
    expect(
      screen.getByRole("link", { name: /quando buscamos cada fonte/i }),
    ).toHaveAttribute("href", "/portal_x/como-atualizamos");
  });

  it("sem dados mostra estado neutro, não zero", async () => {
    await renderizar([], []);
    expect(
      screen.getByText("Fontes ainda não disponíveis."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Nenhuma lacuna conhecida no momento."),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("metodologia-divergencias")).toBeNull();
  });

  it("o limiar de 5% do texto é o mesmo da variável do dbt", () => {
    const dbtProject = readFileSync(
      resolve(
        import.meta.dirname,
        "../../../../../elt/transform/dbt_project.yml",
      ),
      "utf-8",
    );
    expect(dbtProject).toMatch(/limiar_reconciliacao_caixa:\s*0\.05\b/);
  });

  it("explica o caso do RGF sem caixa no Siconfi e a nota do Ideb anterior calculado", async () => {
    await renderizar([], []);
    expect(
      screen.getByText("RGF sem caixa da Prefeitura no Siconfi."),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/A nota anterior que aparece \("era 5,4"\) é calculada/),
    ).toBeInTheDocument();
  });

  it("explica a conferência do caixa com o RGF e o limiar", async () => {
    await renderizar([], []);
    expect(
      screen.getByText("Como conferimos o dinheiro em caixa?"),
    ).toBeInTheDocument();
    expect(screen.getByText(/até 5% do valor do RGF/)).toBeInTheDocument();
  });

  it("explica cada regra de selo do resumo e o texto de cidades sem portal", async () => {
    await renderizar([], []);
    const selos = screen.getByTestId("metodologia-selos");
    [
      "Gasto com pessoal.",
      "Obras.",
      "Mínimo em saúde.",
      "Mínimo em educação.",
      "Ideb.",
    ].forEach((regra) => {
      expect(selos).toHaveTextContent(regra);
    });
    expect(selos).toHaveTextContent("Em andamento");
    expect(screen.getByTestId("metodologia-sem-portal")).toHaveTextContent(
      "Nessas cidades, os dados vêm de órgãos federais e estaduais.",
    );
    expect(
      screen
        .getAllByRole("link")
        .filter((link) => link.getAttribute("target") === "_blank"),
    ).not.toHaveLength(0);
  });

  it("retorna 404 para município inexistente", async () => {
    await expect(
      MetodologiaPage({
        params: Promise.resolve({ portalSlug: "desconhecido" }),
      }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
  });
});
