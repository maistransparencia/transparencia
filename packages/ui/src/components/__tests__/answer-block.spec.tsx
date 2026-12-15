import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AnswerBlock } from "../answer-block";

const base = {
  question: "A Prefeitura repassou o aporte que reservou?",
  value: "72%",
  measure: "do aporte reservado foi repassado",
  footer: <footer>Fonte: portal</footer>,
  id: "resposta",
};

describe("AnswerBlock", () => {
  it("nomeia a seção pela pergunta e mantém número e o que ele mede em sequência", () => {
    render(<AnswerBlock {...base} />);
    const secao = screen.getByRole("region", {
      name: "A Prefeitura repassou o aporte que reservou?",
    });
    expect(secao).toBeInTheDocument();
    const numero = screen.getByText("72%");
    const medida = screen.getByText("do aporte reservado foi repassado");
    expect(
      numero.compareDocumentPosition(medida) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
      "A Prefeitura repassou o aporte que reservou?",
    );
  });

  it("número em stat-value-lg azul por padrão e em warn quando pedido; não é heading", () => {
    const { rerender } = render(<AnswerBlock {...base} />);
    const numero = screen.getByText("72%");
    expect(numero).toHaveClass("stat-value-lg", "text-brand-text");
    expect(numero.tagName).toBe("P");
    rerender(<AnswerBlock {...base} valueTone="warn" />);
    expect(screen.getByText("72%")).toHaveClass("text-warn-text");
    rerender(<AnswerBlock {...base} valueTone="ink" />);
    expect(screen.getByText("72%")).toHaveClass("text-ink");
    expect(screen.getByText("72%")).not.toHaveClass("text-brand-text");
  });

  it("pergunta a 12 px do número (pb-3, sem space-y entre os dois)", () => {
    render(<AnswerBlock {...base} />);
    const cabecalho = screen
      .getByRole("heading", { level: 2 })
      .closest("header");
    expect(cabecalho).toHaveClass("pb-3");
    expect(cabecalho).not.toHaveClass("pb-5");
  });

  it("o eyebrow do exercício fica dentro do bloco, antes da pergunta", () => {
    render(<AnswerBlock {...base} eyebrow="Exercício 2026" />);
    const secao = screen.getByRole("region");
    expect(secao).toContainElement(screen.getByText("Exercício 2026"));
    expect(screen.getByText("Exercício 2026")).toHaveClass("eyebrow");
  });

  it("mostra selo, achado, régua e notas; as notas ficam agrupadas em space-y-1", () => {
    render(
      <AnswerBlock
        {...base}
        badge={<span>Estimativa</span>}
        finding="Faltam R$ 1,2 mi"
        gauge={<div role="img" aria-label="Aporte repassado" />}
        notes={["Primeira nota", "Segunda nota"]}
      />,
    );
    expect(screen.getByText("Estimativa")).toBeInTheDocument();
    expect(screen.getByText("Faltam R$ 1,2 mi")).toHaveClass("text-mute");
    expect(
      screen.getByRole("img", { name: "Aporte repassado" }),
    ).toBeInTheDocument();
    const notas = screen.getByText("Primeira nota").parentElement;
    expect(notas).toHaveClass("space-y-1");
    expect(notas).toContainElement(screen.getByText("Segunda nota"));
  });

  it("sem dado, o valor é traço e aparece como texto, nunca zero", () => {
    render(
      <AnswerBlock {...base} value="—" measure="o portal não tem dados" />,
    );
    expect(screen.getByText("—")).toHaveClass("stat-value-lg");
    expect(screen.queryByText("0")).not.toBeInTheDocument();
    expect(screen.queryByText("0%")).not.toBeInTheDocument();
  });

  it("aceita manchete em frase sem truncar", () => {
    render(<AnswerBlock {...base} value="12 obras em andamento" />);
    expect(screen.getByText("12 obras em andamento")).toHaveClass(
      "text-balance",
    );
    expect(screen.getByText("12 obras em andamento")).not.toHaveClass(
      "truncate",
    );
  });

  it("renderiza a linha de Fonte no fim", () => {
    render(<AnswerBlock {...base} notes={["Uma nota"]} />);
    const fonte = screen.getByText("Fonte: portal");
    const nota = screen.getByText("Uma nota");
    expect(
      nota.compareDocumentPosition(fonte) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("aceita className para a posição na grade sem perder o ritmo interno", () => {
    render(<AnswerBlock {...base} className="md:col-span-7" />);
    const secao = screen.getByRole("region");
    expect(secao).toHaveClass("space-y-4", "md:col-span-7");
  });

  it("a ferramenta (campo de busca) fica entre o achado e a régua, na ordem do DOM", () => {
    render(
      <AnswerBlock
        {...base}
        finding="Um achado"
        tool={<input aria-label="Buscar remédio" />}
        gauge={<div role="img" aria-label="Régua" />}
      />,
    );
    const achado = screen.getByText("Um achado");
    const campo = screen.getByRole("textbox", { name: "Buscar remédio" });
    const regua = screen.getByRole("img", { name: "Régua" });
    expect(
      achado.compareDocumentPosition(campo) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      campo.compareDocumentPosition(regua) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.getByRole("region")).toContainElement(campo);
  });

  it("sem ferramenta, não renderiza o espaço dela", () => {
    render(<AnswerBlock {...base} />);
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.getByRole("region").children).toHaveLength(2);
  });
});
