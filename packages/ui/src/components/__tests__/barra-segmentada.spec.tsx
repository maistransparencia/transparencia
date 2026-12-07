import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BarraSegmentada } from "../barra-segmentada";

const segmentos = [
  { rotulo: "Em andamento", quantidade: 30, tom: "ok" as const },
  { rotulo: "Paradas", quantidade: 10, tom: "warn" as const },
  { rotulo: "Concluídas", quantidade: 0, tom: "brand" as const },
];

describe("BarraSegmentada", () => {
  it("desenha 12 px sobre track com larguras proporcionais e sem cantos arredondados", () => {
    render(
      <BarraSegmentada segmentos={segmentos} label="Obras por situação" />,
    );
    const barra = screen.getByRole("img", { name: "Obras por situação" });
    expect(barra).toHaveClass("h-3", "bg-track");
    expect(barra.className).not.toMatch(/rounded/);
    expect(barra.children).toHaveLength(2);
    expect(barra.children[0]).toHaveStyle({ width: "75%" });
    expect(barra.children[0]).toHaveClass("bg-ok-fill");
    expect(barra.children[1]).toHaveClass("bg-warn-fill");
  });

  it("legenda inline com marca, rótulo e valor colados, e a contagem de cada situação, inclusive zero", () => {
    render(<BarraSegmentada segmentos={segmentos} label="x" />);
    const lista = screen.getByRole("list");
    expect(lista).toHaveClass("flex", "flex-wrap");
    expect(lista.className).not.toMatch(/grid/);
    const valor = screen.getByText("0");
    expect(valor).toHaveClass("font-serif", "tabular-nums");
    expect(valor.className).not.toMatch(/font-mono|numeric/);
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByText("Concluídas").parentElement).toHaveTextContent("0");
  });

  it("usa o texto da contagem quando informado", () => {
    render(
      <BarraSegmentada
        label="x"
        segmentos={[
          {
            rotulo: "Livre",
            quantidade: 4,
            quantidadeTexto: "R$ 4 mi",
            tom: "ok",
          },
        ]}
      />,
    );
    expect(screen.getByText("R$ 4 mi")).toBeInTheDocument();
  });

  it("aceita os tons faint e mute para situações sem cor de alerta", () => {
    render(
      <BarraSegmentada
        label="x"
        segmentos={[
          { rotulo: "Não iniciadas", quantidade: 1, tom: "faint" },
          { rotulo: "Canceladas", quantidade: 1, tom: "mute" },
        ]}
      />,
    );
    const barra = screen.getByRole("img", { name: "x" });
    expect(barra.children[0]).toHaveClass("bg-faint");
    expect(barra.children[1]).toHaveClass("bg-mute3");
  });
});
