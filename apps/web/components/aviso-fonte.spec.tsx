import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AvisoFonte, sourceLineProps } from "./aviso-fonte";

const selo = {
  descricao: "sistema contábil da Prefeitura",
  dataVerificacao: "12/11/2026",
  dadosAte: null,
  aviso: null,
  gravidadeAviso: null,
  href: "/portal_x/como-atualizamos",
};

describe("AvisoFonte", () => {
  const avisoAtrasado =
    "Não conseguimos verificar esta fonte desde 12/11/2026.";

  it("atraso leve: uma linha com ícone, sem faixa, com o link para 'Como atualizamos'", () => {
    render(
      <AvisoFonte
        selo={{ ...selo, aviso: avisoAtrasado, gravidadeAviso: "leve" }}
      />,
    );
    const linha = screen.getByTestId("aviso-fonte-leve");
    expect(linha).toHaveTextContent(avisoAtrasado);
    expect(linha.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByText(/^Fonte:/)).not.toBeInTheDocument();
    expect(linha.className).not.toMatch(/\bbg-|\bborder/);
    expect(
      screen.getByRole("link", { name: "Como atualizamos" }),
    ).toHaveAttribute("href", "/portal_x/como-atualizamos");
  });

  it("atraso grave: faixa com a fonte, a mensagem e o link", () => {
    render(
      <AvisoFonte
        selo={{ ...selo, aviso: avisoAtrasado, gravidadeAviso: "grave" }}
      />,
    );
    expect(
      screen.getByText("Dados possivelmente desatualizados"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Fonte: sistema contábil da Prefeitura\./),
    ).toBeInTheDocument();
    expect(screen.getByText(/Não conseguimos verificar/)).toBeInTheDocument();
    expect(screen.queryByTestId("aviso-fonte-leve")).not.toBeInTheDocument();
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
