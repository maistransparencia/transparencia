import { describe, expect, it } from "vitest";
import { hrefObrasParadasNoMapa } from "./obras-resposta";

describe("hrefObrasParadasNoMapa", () => {
  it("sem busca ativa leva só ao ano e ao filtro de obras paradas", () => {
    expect(hrefObrasParadasNoMapa(2026)).toBe(
      "?ano=2026&status=paralisada#secao-mapa-obras",
    );
  });

  it("preserva a busca ativa, com os caracteres escapados", () => {
    expect(hrefObrasParadasNoMapa(2026, "praça & escola")).toBe(
      "?ano=2026&busca=pra%C3%A7a+%26+escola&status=paralisada#secao-mapa-obras",
    );
  });
});
