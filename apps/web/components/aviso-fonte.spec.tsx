import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AvisoFonte, sourceLineProps } from "./aviso-fonte";

const selo = {
  descricao: "sistema contábil da Prefeitura",
  dataVerificacao: "12/11/2026",
  dadosAte: null,
  aviso: null,
  href: "/portal_x/como-atualizamos",
};

describe("AvisoFonte", () => {
  it("mostra o aviso com a fonte e o link para 'Como atualizamos'", () => {
    render(
      <AvisoFonte
        selo={{
          ...selo,
          aviso: "Não conseguimos verificar esta fonte desde 12/11/2026.",
        }}
      />,
    );
    expect(
      screen.getByText("Fonte: sistema contábil da Prefeitura"),
    ).toBeInTheDocument();
    expect(screen.getByText(/Não conseguimos verificar/)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Como atualizamos" }),
    ).toHaveAttribute("href", "/portal_x/como-atualizamos");
  });

  it("sem aviso não renderiza nada", () => {
    const { container } = render(<AvisoFonte selo={selo} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("sem selo não renderiza nada", () => {
    const { container } = render(<AvisoFonte selo={null} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("sourceLineProps", () => {
  it("leva fonte, período e data para a linha de fonte", () => {
    expect(sourceLineProps({ ...selo, dadosAte: "abril de 2026" })).toEqual({
      source: "sistema contábil da Prefeitura",
      dataUntil: "abril de 2026",
      verifiedOn: "12/11/2026",
    });
  });

  it("sem selo não passa nada", () => {
    expect(sourceLineProps(null)).toEqual({});
  });
});
