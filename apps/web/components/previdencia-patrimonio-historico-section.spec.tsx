import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { PrevidenciaPatrimonioHistoricoResumo } from "@/app/[portalSlug]/previdencia/view-model";
import { PrevidenciaPatrimonioHistoricoSection } from "./previdencia-patrimonio-historico-section";

const mockResumo: PrevidenciaPatrimonioHistoricoResumo = {
  patrimonioPico: 60368778.97,
  anoPico: 2021,
  patrimonioAtual: 33383702.66,
  anoAtual: 2026,
  variacaoPicoAbs: -26985076.31,
  variacaoPicoPct: -44.7,
  queimaMediaAnual: 5397015.26,
  serie: [
    {
      ano: 2021,
      patrimonioFinanceiroTotal: 60368778.97,
      inconsistenciaDeclaracaoFlag: false,
      variacaoPatrimonioAbs: null,
      variacaoPatrimonioPct: null,
      quebraSerieFlag: false,
    },
    {
      ano: 2022,
      patrimonioFinanceiroTotal: 588266.38,
      inconsistenciaDeclaracaoFlag: true,
      variacaoPatrimonioAbs: -59780512.59,
      variacaoPatrimonioPct: -99.03,
      quebraSerieFlag: false,
    },
    {
      ano: 2023,
      patrimonioFinanceiroTotal: 36971987.89,
      inconsistenciaDeclaracaoFlag: false,
      variacaoPatrimonioAbs: null,
      variacaoPatrimonioPct: null,
      quebraSerieFlag: true,
      anoInconsistenciaAnterior: 2022,
    },
    {
      ano: 2024,
      patrimonioFinanceiroTotal: 39084273.78,
      inconsistenciaDeclaracaoFlag: false,
      variacaoPatrimonioAbs: 2112285.89,
      variacaoPatrimonioPct: 5.71,
      quebraSerieFlag: false,
    },
    {
      ano: 2025,
      patrimonioFinanceiroTotal: 35978565.75,
      inconsistenciaDeclaracaoFlag: false,
      variacaoPatrimonioAbs: -3105708.03,
      variacaoPatrimonioPct: -7.95,
      quebraSerieFlag: false,
    },
    {
      ano: 2026,
      patrimonioFinanceiroTotal: 33383702.66,
      inconsistenciaDeclaracaoFlag: false,
      variacaoPatrimonioAbs: -2594863.09,
      variacaoPatrimonioPct: -7.21,
      quebraSerieFlag: false,
    },
  ],
  diagnostico: {
    totalAporteExigido: 800000,
    totalAporteQuitado: 400000,
    romboAporteNaoRepassado: 400000,
    taxaAdimplenciaAporte: 50,
    hasDeficitAporte: true,
    totalEmpenhadoPatronal: 600000,
    totalLiquidadoPatronal: 600000,
    totalPagoPatronal: 450000,
    romboPatronalNaoRepassado: 150000,
    deficitMedioMensal: 12500,
    hasRetencaoPatronal: true,
    servidoresEfetivos: 420,
    servidoresTemporariosComissionados: 180,
    razaoTemporariosEfetivosPct: 42.86,
  },
};

describe("PrevidenciaPatrimonioHistoricoSection", () => {
  it("pergunta se o dinheiro guardado cresce ou diminui, com o intervalo da série e sem acusação", () => {
    render(
      <PrevidenciaPatrimonioHistoricoSection
        resumo={mockResumo}
        selectedYear={2026}
      />,
    );

    expect(
      screen.getByRole("heading", {
        name: "O dinheiro guardado está crescendo ou diminuindo?",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/^2021–2026:/)).toBeInTheDocument();
    expect(screen.getByText(/Uma queda não prova erro/)).toBeInTheDocument();
    expect(screen.getByText("Maior valor guardado")).toBeInTheDocument();
    expect(screen.getByText("Último valor")).toBeInTheDocument();
    expect(screen.getByText("Variação média por ano")).toBeInTheDocument();
    expect(screen.queryByText(/queima/i)).not.toBeInTheDocument();
  });

  it("não traz mais o diagnóstico das causas, que fica em Para fiscalizar", () => {
    const { container } = render(
      <PrevidenciaPatrimonioHistoricoSection
        resumo={mockResumo}
        selectedYear={2026}
      />,
    );

    expect(container.querySelector("#patrimonio")).toBeInTheDocument();
    expect(container.querySelector("#atuarial, #patronal")).toBeNull();
    expect(screen.queryByText(/Diagnóstico/)).not.toBeInTheDocument();
  });

  it("renderiza a linha de fonte recebida no fim do bloco", () => {
    render(
      <PrevidenciaPatrimonioHistoricoSection
        resumo={mockResumo}
        selectedYear={2026}
        rodape={<p>Fonte: Siconfi</p>}
      />,
    );

    expect(screen.getByText("Fonte: Siconfi")).toBeInTheDocument();
  });

  it("renderiza o banner de transparência metodológica com anos dinâmicos quando há inconsistência", () => {
    render(
      <PrevidenciaPatrimonioHistoricoSection
        resumo={mockResumo}
        selectedYear={2026}
      />,
    );

    expect(
      screen.getByText(
        "Transparência Metodológica e Integridade da Matriz de Saldos Contábeis (SICONFI / STN)",
      ),
    ).toBeInTheDocument();

    expect(
      screen.getByText(
        /No exercício de 2022, a remessa da MSC omitiu a carteira de investimentos do fundo.*quebra de série metodológica em 2023/i,
      ),
    ).toBeInTheDocument();

    expect(
      screen.getAllByText("Série normalizada após omissão contábil de 2022")
        .length,
    ).toBeGreaterThanOrEqual(1);
  });

  it("não renderiza o banner de transparência metodológica quando a série é íntegra", () => {
    const cleanResumo: PrevidenciaPatrimonioHistoricoResumo = {
      ...mockResumo,
      serie: mockResumo.serie.map((p) => ({
        ...p,
        inconsistenciaDeclaracaoFlag: false,
        quebraSerieFlag: false,
        anoInconsistenciaAnterior: null,
      })),
    };

    render(
      <PrevidenciaPatrimonioHistoricoSection
        resumo={cleanResumo}
        selectedYear={2026}
      />,
    );

    expect(
      screen.queryByText(
        "Transparência Metodológica e Integridade da Matriz de Saldos Contábeis (SICONFI / STN)",
      ),
    ).not.toBeInTheDocument();
  });
});
