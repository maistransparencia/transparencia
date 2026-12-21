import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  emendaComRecebido,
  emendaMultipla,
  makeEmendas,
} from "@/app/[portalSlug]/emendas/fixtures";
import { buildEmendasFederaisViewModel } from "@/app/[portalSlug]/emendas/view-model";
import { respostaEmendas } from "@/lib/situacao-cidade";
import { EmendasMaioresSection } from "./emendas-maiores-section";
import { EmendasPagoUniaoSection } from "./emendas-pago-uniao-section";
import { EmendasResposta } from "./emendas-resposta";

const rodape = <p>rodape</p>;

describe("EmendasResposta", () => {
  const resposta = respostaEmendas({
    resumo: {
      ano: 2031,
      recebidoFavorecido: 200,
      pagoEmenda: 50,
      quantidadeEmendas: 1,
      quantidadeChegou: 1,
    },
    anoAnterior: { ano: 2030, recebidoFavorecido: 100, quantidadeChegou: 1 },
  });

  it("pergunta, valor, medida, régua e nota na ordem do AnswerBlock", () => {
    render(
      <EmendasResposta
        resposta={resposta}
        eyebrow="Exercício 2031"
        avisoConferencia="Valores não conferidos."
        rodape={rodape}
      />,
    );
    expect(
      screen.getByRole("heading", {
        name: "Quanto dinheiro de emendas federais chegou à cidade?",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Em 2030 chegaram/)).toBeInTheDocument();
    expect(screen.getByText("Valores não conferidos.")).toBeInTheDocument();
  });

  it("sem aviso, sem nota", () => {
    render(
      <EmendasResposta
        resposta={resposta}
        eyebrow="x"
        avisoConferencia={null}
        rodape={rodape}
      />,
    );
    expect(screen.queryByText("Valores não conferidos.")).toBeNull();
  });
});

describe("EmendasMaioresSection", () => {
  const viewModel = buildEmendasFederaisViewModel({
    portalSlug: "cidade",
    emendas: makeEmendas([emendaComRecebido, emendaMultipla]),
    favorecidos: null,
  });

  it("mostra o autor e o link para a lista completa quando há mais emendas", () => {
    render(
      <EmendasMaioresSection
        maiores={viewModel.maiores}
        totalDeEmendas={9}
        rodape={rodape}
      />,
    );
    expect(screen.getByText(/Autor da emenda: Marcos Soares/)).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Ver todas as 9 emendas" }),
    ).toHaveAttribute("href", "#emendas-lista");
  });

  it("diz o critério da contagem quando só parte das emendas recebeu", () => {
    render(
      <EmendasMaioresSection
        maiores={viewModel.maiores}
        totalDeEmendas={9}
        quantidadeRecebidaTexto="6 delas com dinheiro recebido em 2031"
        rodape={rodape}
      />,
    );
    expect(
      screen.getByText(/6 delas com dinheiro recebido em 2031/),
    ).toBeInTheDocument();
  });

  it("sem emenda recebida, o bloco não existe", () => {
    const { container } = render(
      <EmendasMaioresSection maiores={[]} totalDeEmendas={2} rodape={rodape} />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});

describe("EmendasPagoUniaoSection", () => {
  it("com valor: texto com o critério, sem somar", () => {
    render(
      <EmendasPagoUniaoSection pagoEmenda={1500} ano={2031} rodape={rodape} />,
    );
    expect(screen.getByText(/e não só 2031/)).toBeInTheDocument();
    expect(
      screen.getByText(/outro critério e não se soma/),
    ).toBeInTheDocument();
  });

  it("sem nada recebido pela Prefeitura, não diz 'mesmo com dinheiro já recebido'", () => {
    const { container } = render(
      <EmendasPagoUniaoSection pagoEmenda={1500} semRecebido rodape={rodape} />,
    );
    expect(container.textContent).toMatch(/outro critério/);
    expect(container.textContent).not.toMatch(/dinheiro já recebido/);
  });

  it("zero: não escreve R$ 0", () => {
    const { container } = render(
      <EmendasPagoUniaoSection pagoEmenda={0} rodape={rodape} />,
    );
    expect(container.textContent).toMatch(/ainda não registrou pagamento/);
    expect(container.textContent).not.toMatch(/R\$/);
  });
});
