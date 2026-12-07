import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ResumoLinha } from "../resumo-linha";

describe("ResumoLinha", () => {
  it("é um link inteiro de no mínimo 60 px com tema, veredito e valor", () => {
    render(
      <ResumoLinha
        href="#pessoal"
        tema="Gasto com pessoal"
        tom="warn"
        veredito="Acima do limite prudencial"
        valor="52,95%"
      />,
    );
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "#pessoal");
    expect(link).toHaveClass("min-h-15");
    expect(link).toHaveTextContent("Gasto com pessoal");
    expect(link).toHaveTextContent("Acima do limite prudencial");
    expect(screen.getByText("52,95%")).toHaveClass("stat-value-sm");
  });

  it("usa o linkComponent recebido", () => {
    render(
      <ResumoLinha
        href="#x"
        tema="Obras"
        tom="neutro"
        veredito="Sem obra parada"
        valor="30"
        linkComponent={({ href, children }) => (
          <a href={href} data-testid="custom">
            {children}
          </a>
        )}
      />,
    );
    expect(screen.getByTestId("custom")).toBeInTheDocument();
  });
});
