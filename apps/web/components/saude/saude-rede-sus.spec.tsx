import { fireEvent, render, screen } from "@testing-library/react";
import type {
  SaudeRedeAnoDTO,
  SaudeRedePorMilMoradoresDTO,
} from "@transparencia/db";
import { describe, expect, it } from "vitest";
import { SaudeRedeDetalhes } from "./saude-rede-sus";

const ano = (
  valores: Partial<SaudeRedeAnoDTO> & { ano: number },
): SaudeRedeAnoDTO => ({
  competenciaLeitos: valores.ano * 100 + 12,
  competenciaProfissionais: valores.ano * 100 + 12,
  totalLeitosExistentes: 10,
  totalLeitosSus: 8,
  totalProfissionais: 100,
  totalProfissionaisSus: 80,
  populacaoResidente: 5000,
  anoPopulacaoReferencia: valores.ano,
  populacaoEstimada: false,
  leitosExistentesPorMilMoradores: 2,
  leitosSusPorMilMoradores: 1.6,
  profissionaisPorMilMoradores: 20,
  profissionaisSusPorMilMoradores: 16,
  dataColeta: "2026-11-07",
  ...valores,
});

const rede = (serie: SaudeRedeAnoDTO[]): SaudeRedePorMilMoradoresDTO => ({
  portalSlug: "x",
  anoMin: serie[0].ano,
  anoMax: serie[serie.length - 1].ano,
  serie,
});

const abrir = (redeSaude: SaudeRedePorMilMoradoresDTO) => {
  const resultado = render(<SaudeRedeDetalhes rede={redeSaude} />);
  fireEvent.click(screen.getByRole("button", { name: /Ver detalhes/ }));
  return resultado;
};

describe("SaudeRedeDetalhes", () => {
  it("com um único ano não há tabela por ano", () => {
    abrir(rede([ano({ ano: 2026 })]));
    expect(screen.getByText(/Cálculo do Portal/)).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("mostra a série do SUS em três colunas, com o total da cidade e o valor por mil", () => {
    abrir(
      rede([
        ano({ ano: 2022, totalLeitosSus: 7 }),
        ano({ ano: 2023, totalLeitosSus: 8 }),
      ]),
    );
    const tabela = screen.getByRole("table");
    expect(screen.getAllByRole("columnheader")).toHaveLength(3);
    expect(tabela.textContent).toContain("8 de 10");
    expect(tabela.textContent).toContain("1,6 por mil moradores");
    expect(tabela.textContent).toContain("80 de 100");
    expect(tabela.textContent).toContain("16,0 por mil moradores");
  });

  it("nunca julga a rede nem cita faixa de referência", () => {
    abrir(rede([ano({ ano: 2023 }), ano({ ano: 2024 })]));
    expect(document.body.textContent).not.toMatch(
      /adequad|insuficient|abaixo do ideal|m[ií]nimo|2,5|Portaria/i,
    );
  });

  it("com algum valor indisponível mostra traço, explica o traço e a população estimada", () => {
    abrir(
      rede([
        ano({ ano: 2025 }),
        ano({
          ano: 2026,
          populacaoEstimada: true,
          anoPopulacaoReferencia: 2025,
          totalProfissionaisSus: null,
          profissionaisSusPorMilMoradores: null,
        }),
      ]),
    );
    expect(screen.getAllByText(/—/).length).toBeGreaterThan(0);
    expect(screen.getByText(/O traço \(—\) indica/)).toBeTruthy();
    expect(
      screen.getByText(/população de 2026 ainda não foi divulgada.*de 2025/),
    ).toBeTruthy();
    expect(screen.getByText("população estimada")).toBeTruthy();
  });

  it("sem nenhum traço não mostra a nota do traço", () => {
    abrir(rede([ano({ ano: 2025 }), ano({ ano: 2026 })]));
    expect(screen.queryByText(/O traço \(—\) indica/)).toBeNull();
  });

  it("explica quando falta a população e não o dado do CNES", () => {
    abrir(
      rede([
        ano({
          ano: 2024,
          populacaoResidente: null,
          leitosExistentesPorMilMoradores: null,
          leitosSusPorMilMoradores: null,
          profissionaisPorMilMoradores: null,
        }),
      ]),
    );
    expect(screen.getByText(/Em 2024 não há população divulgada/)).toBeTruthy();
  });
});
