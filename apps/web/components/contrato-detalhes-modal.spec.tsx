import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  type ContratoDetalhesData,
  ContratoDetalhesModal,
} from "./contrato-detalhes-modal";

const base: ContratoDetalhesData = {
  portalSlug: "cidade",
  ano: 2031,
  contratoNumero: "0001/2031",
  fornecedorNome: "Fornecedor Exemplo LTDA",
  fornecedorCnpj: "12345678000190",
  objetoDescricao: "Serviço de limpeza",
  dataInicio: null,
  vencimentoAtual: "2032-01-01",
  valorContrato: 1000,
  totalEmpenhado: 1000,
  totalLiquidado: 500,
  totalPago: 500,
};

const abrir = (contrato: ContratoDetalhesData) =>
  render(
    <ContratoDetalhesModal contrato={contrato} isOpen onClose={vi.fn()} />,
  );

describe("ContratoDetalhesModal com contrato de fonte oficial", () => {
  it("campos de execução ausentes aparecem como '—', sem status nem barra", () => {
    abrir(base);
    expect(
      screen.getByText("Saldo Pendente").nextElementSibling,
    ).toHaveTextContent("—");
    expect(screen.queryByText("Em Execução")).toBeNull();
    expect(screen.queryByText("Valor em conferência")).toBeNull();
  });

  it("mostra o selo de valor em conferência", () => {
    abrir({ ...base, valorEmConferencia: true });
    expect(screen.getAllByText("Valor em conferência").length).toBeGreaterThan(
      0,
    );
  });

  it("pessoa física: sem documento no modal", () => {
    abrir({
      ...base,
      fornecedorNome: "Pessoa física",
      fornecedorCnpj: "",
      fornecedorOculto: true,
    });
    expect(screen.getAllByText("Pessoa física").length).toBeGreaterThan(0);
    expect(screen.queryByText(/CNPJ\/CPF/)).toBeNull();
  });

  it("contrato municipal completo segue com status e percentual", () => {
    abrir({
      ...base,
      saldoPendente: 500,
      percentualPago: 50,
      statusExecucao: "em_execucao",
    });
    expect(screen.getByText("Em Execução")).toBeInTheDocument();
    expect(screen.getByText("CNPJ/CPF:", { exact: false })).toBeInTheDocument();
  });
  it("valores grandes ficam dentro dos cards: grade de 1 coluna no celular e cards sem estouro", () => {
    abrir({
      ...base,
      valorContrato: 12345678.9,
      totalEmpenhado: 7212150.07,
      totalLiquidado: 6466183.07,
      totalPago: 6460071.64,
      saldoPendente: 752078.43,
    });
    const valores = [
      "R$ 7.212.150,07",
      "R$ 6.466.183,07",
      "R$ 6.460.071,64",
      "R$ 752.078,43",
    ].map((texto) => screen.getByText(texto));
    valores.forEach((valor) => {
      const card = valor.parentElement as HTMLElement;
      expect(card).toHaveClass("min-w-0");
      expect(card.parentElement).toHaveClass("grid-cols-1");
      expect(card.parentElement).not.toHaveClass("sm:grid-cols-4");
    });
    expect(screen.getByText("R$ 12.345.678,90")).toBeInTheDocument();
  });
});

describe("ContratoDetalhesModal: link para a licitação", () => {
  it("leva a entidade do contrato no evento e na URL", () => {
    window.history.replaceState({}, "", "/cidade/licitacoes");
    const eventos: CustomEvent[] = [];
    const ouvir = (e: Event) => eventos.push(e as CustomEvent);
    window.addEventListener("licitacao:selected", ouvir);
    render(
      <ContratoDetalhesModal
        contrato={{
          ...base,
          empresaId: "9",
          licitacaoNumero: "000231",
          licitacaoAno: 2023,
        }}
        portalSlug="cidade"
        isOpen
        onClose={vi.fn()}
      />,
    );
    screen.getByRole("button", { name: /000231/ }).click();
    window.removeEventListener("licitacao:selected", ouvir);
    expect(eventos[0]?.detail).toMatchObject({
      numero: "000231",
      ano: 2023,
      empresaId: "9",
    });
    expect(new URL(window.location.href).searchParams.get("entidade")).toBe(
      "9",
    );
  });

  it("com o entregue e não pago, mostra esse valor e a nota no lugar do saldo pendente", () => {
    abrir({ ...base, entregueNaoPago: 300 });
    expect(screen.getByText("Entregue e não pago")).toBeInTheDocument();
    expect(screen.getByText("R$ 300,00")).toBeInTheDocument();
    expect(
      screen.getByText(/Serviço já conferido, à espera do pagamento/),
    ).toBeInTheDocument();
    expect(screen.queryByText("Saldo Pendente")).not.toBeInTheDocument();
  });
});

