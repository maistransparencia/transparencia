import { render, screen } from "@testing-library/react";
import type { ServidorDivergenciaCadastralDTO } from "@transparencia/db";
import { describe, expect, it } from "vitest";
import { VinculosReclassificados } from "./vinculos-reclassificados";

const servidor: ServidorDivergenciaCadastralDTO = {
  matricula: "12345",
  cargo: "Assessor Técnico",
  orgaoNome: "Gabinete do Prefeito",
  categoriaRegime: "comissionado",
  categoriaFuncional: "Comissionado",
  vinculo: "Estatutário",
  formaProvimento: "Nomeação em Comissão",
  proventos: 4500,
};

describe("VinculosReclassificados", () => {
  it("mostra o aviso com a lei e a tabela nominal, com busca e planilha", () => {
    render(
      <VinculosReclassificados
        ano={2026}
        totalDivergencias={187}
        servidoresDivergentes={[servidor]}
      />,
    );

    expect(screen.getByText(/Vínculos reclassificados/i)).toBeInTheDocument();
    expect(screen.getByText(/187 servidores/i)).toBeInTheDocument();
    const lei = screen.getByRole("link", {
      name: /Art\. 37 da Constituição Federal/i,
    });
    expect(lei).toHaveAttribute(
      "href",
      "https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm#art37",
    );
    expect(lei).toHaveAttribute("target", "_blank");
    expect(lei).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getAllByText("12345").length).toBeGreaterThanOrEqual(1);
    expect(
      screen.getAllByText("Assessor Técnico").length,
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByPlaceholderText(/Buscar por matrícula, cargo ou órgão/i),
    ).toBeInTheDocument();
  });

  it("usa o singular com um servidor", () => {
    render(
      <VinculosReclassificados
        ano={2022}
        totalDivergencias={1}
        servidoresDivergentes={[servidor]}
      />,
    );
    expect(screen.getByText(/1 servidor aparece/i)).toBeInTheDocument();
  });
});
