import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CountList } from "../count-list";

describe("CountList", () => {
  it("renderiza cada contagem com rótulo à esquerda e número em serifa tabular", () => {
    render(
      <CountList
        items={[
          { label: "Sem processo de licitação", value: 11 },
          { label: "Compras pela ata de outro órgão (carona)", value: 10 },
        ]}
      />,
    );
    const linhas = screen.getAllByTestId("count-list-row");
    expect(linhas).toHaveLength(2);
    const rotulo = within(linhas[0]).getByText("Sem processo de licitação");
    expect(rotulo.tagName).toBe("DT");
    expect(rotulo).toHaveClass("normal-case", "tracking-normal", "font-normal");
    const valor = within(linhas[0]).getByText("11");
    expect(valor.tagName).toBe("DD");
    expect(valor).toHaveClass("stat-value-sm");
  });

  it("separa as linhas com filete line", () => {
    const { container } = render(
      <CountList items={[{ label: "A", value: 1 }]} />,
    );
    expect(container.querySelector("dl")).toHaveClass(
      "divide-line",
      "divide-y",
    );
  });

  it("mostra a nota em caption e aplica o tom ao número", () => {
    render(
      <CountList
        items={[
          {
            label: "Acima do limite, sem licitação",
            value: 2,
            tone: "warn",
            note: "em 353 pagamentos reservados",
          },
        ]}
      />,
    );
    expect(screen.getByText("2")).toHaveClass("text-warn-text");
    expect(screen.getByText("em 353 pagamentos reservados")).toHaveClass(
      "caption",
    );
  });

  it("não renderiza nada sem itens", () => {
    const { container } = render(<CountList items={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
