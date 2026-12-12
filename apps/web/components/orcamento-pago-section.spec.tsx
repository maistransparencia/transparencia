import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  type ExecucaoOrcamentoEntrada,
  respostaExecucaoOrcamento,
} from "@/lib/situacao-cidade";
import {
  OrcamentoPagoSection,
  type OrcamentoPagoSectionProps,
} from "./orcamento-pago-section";

const entrada: ExecucaoOrcamentoEntrada = {
  totalPago: 118_600_000,
  totalDotacao: 206_100_000,
  isCurrentYear: true,
  selectedYear: 2026,
  partialPeriod: "jan–nov",
  percentualPagoAnoAnterior: 91.04,
};

const baseProps: OrcamentoPagoSectionProps = {
  resposta: respostaExecucaoOrcamento(entrada),
  posicaoFinanceira: null,
  ano: 2026,
  orcamentoDetailUrl: "/porciuncula-rj/orcamento?exercicio=2026",
  hasEntityFilter: false,
};

const comResposta = (parcial: Partial<ExecucaoOrcamentoEntrada>) => ({
  ...baseProps,
  resposta: respostaExecucaoOrcamento({ ...entrada, ...parcial }),
});

describe("OrcamentoPagoSection", () => {
  it("mostra o pago sobre o orçamento autorizado, igual ao destaque de /orcamento", () => {
    render(<OrcamentoPagoSection {...baseProps} />);
    expect(
      screen.getByRole("heading", {
        name: "Quanto do orçamento a Prefeitura já pagou?",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("article", { name: "Despesa" }),
    ).not.toHaveTextContent("Fonte:");
    expect(
      screen.getByText(
        /57,5% dos .* que a Prefeitura foi autorizada a gastar em 2026/,
      ),
    ).toBeInTheDocument();
  });

  it("avisa que o ano em andamento acumula pagamentos até dezembro", () => {
    render(<OrcamentoPagoSection {...baseProps} />);
    expect(screen.getByText(/Ano em andamento/)).toBeInTheDocument();
  });

  it("ano fechado não traz o aviso de ano em andamento", () => {
    render(<OrcamentoPagoSection {...comResposta({ isCurrentYear: false })} />);
    expect(screen.queryByText(/Ano em andamento/)).toBeNull();
  });

  it("compara com o ano anterior inteiro quando há dado", () => {
    render(<OrcamentoPagoSection {...baseProps} />);
    expect(
      screen.getByText(
        /em 2025, o ano inteiro terminou com 91,0% do orçamento pago/,
      ),
    ).toBeInTheDocument();
  });

  it("sem ano anterior, não mostra a comparação", () => {
    render(
      <OrcamentoPagoSection
        {...comResposta({ percentualPagoAnoAnterior: null })}
      />,
    );
    expect(screen.queryByText(/Para comparar/)).toBeNull();
  });

  it("sem orçamento autorizado, mostra estado vazio sem barra", () => {
    render(
      <OrcamentoPagoSection
        {...comResposta({ totalDotacao: 0, totalPago: 0 })}
      />,
    );
    expect(
      screen.getByText(
        "Ainda não há orçamento autorizado registrado para 2026.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Para comparar/)).toBeNull();
  });

  it("Ver detalhes leva a /orcamento", () => {
    render(<OrcamentoPagoSection {...baseProps} />);
    expect(screen.getByRole("link", { name: /Ver detalhes/ })).toHaveAttribute(
      "href",
      baseProps.orcamentoDetailUrl,
    );
  });
});
