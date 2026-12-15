import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  alertaDoAno,
  contextoDe,
  makeRawRadarData,
} from "./radar-test-fixtures";

const { loadRadarDataMock } = vi.hoisted(() => ({
  loadRadarDataMock: vi.fn(),
}));

vi.mock("./loader", () => ({
  loadRadarData: loadRadarDataMock,
}));

const { default: RadarPage } = await import("./page");

const renderizar = async (searchParams: { ano?: string } = {}) =>
  render(
    await RadarPage({
      params: Promise.resolve({ portalSlug: "porciuncula" }),
      searchParams: Promise.resolve(searchParams),
    }),
  );

describe("RadarPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("sem avisos: Resposta diz 'Nenhum aviso' e a página não fala em conformidade nem abre seção vazia", async () => {
    loadRadarDataMock.mockResolvedValue(makeRawRadarData());

    const { container } = await renderizar();

    expect(screen.getByTestId("radar-resposta")).toHaveTextContent(
      "Nenhum aviso",
    );
    expect(screen.queryByTestId("radar-avisos-lista")).not.toBeInTheDocument();
    expect(container.textContent?.toLowerCase()).not.toContain("conformidade");
  });

  it("com avisos: pergunta única, contagem do ano, lista do ano e anos anteriores em 'Para fiscalizar'", async () => {
    const anoAtual = new Date().getFullYear();
    loadRadarDataMock.mockResolvedValue(
      makeRawRadarData({
        alertas: [
          alertaDoAno(anoAtual, "critico", "a"),
          alertaDoAno(anoAtual, "moderado", "b"),
          alertaDoAno(anoAtual - 1, "moderado", "c"),
        ],
        context: contextoDe(anoAtual),
      }),
    );

    await renderizar();

    expect(
      screen.getByRole("heading", {
        level: 2,
        name: `O que merece um olhar mais atento nas contas da Prefeitura em ${anoAtual}?`,
      }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("radar-resposta")).toHaveTextContent("2 avisos");
    expect(screen.getAllByTestId("radar-linha")).toHaveLength(3);
    expect(
      screen.getByRole("region", { name: "Para fiscalizar" }),
    ).toBeInTheDocument();
    expect(document.getElementById(`ano-${anoAtual - 1}`)).not.toBeNull();
  });

  it("?ano mostra só os avisos daquele ano no corpo", async () => {
    const anoAtual = new Date().getFullYear();
    loadRadarDataMock.mockResolvedValue(
      makeRawRadarData({
        alertas: [
          alertaDoAno(anoAtual, "critico", "a"),
          alertaDoAno(anoAtual - 1, "moderado", "c"),
        ],
        context: contextoDe(anoAtual - 1),
      }),
    );

    await renderizar({ ano: String(anoAtual - 1) });

    expect(screen.getByTestId("radar-resposta")).toHaveTextContent("1 aviso");
  });

  it("cidade sem portal municipal: aviso com links, nunca 'nenhum aviso'", async () => {
    loadRadarDataMock.mockResolvedValue(
      makeRawRadarData({ semProvedorMunicipal: true }),
    );

    const { container } = await renderizar();

    expect(
      screen.getByText("Ainda não analisamos esta cidade"),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Saúde" })).toHaveAttribute(
      "href",
      "/porciuncula/saude",
    );
    expect(container.textContent).not.toContain("Nenhum aviso");
  });
});
