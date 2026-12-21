import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { LrfDividaEntrada } from "@/lib/divida-lrf";
import { SecaoDivida } from "./secao-divida";

const divida = (parcial: Partial<LrfDividaEntrada> = {}): LrfDividaEntrada => ({
  ano: 2031,
  periodo: 2,
  periodicidade: "quadrimestral",
  origemAnexo: "divida_consolidada",
  dividaConsolidada: 150_000_000,
  deducoesDividaConsolidada: 90_000_000,
  dividaConsolidadaLiquida: 60_000_000,
  percentualDividaLiquidaReceita: 60,
  limiteDividaReais: 120_000_000,
  limitePercentualReceita: 120,
  alertaPercentualDoLimite: 90,
  percentualDoLimite: 50,
  statusDivida: "abaixo_do_alerta",
  baseLegalLimite: {
    baseLegal: "Res. SF 40/2001 art. 3º II",
    urlBaseLegal: "https://exemplo.gov.br/resolucao-40",
  },
  ...parcial,
});

describe("SecaoDivida", () => {
  it("abre com a pergunta do cidadão, o percentual em destaque e a régua com a base legal", () => {
    render(<SecaoDivida divida={divida()} />);
    expect(
      screen.getByRole("heading", {
        name: "A Prefeitura deve mais do que tem?",
      }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("divida-manchete")).toHaveTextContent(
      "50,00% do limite legal",
    );
    expect(screen.getByRole("meter")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Res\. SF 40\/2001 art\. 3º II/ }),
    ).toHaveAttribute("target", "_blank");
    expect(
      screen.getByText(/Cálculo nosso: a dívida, já descontados/),
    ).toBeInTheDocument();
  });

  it("destaca com strong só o valor em reais da linha da dívida", () => {
    render(<SecaoDivida divida={divida()} />);
    const linha = screen.getByTestId("divida-linha-reais");
    const destaques = linha.querySelectorAll("strong");
    expect(destaques).toHaveLength(1);
    expect(destaques[0]).toHaveTextContent("R$ 60,0 mi");
    expect(linha).toHaveTextContent(
      "A Prefeitura devia R$ 60,0 mi, já descontados o caixa e os valores a receber, no fim do 2º quadrimestre de 2031.",
    );
  });

  it("com Anexo 02 há Ver detalhes com a composição; no simplificado não há", () => {
    const { unmount } = render(<SecaoDivida divida={divida()} />);
    expect(screen.getByText("Ver detalhes")).toBeInTheDocument();
    expect(
      screen.getByText("Dinheiro em caixa e valores a receber"),
    ).toBeInTheDocument();
    unmount();

    render(
      <SecaoDivida
        divida={divida({
          origemAnexo: "simplificado",
          dividaConsolidada: null,
          deducoesDividaConsolidada: null,
        })}
      />,
    );
    expect(screen.queryByText("Ver detalhes")).not.toBeInTheDocument();
    expect(
      screen.getByText(/versão simplificada do relatório/),
    ).toBeInTheDocument();
  });

  it("sem dívida publicada a seção não aparece", () => {
    const { container } = render(<SecaoDivida divida={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("dado a conferir mostra o aviso, sem barra e sem percentual sobre a receita", () => {
    render(
      <SecaoDivida
        divida={divida({
          statusDivida: "dado_a_conferir",
          percentualDoLimite: null,
        })}
      />,
    );
    expect(screen.getByText(/inconsistentes entre si/)).toBeInTheDocument();
    expect(screen.queryByRole("meter")).not.toBeInTheDocument();
    expect(screen.queryByText(/Cálculo nosso/)).not.toBeInTheDocument();
  });

  it("credor líquido não mostra barra, sinal de menos nem percentual do limite", () => {
    render(
      <SecaoDivida
        divida={divida({
          statusDivida: "divida_liquida_negativa",
          dividaConsolidadaLiquida: -5_000_000,
          percentualDoLimite: null,
        })}
      />,
    );
    expect(screen.getByTestId("divida-manchete")).toHaveTextContent(
      /Tem .* a mais do que deve/,
    );
    expect(screen.getByTestId("divida-manchete")).not.toHaveTextContent(/-|−/);
    expect(screen.queryByRole("meter")).not.toBeInTheDocument();
    expect(
      screen.getByText(/O limite que a lei permite para a dívida é de/),
    ).toBeInTheDocument();
  });

  it("credor líquido mostra a sobra positiva nos detalhes, sem sinal de menos", () => {
    render(
      <SecaoDivida
        divida={divida({
          statusDivida: "divida_liquida_negativa",
          dividaConsolidadaLiquida: -5_000_000,
          percentualDoLimite: null,
        })}
      />,
    );
    const linha = screen
      .getByText("Sobra depois de pagar a dívida")
      .closest("tr");
    expect(linha).toHaveTextContent(/R\$\s*5,0\s*mi/);
    expect(linha).not.toHaveTextContent(/-|−/);
    expect(linha?.querySelector("td")).toHaveClass("text-ok-text", "font-bold");
  });

  it("dívida positiva não destaca o valor líquido em verde", () => {
    render(<SecaoDivida divida={divida()} />);
    const linha = screen.getByText("Dívida consolidada líquida").closest("tr");
    expect(linha?.querySelector("td")).not.toHaveClass("text-ok-text");
  });

  it("credor líquido sem limite cadastrado em reais não inventa a frase do limite", () => {
    render(
      <SecaoDivida
        divida={divida({
          statusDivida: "divida_liquida_negativa",
          dividaConsolidadaLiquida: -5_000_000,
          percentualDoLimite: null,
          limiteDividaReais: null,
        })}
      />,
    );
    expect(screen.queryByText(/O limite que a lei permite/)).toBeNull();
  });
});
