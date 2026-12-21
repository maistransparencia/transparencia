import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FarmaciaAcoesCivicas } from "./farmacia-acoes-civicas";

describe("FarmaciaAcoesCivicas", () => {
  it.each(["alerta", "pedido"] as const)(
    "variante %s: nenhum botão é preenchido na cor da marca",
    (variante) => {
      render(
        <FarmaciaAcoesCivicas
          variante={variante}
          requerimento="texto do pedido"
          textoWhatsApp="texto"
        />,
      );

      screen.getAllByRole("button").forEach((botao) => {
        expect(botao.className).not.toContain("bg-brand");
        expect(botao.className).toContain("bg-page");
      });
    },
  );
});
