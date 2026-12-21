import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BarraSituacaoObras } from "./barra-situacao-obras";

describe("BarraSituacaoObras", () => {
  it("mostra rótulo e número de cada situação, sem depender só da cor", () => {
    render(
      <BarraSituacaoObras
        segmentos={[
          { rotulo: "Em andamento", quantidade: 3, tom: "brand" },
          { rotulo: "Paradas", quantidade: 1, tom: "warn" },
        ]}
      />,
    );
    expect(
      screen.getByRole("img", { name: /Obras por situação/i }),
    ).toBeInTheDocument();
    expect(screen.getByText("Em andamento")).toBeInTheDocument();
    expect(screen.getByText("Paradas")).toBeInTheDocument();
  });
});
