import { describe, expect, it } from "vitest";
import { toSentenceCase } from "./sentence-case";

describe("toSentenceCase", () => {
  it("converte texto todo em caixa alta para frase", () => {
    expect(toSentenceCase("PARCELAMENTO DE DEBITOS PREVIDENCIARIOS")).toBe(
      "Parcelamento de debitos previdenciarios",
    );
  });
  it("mantém texto que já mistura maiúsculas e minúsculas", () => {
    expect(toSentenceCase("Parcelamento do RPPS")).toBe("Parcelamento do RPPS");
  });
  it("aceita vazio", () => {
    expect(toSentenceCase("  ")).toBe("");
  });
});
