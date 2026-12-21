import { render, screen } from "@testing-library/react";
import type { SiconfiPosicaoFinanceiraDTO } from "@transparencia/db";
import { describe, expect, it } from "vitest";
import { PrevidenciaSaldoCaixaCard } from "./previdencia-saldo-caixa-card";

const samplePosicao: SiconfiPosicaoFinanceiraDTO = {
  portalSlug: "porciuncula-rj",
  ano: 2024,
  mesMaisRecente: 12,
  dataHomologacao: "2024-12-31",
  totalCaixaGeral: 15000000,
  totalOficial: 15000000,
  statusReconciliacao: "confere",
  fonteTotal: "siconfi",
  periodoReferencia: { ano: 2024, mes: 12 },
  detalhamentoConfiavel: true,
  totalRecursosLivres: 5000000,
  totalRecursosVinculados: 10000000,
  totalCaixaPrevidencia: 8500000,
  totalRecursosPrevidencia: 8500000,
  hasSaldoDescoberto: false,
  hasRecursosLivresNegativos: false,
  entidades: [],
  previdencia: [
    {
      poderOrgao: "10132",
      entidadeNome: "CAPREM",
      cnpj: "33.444.555/0001-66",
      empresaId: "4",
      grupoDestinacao: "previdencia",
      saldoCaixaBancos: 8500000,
      saldoRecursosLivres: 0,
      saldoRecursosVinculados: 8500000,
      saldoCaixaAnoAnterior: 7500000,
      variacaoAnualPercentual: 13.3,
      saldoDescobertoFlag: false,
      recursosLivresNegativosFlag: false,
      mesReferencia: 12,
      dataReferencia: "2024-12-31",
    },
  ],
};

describe("PrevidenciaSaldoCaixaCard", () => {
  it("pergunta se o instituto tem dinheiro guardado e mostra o saldo e o mês", () => {
    render(
      <PrevidenciaSaldoCaixaCard
        posicaoFinanceira={samplePosicao}
        ano={2024}
        portalSlug="porciuncula-rj"
      />,
    );

    expect(
      screen.getByRole("heading", {
        name: "O instituto tem dinheiro guardado?",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("R$ 8,5 mi")).toBeInTheDocument();
    expect(screen.getByText(/Em relação a 2023: \+13.3%/)).toBeInTheDocument();
    expect(screen.getByText(/posição:\s*dezembro\/2024/i)).toBeInTheDocument();
  });

  it("diz que o dinheiro é só das aposentadorias, com link para a Lei 9.717/1998, e sem barra livres x vinculados", () => {
    render(
      <PrevidenciaSaldoCaixaCard
        posicaoFinanceira={samplePosicao}
        ano={2024}
      />,
    );

    const lei = screen.getByRole("link", {
      name: /Lei 9\.717\/1998, art\. 1º, III/,
    });
    expect(lei).toHaveAttribute(
      "href",
      "https://www.planalto.gov.br/ccivil_03/leis/l9717.htm#art1iii",
    );
    expect(screen.queryByText(/livres/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  });

  it("oferece o CSV como ação da linha de Fonte, não como menu", () => {
    render(
      <PrevidenciaSaldoCaixaCard
        posicaoFinanceira={samplePosicao}
        ano={2024}
        portalSlug="porciuncula-rj"
        fonte={{ source: "Siconfi", verifiedOn: "12/11/2026" }}
      />,
    );

    const rodape = screen.getByTestId("card-rodape");
    expect(rodape).toHaveTextContent("Fonte: Siconfi");
    const csv = screen.getByRole("button", {
      name: /Baixar o caixa do instituto de 2024/,
    });
    expect(rodape).toContainElement(csv);
    expect(rodape).toHaveClass("border-t");
    expect(
      screen.queryByRole("button", { name: /opções|menu/i }),
    ).not.toBeInTheDocument();
  });

  it("sem portalSlug mostra só a Fonte, sem CSV", () => {
    render(
      <PrevidenciaSaldoCaixaCard
        posicaoFinanceira={samplePosicao}
        ano={2024}
        fonte={{ source: "Siconfi" }}
      />,
    );
    expect(screen.getByText("Fonte: Siconfi")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Baixar/ }),
    ).not.toBeInTheDocument();
  });

  it("renderiza variação percentual anual negativa", () => {
    const posicaoQueda: SiconfiPosicaoFinanceiraDTO = {
      ...samplePosicao,
      previdencia: [
        {
          ...samplePosicao.previdencia[0],
          variacaoAnualPercentual: -8.5,
        },
      ],
    };

    render(
      <PrevidenciaSaldoCaixaCard posicaoFinanceira={posicaoQueda} ano={2024} />,
    );
    expect(screen.getByText(/Em relação a 2023: -8.5%/)).toBeInTheDocument();
  });

  it("trata saldo a descoberto como motivo para perguntar, sem acusar", () => {
    const posicaoComDescoberto: SiconfiPosicaoFinanceiraDTO = {
      ...samplePosicao,
      previdencia: [
        {
          ...samplePosicao.previdencia[0],
          saldoDescobertoFlag: true,
          recursosLivresNegativosFlag: false,
        },
      ],
    };

    render(
      <PrevidenciaSaldoCaixaCard
        posicaoFinanceira={posicaoComDescoberto}
        ano={2024}
        previdenciaSigla="NATPREVI"
      />,
    );

    expect(
      screen.getByText(/Em contas do NATPREVI, as saídas passaram/),
    ).toBeInTheDocument();
    expect(screen.getByText(/não prova de erro/)).toBeInTheDocument();
  });

  it("sem posição diz a causa e mantém a pergunta, sem R$ 0", () => {
    render(<PrevidenciaSaldoCaixaCard posicaoFinanceira={null} ano={2024} />);

    expect(
      screen.getByRole("heading", {
        name: "O instituto tem dinheiro guardado?",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/o Tesouro Nacional não homologou o envio/),
    ).toBeInTheDocument();
    expect(screen.queryByText(/R\$/)).not.toBeInTheDocument();
  });
});
