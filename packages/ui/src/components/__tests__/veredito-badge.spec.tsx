import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { type TomVereditoUi, VereditoBadge } from "../veredito-badge";

describe("VereditoBadge", () => {
  it.each([
    ["ok", "text-ok-text"],
    ["warn", "text-warn-text"],
    ["danger", "text-danger-text"],
    ["neutro", "text-mute2"],
  ] as const)("tom %s usa o token %s e mostra texto e ícone", (tom, classe) => {
    const { container } = render(
      <VereditoBadge tom={tom as TomVereditoUi}>Texto {tom}</VereditoBadge>,
    );
    expect(screen.getByText(`Texto ${tom}`)).toHaveClass(classe);
    const icone = container.querySelector("svg");
    expect(icone).toHaveAttribute("aria-hidden", "true");
    expect(icone).toHaveAttribute("width", "16");
  });

  it("o tom neutro usa o ícone de informação, não o tracejado, e fundo próprio", () => {
    const { container } = render(
      <VereditoBadge tom="neutro">Em andamento</VereditoBadge>,
    );
    expect(container.querySelector("svg")).toHaveClass("lucide-info");
    expect(screen.getByText("Em andamento")).toHaveClass("bg-page!");
  });
});
