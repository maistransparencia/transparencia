import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CardRodape } from "../card-rodape";

const LC_141 = {
  label: "Lei Complementar 141/2012",
  url: "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp141.htm",
};

describe("CardRodape", () => {
  it("mostra a fonte e a ação de 44 px com filete acima", () => {
    render(<CardRodape source="SIOPS" href="/saude" />);
    expect(screen.getByText("Fonte: SIOPS").closest("p")).toHaveClass(
      "caption",
    );
    const link = screen.getByRole("link", { name: "Ver detalhes" });
    expect(link).toHaveAttribute("href", "/saude");
    expect(link).toHaveClass("min-h-11");
    expect(screen.getByTestId("card-rodape")).toHaveClass("border-t");
  });

  it("aceita outro rótulo e omite a fonte quando não há", () => {
    render(<CardRodape href="/caixa" actionLabel="Ver por entidade" />);
    expect(screen.queryByText(/Fonte:/)).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Ver por entidade" }),
    ).toBeInTheDocument();
  });

  it("só com fonte não tem ação nem filete", () => {
    render(<CardRodape source="SIOPS" />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByTestId("card-rodape")).not.toHaveClass("border-t");
  });

  it("põe as leis depois da fonte, sem rótulo, deduplicadas pela URL", () => {
    render(<CardRodape source="SIOPS" laws={[LC_141, { ...LC_141 }]} />);
    const linha = screen.getByTestId("card-rodape");
    expect(linha).toHaveTextContent(
      "Fonte: SIOPS · Lei Complementar 141/2012(abre em nova aba)",
    );
    expect(linha).not.toHaveTextContent("Lei:");
    expect(linha.querySelector("strong")).toBeNull();
    const lei = screen.getByRole("link", { name: /Lei Complementar 141/ });
    expect(lei).toHaveAttribute("target", "_blank");
    expect(lei).toHaveAttribute("rel", "noopener noreferrer");
    expect(lei.querySelector("svg")).not.toBeNull();
  });

  it("sem fonte, abre as leis com 'Base legal:'", () => {
    render(
      <CardRodape
        laws={[LC_141, { label: "Lei 4.320/1964", url: "https://l4320" }]}
      />,
    );
    const linha = screen.getByTestId("card-rodape");
    expect(linha).toHaveTextContent(
      /^Base legal: Lei Complementar 141\/2012\(abre em nova aba\) · Lei 4\.320\/1964/,
    );
    expect(linha).not.toHaveTextContent("Fonte:");
  });

  it("com fonte, as leis seguem sem rótulo", () => {
    render(<CardRodape source="SIOPS" laws={[LC_141]} />);
    expect(screen.getByTestId("card-rodape")).not.toHaveTextContent(
      "Base legal:",
    );
  });

  it("mostra 'dados até' quando há período e ignora a data de verificação", () => {
    render(
      <CardRodape
        source="SIOPS"
        dataUntil="abril de 2026"
        verifiedOn="29/11/2026"
      />,
    );
    expect(screen.getByTestId("card-rodape")).toHaveTextContent(
      "Fonte: SIOPS · dados até abril de 2026",
    );
    expect(screen.queryByText(/verificado em/)).not.toBeInTheDocument();
  });

  it("sem período, mostra 'verificado em'", () => {
    render(<CardRodape source="SIOPS" verifiedOn="29/11/2026" />);
    expect(screen.getByTestId("card-rodape")).toHaveTextContent(
      "Fonte: SIOPS · verificado em 29/11/2026",
    );
  });

  it("não renderiza sem fonte, sem lei, sem data e sem ação", () => {
    const { container } = render(<CardRodape />);
    expect(container).toBeEmptyDOMElement();
  });

  it("com action, troca o link por ela e mantém filete e altura de 44 px", () => {
    render(
      <CardRodape
        source="Siconfi"
        href="/saude"
        action={<button type="button">Baixar CSV</button>}
      />,
    );
    expect(
      screen.getByRole("button", { name: "Baixar CSV" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Ver detalhes" }),
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("card-rodape")).toHaveClass(
      "border-t",
      "min-h-11",
    );
  });

  it("renderiza só com action, sem fonte nem href", () => {
    render(<CardRodape action={<button type="button">Baixar CSV</button>} />);
    expect(
      screen.getByRole("button", { name: "Baixar CSV" }),
    ).toBeInTheDocument();
  });

  it("sem action, o link de href e actionLabel segue igual", () => {
    render(<CardRodape href="/caixa" actionLabel="Ver por entidade" />);
    expect(
      screen.getByRole("link", { name: "Ver por entidade" }),
    ).toHaveAttribute("href", "/caixa");
  });

  it("com stackOnMobile, empilha fonte e ação no celular e as alinha lado a lado no desktop", () => {
    render(
      <CardRodape
        source="Siconfi"
        stackOnMobile
        action={<button type="button">Baixar CSV</button>}
      />,
    );
    const rodape = screen.getByTestId("card-rodape");
    expect(rodape).toHaveClass("flex-col", "sm:flex-row", "min-h-11");
    expect(screen.getByRole("button", { name: "Baixar CSV" })).toBeVisible();
  });

  it("sem stackOnMobile, a linha segue lado a lado", () => {
    render(
      <CardRodape
        source="Siconfi"
        action={<button type="button">Baixar CSV</button>}
      />,
    );
    expect(screen.getByTestId("card-rodape")).not.toHaveClass("flex-col");
  });

  it("narrow: respiro acima e abaixo do filete, ação que quebra à direita e, no celular, empilhada em 44 px", () => {
    render(
      <CardRodape
        stackOnMobile
        narrow
        source="Portal"
        verifiedOn="29/11/2026"
        href="#x"
        actionLabel="Ver de onde veio"
      />,
    );
    const rodape = screen.getByTestId("card-rodape");
    expect(rodape).toHaveClass("flex-col", "sm:flex-row", "py-3", "sm:py-3");
    const acao = screen.getByRole("link", { name: "Ver de onde veio" });
    expect(acao).toHaveClass("sm:text-right");
    expect(acao.parentElement).toHaveClass(
      "max-sm:w-full",
      "max-sm:min-h-11",
      "sm:max-w-[55%]",
      "sm:text-balance",
    );
    expect(screen.getByText("verificado em 29/11/2026")).toHaveClass(
      "whitespace-nowrap",
    );
  });
});

describe("CardRodape narrow sem Fonte", () => {
  it("a ação sem Fonte ao lado não quebra no desktop", () => {
    render(<CardRodape stackOnMobile narrow href="#x" actionLabel="Buscar" />);
    expect(
      screen.getByRole("link", { name: "Buscar" }).parentElement,
    ).toHaveClass("sm:whitespace-nowrap");
  });
});
