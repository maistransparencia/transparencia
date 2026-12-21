import { render, screen } from "@testing-library/react";
import type React from "react";
import { describe, expect, it, vi } from "vitest";
import { respostaFarmacia } from "@/lib/situacao-cidade";
import { FarmaciaResposta } from "./farmacia-resposta";

vi.mock("next/form", () => ({
  default: (props: React.FormHTMLAttributes<HTMLFormElement>) => (
    <form data-next-form="true" {...props} />
  ),
}));

const resposta = (busca: string, totalUnidadesComBusca: number) =>
  respostaFarmacia({
    status: "conforme",
    foraDaBaseNacional: false,
    dataAtualizacao: "2026-12-10",
    busca,
    buscaMinimoCaracteres: 2,
    totalUnidadesAtivas: 5,
    totalUnidadesComBusca,
  });

const renderizar = (busca: string, totalUnidadesComBusca: number) => (
  <FarmaciaResposta
    resposta={resposta(busca, totalUnidadesComBusca)}
    busca={busca}
    action="/p/farmacia"
    exemplos={[]}
    hrefIndice="/p/farmacia#indice"
    notaPeriodo={null}
    rodape={null}
  />
);

describe("FarmaciaResposta: nova busca", () => {
  it("mantém o campo e o foco e o aviso de resultado anuncia a nova busca", () => {
    const { rerender } = render(renderizar("dip", 2));
    const campo = screen.getByRole("searchbox");
    const aviso = screen.getByRole("status");
    campo.focus();
    expect(aviso).toHaveTextContent(/2/);

    rerender(renderizar("losartana", 4));

    expect(screen.getByRole("searchbox")).toBe(campo);
    expect(campo).toHaveFocus();
    expect(campo).toHaveValue("losartana");
    expect(screen.getByRole("status")).toBe(aviso);
    expect(aviso).toHaveTextContent(/4/);
  });
});
