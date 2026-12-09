import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BarraSegmentada } from "../barra-segmentada";

const segmentos = [
  { rotulo: "Em andamento", quantidade: 30, tom: "ok" as const },
  { rotulo: "Paradas", quantidade: 10, tom: "warn" as const },
  { rotulo: "Concluídas", quantidade: 0, tom: "brand" as const },
];

describe("BarraSegmentada", () => {
  it("desenha 12 px sobre track com divisória entre as partes, larguras proporcionais e sem cantos arredondados", () => {
    render(
      <BarraSegmentada segmentos={segmentos} label="Obras por situação" />,
    );
    const barra = screen.getByRole("img", { name: "Obras por situação" });
    expect(barra).toHaveClass("h-3", "bg-track", "gap-px");
    expect(barra.className).not.toMatch(/rounded/);
    expect(barra.children).toHaveLength(2);
    // flex-grow proporcional à quantidade (30 e 10), não width: o gap-px não estoura a barra.
    expect(barra.children[0]).toHaveStyle({ flexGrow: "30" });
    expect(barra.children[1]).toHaveStyle({ flexGrow: "10" });
    expect(barra.children[0]).toHaveClass("bg-ok-fill");
    expect(barra.children[1]).toHaveClass("bg-warn-fill");
  });

  it("legenda em colunas no celular e inline no desktop, com a contagem de cada situação, inclusive zero", () => {
    render(<BarraSegmentada segmentos={segmentos} label="x" />);
    const lista = screen.getByRole("list");
    expect(lista).toHaveClass("grid-cols-2", "md:flex", "md:flex-wrap");
    const valor = screen.getByText("0");
    expect(valor).toHaveClass(
      "font-serif",
      "tabular-nums",
      "ml-auto",
      "md:ml-0",
    );
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByText("Concluídas").parentElement).toHaveTextContent("0");
  });

  it("aceita uma coluna no celular para rótulos longos", () => {
    render(
      <BarraSegmentada label="x" colunasMobile={1} segmentos={segmentos} />,
    );
    expect(screen.getByRole("list")).toHaveClass("grid-cols-1", "md:flex");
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

  it("não desenha segmento negativo e calcula a largura só sobre os positivos", () => {
    render(
      <BarraSegmentada
        label="Caixa"
        segmentos={[
          { rotulo: "Livre", quantidade: 90, tom: "ok" },
          { rotulo: "Reservado", quantidade: -50, tom: "brand" },
        ]}
      />,
    );
    const barra = screen.getByRole("img", { name: "Caixa" });
    expect(barra.children).toHaveLength(1);
    expect(barra.children[0]).toHaveStyle({ flexGrow: "90" });
  });

  it("legenda empilhada põe o valor sob o rótulo no celular; a padrão mantém tudo na mesma linha", () => {
    const { rerender } = render(
      <BarraSegmentada segmentos={segmentos} label="x" legenda="empilhada" />,
    );
    expect(screen.getByText("0")).toHaveClass("col-start-2", "md:col-auto");
    expect(screen.getByText("0").className).not.toMatch(/font-mono/);
    expect(screen.getAllByRole("listitem")[0]).toHaveClass("grid");
    rerender(<BarraSegmentada segmentos={segmentos} label="x" />);
    expect(screen.getAllByRole("listitem")[0]).toHaveClass("flex");
    expect(screen.getByText("0")).not.toHaveClass("col-start-2");
  });
});
