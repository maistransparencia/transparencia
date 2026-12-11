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
