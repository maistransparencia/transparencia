import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ShareMeter } from "../share-meter";

describe("ShareMeter", () => {
  it("mostra rótulo, valor em stat-value, barra sobre 100% e nota", () => {
    render(
      <ShareMeter
        label="Comprado sem licitação própria"
        value="10,4%"
        share={10.4}
        note="do valor das compras do ano"
      />,
    );
    expect(screen.getByText("Comprado sem licitação própria")).toHaveClass(
      "eyebrow",
    );
    expect(screen.getByText("10,4%")).toHaveClass("stat-value");
    const barra = screen.getByRole("meter", {
      name: "Comprado sem licitação própria",
    });
    expect(barra).toHaveAttribute("aria-valuemax", "100");
    expect(barra).toHaveAttribute("aria-valuenow", "10.4");
    expect(barra).toHaveAttribute("aria-valuetext", "10,4%");
    expect(screen.getByTestId("threshold-meter-fill")).toHaveStyle({
      width: "10.4%",
    });
    expect(screen.getByText("do valor das compras do ano")).toHaveClass(
      "caption",
    );
  });

  it("sem proporção, não desenha a barra", () => {
    render(<ShareMeter label="Parte" value="—" share={null} />);
    expect(screen.queryByRole("meter")).not.toBeInTheDocument();
  });
});
