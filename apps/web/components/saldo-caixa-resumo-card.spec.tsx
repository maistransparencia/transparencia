import { render, screen } from "@testing-library/react";
import type { SiconfiPosicaoFinanceiraDTO } from "@transparencia/db";
import { describe, expect, it } from "vitest";
import { buildCaixaDoResumo } from "@/app/[portalSlug]/view-model";
import { SaldoCaixaResumoCard } from "./saldo-caixa-resumo-card";

describe("SaldoCaixaResumoCard Component", () => {
  const samplePosicao: SiconfiPosicaoFinanceiraDTO = {
    portalSlug: "porciuncula",
    ano: 2024,
    mesMaisRecente: 12,
    dataHomologacao: "2024-12-31",
    totalCaixaGeral: 18500000.5,
    totalOficial: 18500000.5,
    statusReconciliacao: "confere",
    fonteTotal: "siconfi",
    periodoReferencia: { ano: 2026, mes: 1 },
    detalhamentoConfiavel: true,
    totalRecursosLivres: 4200000.25,
    totalRecursosVinculados: 14300000.25,
    totalCaixaPrevidencia: 0,
    totalRecursosPrevidencia: 0,
    hasSaldoDescoberto: false,
    hasRecursosLivresNegativos: false,
    variacaoAnualPercentual: 15.2,
    entidades: [
      {
        poderOrgao: "Executivo",
        entidadeNome: "Prefeitura Municipal",
        cnpj: "29.138.342/0001-30",
        empresaId: "1",
        grupoDestinacao: "recursos_ordinarios_e_vinculados",
        saldoCaixaBancos: 10000000,
        saldoRecursosLivres: 3000000,
        saldoRecursosVinculados: 7000000,
        mesReferencia: 12,
        dataReferencia: "2024-12-31",
        saldoDescobertoFlag: false,
        recursosLivresNegativosFlag: false,
      },
    ],
    previdencia: [],
  };

  it("um título só, posição do mês e SICONFI como linha de fonte", () => {
    render(
      <SaldoCaixaResumoCard
        posicaoFinanceira={samplePosicao}
        ano={2024}
        detailUrl="/porciuncula/orcamento#disponibilidade-caixa"
      />,
    );
    const card = screen.getByRole("article", { name: "Caixa" });
    expect(
      screen.getAllByRole("heading", {
        name: "Quanto dinheiro a Prefeitura tem em caixa e bancos?",
      }),
    ).toHaveLength(1);
    expect(card).toHaveTextContent("posição de Dezembro/2024");
    expect(card).toHaveTextContent("Fonte:");
    expect(screen.getByRole("link", { name: /siconfi/i })).toBeInTheDocument();
  });

  it("barra de duas partes com a legenda e a variação anual em palavras", () => {
    render(
      <SaldoCaixaResumoCard
        posicaoFinanceira={samplePosicao}
        ano={2024}
        detailUrl="/porciuncula/orcamento#disponibilidade-caixa"
      />,
    );
    expect(screen.getByText("Livre para usar")).toBeInTheDocument();
    expect(
      screen.getByText("Reservado por lei para áreas definidas"),
    ).toBeInTheDocument();
    expect(screen.getByText(/15,2% a mais que em 2023/)).toBeInTheDocument();
    expect(
      screen.getByText(/Dinheiro no banco não quer dizer sobra no orçamento/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: /parte livre e parte reservada/ }),
    ).toHaveClass("h-3");
  });

  it("o rodapé leva ao detalhe, com o rótulo recebido", () => {
    render(
      <SaldoCaixaResumoCard
        posicaoFinanceira={samplePosicao}
        ano={2024}
        detailUrl="/porciuncula/orcamento#disponibilidade-caixa"
        rotuloDetalhe="Ver por entidade"
      />,
    );
    expect(
      screen.getByRole("link", { name: "Ver por entidade" }),
    ).toHaveAttribute("href", "/porciuncula/orcamento#disponibilidade-caixa");
  });

  it("exibe o aviso da visão consolidada quando hasEntityFilter for true", () => {
    render(
      <SaldoCaixaResumoCard
        posicaoFinanceira={samplePosicao}
        ano={2024}
        detailUrl="/porciuncula/orcamento#disponibilidade-caixa"
        hasEntityFilter={true}
      />,
    );
    expect(
      screen.getByText(
        /disponibilidade em caixa é da visão consolidada municipal/i,
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("Livre para usar")).not.toBeInTheDocument();
  });

  it("renderiza fallback amigável quando não houver dados homologados", () => {
    render(
      <SaldoCaixaResumoCard
        posicaoFinanceira={null}
        ano={2025}
        detailUrl="/porciuncula/orcamento#disponibilidade-caixa"
      />,
    );

    expect(
      screen.getByText(
        /aguardando homologação da remessa msc pelo tesouro nacional para o exercício/i,
      ),
    ).toBeInTheDocument();
  });

  describe("reconciliação com o RGF", () => {
    const diverge: SiconfiPosicaoFinanceiraDTO = {
      ...samplePosicao,
      statusReconciliacao: "diverge",
      fonteTotal: "rgf",
      totalOficial: 8_400_000,
      totalCaixaGeral: 522_000_000,
      periodoReferencia: { ano: 2026, mes: 8 },
      detalhamentoConfiavel: false,
      variacaoAnualPercentual: null,
    };

    it("quando diverge, mostra o total do RGF com a nota de fonte, sem barra nem legenda", () => {
      render(
        <SaldoCaixaResumoCard
          posicaoFinanceira={diverge}
          ano={2026}
          detailUrl="/x"
        />,
      );
      expect(screen.getByText(/R\$\s*8,4/)).toBeInTheDocument();
      expect(screen.queryByText(/522/)).not.toBeInTheDocument();
      expect(
        screen.getByText(
          /Relatório de Gestão Fiscal \(RGF\), posição de agosto de 2026/,
        ),
      ).toBeInTheDocument();
      expect(screen.queryByRole("img")).not.toBeInTheDocument();
      expect(screen.queryByText("Livre para usar")).not.toBeInTheDocument();
      expect(
        screen.getByText(/divisão do caixa por fonte de recurso/),
      ).toBeInTheDocument();
    });

    it("sem RGF, marca o valor como não conferido e não mostra a divisão", () => {
      render(
        <SaldoCaixaResumoCard
          posicaoFinanceira={{
            ...samplePosicao,
            statusReconciliacao: "sem_referencia",
            detalhamentoConfiavel: false,
          }}
          ano={2024}
          detailUrl="/x"
        />,
      );
      expect(screen.getByText(/ainda não conferidos/)).toBeInTheDocument();
      expect(screen.queryByRole("img")).not.toBeInTheDocument();
    });

    it("o resumo da cidade e o card usam o mesmo total", () => {
      const caixa = buildCaixaDoResumo(diverge, false, 2026);
      expect(caixa?.totalOficial).toBe(diverge.totalOficial);
    });

    it("saldo negativo nunca vira percentual nem segmento desenhado", () => {
      render(
        <SaldoCaixaResumoCard
          posicaoFinanceira={{
            ...samplePosicao,
            totalOficial: 90_000_000,
            totalRecursosLivres: 466_900_000,
            totalRecursosVinculados: -367_700_000,
          }}
          ano={2024}
          detailUrl="/x"
        />,
      );
      const barra = screen.getByRole("img");
      expect(barra.children).toHaveLength(1);
      expect(screen.queryByText(/367,7[^)]*\(/)).not.toBeInTheDocument();
    });
  });
});
