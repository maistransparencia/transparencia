import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CardRodape } from "../card-rodape";

describe("CardRodape", () => {
  it("mostra a fonte e o link padrão com 44 px", () => {
    render(<CardRodape fonte="SIOPS" href="/saude" />);
    expect(screen.getByText("Fonte: SIOPS")).toHaveClass("caption");
    const link = screen.getByRole("link", { name: "Ver detalhes" });
    expect(link).toHaveAttribute("href", "/saude");
    expect(link).toHaveClass("min-h-11");
  });

  it("aceita outro rótulo e omite a fonte quando não há", () => {
    render(<CardRodape href="/caixa" rotulo="Ver por entidade" />);
    expect(screen.queryByText(/Fonte:/)).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Ver por entidade" }),
    ).toBeInTheDocument();
  });
});
