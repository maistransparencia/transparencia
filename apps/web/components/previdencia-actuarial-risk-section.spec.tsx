import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  type CadprevParcelamentoItem,
  PrevidenciaActuarialRiskSection,
} from "./previdencia-actuarial-risk-section";

const mockCadprev: CadprevParcelamentoItem[] = [
  {
    numeroCadprev: "00123/2023",
    descricao: "Termo de Confissão e Parcelamento Previdenciário Ordinário",
    elemento: "71",
    empenhado: 150000,
    pago: 120000,
    dataEmpenho: "2024-02-15",
  },
  {
    numeroCadprev: "00456/2022",
    descricao: "Acordo de Parcelamento Especial de Débitos RPPS",
    elemento: "71",
    empenhado: 80000,
    pago: 80000,
    dataEmpenho: "2024-03-10",
  },
];

describe("PrevidenciaActuarialRiskSection", () => {
  it("renderiza a pergunta do bloco com a âncora id='cadprev'", () => {
    const { container } = render(
      <PrevidenciaActuarialRiskSection ano={2024} cadprev={mockCadprev} />,
    );

    expect(container.querySelector("section#cadprev")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: "A Prefeitura tem dívidas parceladas com o instituto?",
      }),
    ).toBeInTheDocument();
  });

  it("renderiza a tabela de acordos do CADPREV", () => {
    render(
      <PrevidenciaActuarialRiskSection ano={2024} cadprev={mockCadprev} />,
    );

    expect(screen.getByText("00123/2023")).toBeInTheDocument();
    expect(
      screen.getAllByText(
        "Termo de Confissão e Parcelamento Previdenciário Ordinário",
      ).length,
    ).toBeGreaterThan(0);
  });

  it("diz que não há acordo no ano, sem sumir com o bloco", () => {
    render(<PrevidenciaActuarialRiskSection ano={2024} cadprev={[]} />);

    expect(
      screen.getByText("Nenhum acordo de parcelamento registrado em 2024."),
    ).toBeInTheDocument();
  });

  it("usa a sigla do instituto na nota e não traz a série atuarial", () => {
    render(
      <PrevidenciaActuarialRiskSection
        ano={2024}
        cadprev={mockCadprev}
        previdenciaSigla="NATPREVI"
      />,
    );

    expect(
      screen.getByText(/acordos formais com o NATPREVI/),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Cobertura Atuarial/)).not.toBeInTheDocument();
  });

  it("no celular mostra cartões em frase normal e sem botão de baixar CSV", () => {
    render(
      <PrevidenciaActuarialRiskSection
        ano={2024}
        cadprev={[
          { ...mockCadprev[0], descricao: "PARCELAMENTO DE DEBITOS DO RPPS" },
        ]}
      />,
    );
    const cartao = document.querySelector("details");
    expect(cartao).not.toBeNull();
    expect(cartao?.textContent).toContain("Parcelamento de debitos do RPPS");
    expect(cartao?.textContent).toContain("Registro 00123/2023");
    // O CSV só existe no desktop: nenhum botão visível no celular.
    const csv = screen.getAllByRole("button", { name: /csv/i, hidden: true });
    for (const botao of csv) {
      expect(botao).toHaveClass("hidden", "sm:inline-flex");
    }
  });
});
