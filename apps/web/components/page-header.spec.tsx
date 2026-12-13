import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { formatExercisePeriod, PageHeader } from "./page-header";

describe("PageHeader", () => {
  it("mostra h1 curto e a frase-guia em mute, não em mute2", () => {
    render(<PageHeader title="Previdência" lede="Uma frase-guia." />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Previdência" }),
    ).toBeInTheDocument();
    const lede = screen.getByText("Uma frase-guia.");
    expect(lede).toHaveClass("text-mute");
    expect(lede).not.toHaveClass("text-mute2");
  });

  it("mantém o eyebrow para páginas sem Resposta", () => {
    render(<PageHeader eyebrow="Exercício 2026" title="Emendas" />);
    expect(screen.getByText("Exercício 2026")).toBeInTheDocument();
  });
});

describe("formatExercisePeriod", () => {
  it("ano fechado e ano em andamento", () => {
    expect(formatExercisePeriod(2025, false)).toBe("Exercício 2025");
    expect(formatExercisePeriod(2026, true, "jan–nov")).toBe(
      "Exercício 2026 (parcial, jan–nov)",
    );
  });
});