describe("ContratoDetalhesModal: vida do contrato e ano", () => {
  const comHistorico: ContratoDetalhesData = {
    ...base,
    ano: 2026,
    dataInicio: "2023-03-29",
    valorContrato: 1354315.21,
    valorAditado: 6432997.24,
    valorContratadoComAditivos: 7787312.45,
    totalEmpenhado: 1717350.11,
    anoInicioDados: 2023,
    anoFimDados: 2026,
    totalEmpenhadoDesdeInicio: 5398846.51,
    totalPagoDesdeInicio: 4157415.66,
    percentualPagoDoContratado: 53.39,
    totalEmpenhadoDesdeInicioPeloProcesso: 5131472.79,
    desdeInicioEstimado: true,
    vinculoReservado: "processo",
  };

  it("destaca o valor contratado com aditivos e diz que é uma soma", () => {
    abrir(comHistorico);
    const bloco = screen.getByTestId("contrato-valor-contratado");
    expect(bloco).toHaveTextContent("Valor contratado com aditivos");
    expect(bloco).toHaveTextContent("R$ 7.787.312,45");
    expect(bloco).toHaveTextContent(
      "Original R$ 1.354.315,21 · aditivos R$ 6.432.997,24",
    );
    expect(bloco).toHaveTextContent(
      "Soma do valor original com os aditivos informados pela Prefeitura.",
    );
  });

  it("mostra a vida do contrato com período, percentual sobre o contratado e a conciliação com o processo", () => {
    abrir(comHistorico);
    const faixa = screen.getByTestId("contrato-desde-inicio");
    expect(faixa).toHaveTextContent("Desde o início do contrato até 2026");
    expect(faixa).not.toHaveTextContent("A tabela do processo soma só");
    expect(faixa).toHaveTextContent("R$ 5.398.846,51");
    expect(faixa).toHaveTextContent("R$ 4.157.415,66");
    expect(faixa).toHaveTextContent(
      "do valor contratado com aditivos já foi pago.",
    );
    expect(faixa).toHaveTextContent(
      "Só pelo número do processo, o reservado é R$ 5.131.472,79.",
    );
    expect(faixa).toHaveTextContent("O valor entregue aparece só ano a ano");
    expect(faixa).not.toHaveTextContent("Entregue e não pago");
  });

  it("com pago de restos sem número do processo, explica a diferença para a tabela do processo, uma vez", () => {
    abrir({ ...comHistorico, pagoIncluiRestosSemProcesso: true });
    expect(
      screen.getAllByText(
        /A tabela do processo soma só o que traz o número do processo/,
      ),
    ).toHaveLength(1);
  });

  it("a faixa do ano tem título e nota explícitos", () => {
    abrir({ ...comHistorico, vinculoReservado: "fornecedor" });
    const faixa = screen.getByTestId("contrato-so-no-ano");
    expect(faixa).toHaveTextContent("Só em 2026");
    expect(faixa).toHaveTextContent("Pago sobre o reservado em 2026");
    expect(faixa).toHaveTextContent("Valores de 2026.");
    expect(faixa).toHaveTextContent(
      "Valor estimado: este fornecedor tem empenhos",
    );
  });

  it("sem histórico (outra fonte), não mostra a faixa desde o início nem soma aditivos", () => {
    abrir(base);
    expect(screen.queryByTestId("contrato-desde-inicio")).toBeNull();
    expect(screen.getByTestId("contrato-valor-contratado")).toHaveTextContent(
      "Valor contratado",
    );
    expect(
      screen.getByTestId("contrato-valor-contratado"),
    ).not.toHaveTextContent("aditivos");
  });

  it("avisa quando os dados começam depois do início do contrato", () => {
    abrir({ ...comHistorico, dataInicio: "2019-01-01", anoInicioDados: 2021 });
    expect(screen.getByTestId("contrato-desde-inicio")).toHaveTextContent(
      "Os dados começam em 2021.",
    );
  });

  it("reservado de restos a pagar: a faixa do ano não diz que é reserva do ano", () => {
    abrir({ ...comHistorico, origemReservado: "restos_a_pagar" });
    const faixa = screen.getByTestId("contrato-so-no-ano");
    expect(faixa).toHaveTextContent("Reservado em anos anteriores");
    expect(faixa).toHaveTextContent(
      "Sem reserva nova em 2026: são contas de anos anteriores (restos a pagar).",
    );
  });

  it("aditivo negativo (supressão) reduz o valor contratado", () => {
    abrir({
      ...base,
      valorContrato: 1000,
      valorAditado: -200,
      valorContratadoComAditivos: 800,
    });
    const bloco = screen.getByTestId("contrato-valor-contratado");
    expect(bloco).toHaveTextContent("Valor contratado com aditivos");
    expect(bloco).toHaveTextContent("R$ 800,00");
  });

  it("sem a soma calculada (outra fonte), soma os aditivos no próprio bloco", () => {
    abrir({ ...base, valorContrato: 1000, valorAditado: 500 });
    expect(screen.getByTestId("contrato-valor-contratado")).toHaveTextContent(
      "R$ 1.500,00",
    );
  });

  it("pago acima do contratado ganha nota para conferir", () => {
    abrir({ ...comHistorico, percentualPagoDoContratado: 130 });
    expect(screen.getByTestId("contrato-desde-inicio")).toHaveTextContent(
      "O pago passa do valor contratado.",
    );
  });
});
