import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { respostaArrecadacao } from "@/lib/situacao-cidade";
import { DinheiroPublicoSection } from "./dinheiro-publico-section";

const entrada = {
  totalArrecadado: 1034,
  totalPrevisto: 1000,
  isCurrentYear: false,
  selectedYear: 2024,
};

describe("DinheiroPublicoSection", () => {
  it("mostra a pergunta, o total e o percentual do helper único (mesmo da página)", () => {
    const resposta = respostaArrecadacao(entrada);
    render(
      <DinheiroPublicoSection resposta={resposta} receitasDetailUrl="/x" />,
    );
    expect(screen.getByText(resposta.pergunta)).toBeInTheDocument();
    expect(screen.getByText(resposta.totalTexto)).toBeInTheDocument();
    expect(screen.getByText(resposta.contexto)).toBeInTheDocument();
    expect(resposta.percentualTexto).toBe("103,4%");
  });

  it("sem previsão não desenha a barra", () => {
    const resposta = respostaArrecadacao({ ...entrada, totalPrevisto: 0 });
    render(
      <DinheiroPublicoSection resposta={resposta} receitasDetailUrl="/x" />,
    );
    expect(screen.queryByRole("meter")).not.toBeInTheDocument();
    expect(
      screen.getByText("Previsão do ano não informada."),
    ).toBeInTheDocument();
  });
});
