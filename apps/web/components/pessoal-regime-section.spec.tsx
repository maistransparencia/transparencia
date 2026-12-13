import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  type PessoalRegimeItem,
  PessoalRegimeSection,
} from "./pessoal-regime-section";

describe("PessoalRegimeSection Component", () => {
  const mockData: PessoalRegimeItem[] = [
    {
      categoriaRegime: "efetivo_concurso",
      categoriaRegimeRotulo: "Concursados (Efetivos)",
      totalProfissionais: 500,
      totalProventos: 2_500_000,
      proventoMedio: 5_000,
      percentualProfissionais: 71.43,
      percentualFolha: 62.5,
    },
    {
      categoriaRegime: "comissionado",
      categoriaRegimeRotulo: "Cargos em Comissão",
      totalProfissionais: 100,
      totalProventos: 1_000_000,
      proventoMedio: 10_000,
      percentualProfissionais: 14.29,
      percentualFolha: 25.0,
    },
    {
      categoriaRegime: "contrato_temporario",
      categoriaRegimeRotulo: "Contratos Temporários",
      totalProfissionais: 100,
      totalProventos: 500_000,
      proventoMedio: 5_000,
      percentualProfissionais: 14.28,
      percentualFolha: 12.5,
    },
  ];

  it("renderiza mensagem amigável quando dados estão vazios", () => {
    render(<PessoalRegimeSection data={[]} ano={2025} />);
    expect(
      screen.getByText(/Sem dados de regime funcional disponíveis/i),
    ).toBeInTheDocument();
  });

  it("renderiza cabeçalho, contagem total e volume financeiro", () => {
    render(
      <PessoalRegimeSection
        data={mockData}
        ano={2026}
        portalSlug="porciuncula-rj"
      />,
    );

    expect(
      screen.getByRole("heading", {
        name: /Quantos servidores a Prefeitura tem e de que tipo\\?/i,
      }),
    ).toBeInTheDocument();

    expect(screen.getAllByText("Consolidado Municipal").length).toBeGreaterThan(
      0,
    );
    expect(screen.getAllByText(/700 servidores/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/4,0\s*mi/i)).toBeInTheDocument();
  });

  it("renderiza abertura e rodapé dados pela página e não traz mais o alerta de vínculos", () => {
    render(
      <PessoalRegimeSection
        data={mockData}
        ano={2026}
        portalSlug="porciuncula-rj"
        abertura={<p>indicadores da abertura</p>}
        rodape={<p>linha de fonte</p>}
      />,
    );

    expect(screen.getByText("indicadores da abertura")).toBeInTheDocument();
    expect(screen.getByText("linha de fonte")).toBeInTheDocument();
    expect(screen.queryByText(/Vínculos reclassificados/i)).toBeNull();
  });

  it("renderiza cards individuais para cada categoria com métricas", () => {
    render(<PessoalRegimeSection data={mockData} ano={2025} />);

    expect(
      screen.getByRole("heading", { name: "Concursados (Efetivos)" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Cargos em Comissão" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Contratos Temporários" }),
    ).toBeInTheDocument();

    expect(screen.getAllByText(/71[.,]43%/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/14[.,]29%/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/14[.,]28%/).length).toBeGreaterThanOrEqual(1);

    expect(screen.getByText(/62[.,]50%.*da folha/)).toBeInTheDocument();
    expect(screen.getByText(/25[.,]00%.*da folha/)).toBeInTheDocument();
    expect(screen.getByText(/12[.,]50%.*da folha/)).toBeInTheDocument();
  });

  it("renderiza barra de progresso proporcional com tooltips em cada segmento", () => {
    render(<PessoalRegimeSection data={mockData} ano={2025} />);

    const progressBar = screen.getByRole("progressbar");
    expect(progressBar).toBeInTheDocument();

    const tooltips = screen.getAllByRole("tooltip");
    expect(tooltips).toHaveLength(3);
    expect(screen.getByText("500 servidores")).toBeInTheDocument();
  });

  it("renderiza o CSV como link no fim da seção quando portalSlug é fornecido", () => {
    render(
      <PessoalRegimeSection
        data={mockData}
        ano={2025}
        portalSlug="porciuncula-rj"
      />,
    );

    expect(
      screen.getByRole("button", {
        name: "Baixar servidores por tipo de vínculo de 2025 (planilha CSV)",
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /opções de auditoria/i }),
    ).not.toBeInTheDocument();
  });

  it("não renderiza o CSV quando portalSlug não é fornecido", () => {
    render(<PessoalRegimeSection data={mockData} ano={2025} />);

    expect(
      screen.queryByRole("button", { name: /Baixar servidores/ }),
    ).not.toBeInTheDocument();
  });

  it("renderiza badges de variação YoY ao lado de profissionais e volume em folha", () => {
    const dataComVariacao: PessoalRegimeItem[] = [
      {
        categoriaRegime: "efetivo_concurso",
        categoriaRegimeRotulo: "Concursados (Efetivos)",
        totalProfissionais: 520,
        totalProventos: 2_600_000,
        proventoMedio: 5_000,
        percentualProfissionais: 100,
        percentualFolha: 100,
        variacaoProfissionais: 4.0,
        variacaoFolha: 8.5,
      },
    ];

    render(<PessoalRegimeSection data={dataComVariacao} ano={2025} />);

    expect(screen.getByText("+4% vs 2024")).toBeInTheDocument();
    expect(screen.getByText("+8.5% vs 2024")).toBeInTheDocument();
  });
});
