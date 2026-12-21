import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SituacaoCidadeSection } from "./situacao-cidade-section";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...resto
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...resto}>
      {children}
    </a>
  ),
}));
vi.mock("next/image", () => ({
  // biome-ignore lint/performance/noImgElement: mock de teste
  default: ({ alt }: { alt: string }) => <img alt={alt} />,
}));

const minimo = (percentualAplicado: number, limite: number) => ({
  limite,
  percentualAplicado,
  baseLegal: "Lei X",
  urlBaseLegal: "https://exemplo.gov.br/lei",
  resultado: "cumpriu",
});

const propsBase = {
  title: "Como está a cidade hoje",
  vereditos: [],
  ano: 2024,
  isCurrentYear: true,
  minimoSaude: null,
  resumoObras: {
    totalObras: 5,
    emExecucao: 2,
    paralisadas: 1,
    concluidas: 2,
    cadastradas: 0,
    canceladas: 0,
    valorTotalInvestimento: 0,
    valorEmExecucao: 0,
    valorParalisadas: 0,
    valorConcluidas: 0,
    valorCadastradas: 0,
    percentualMedioExecucaoFisica: null,
    obrasSemMedicaoCount: 0,
  },
  educacaoResumo: null,
  minimoEducacao: null,
  saudeDetailUrl: "/p/saude?ano=2024",
  obrasDetailUrl: "/p/obras?ano=2024",
  educacaoDetailUrl: "/p/educacao?ano=2024",
} as unknown as React.ComponentProps<typeof SituacaoCidadeSection>;

const comProps = (parcial: Record<string, unknown>) =>
  ({ ...propsBase, ...parcial }) as React.ComponentProps<
    typeof SituacaoCidadeSection
  >;

describe("SituacaoCidadeSection", () => {
  it("nenhum card oferece Compartilhar na home (vai para a página de detalhe)", () => {
    render(<SituacaoCidadeSection {...propsBase} />);
    expect(screen.queryByRole("button", { name: /Compartilhar/ })).toBeNull();
  });

  it("todo card termina com Fonte à esquerda e Ver detalhes à direita, com 44 px", () => {
    render(<SituacaoCidadeSection {...propsBase} />);
    const obras = screen.getByRole("article", { name: "Obras" });
    const rodape = obras.querySelector("footer") as HTMLElement;
    expect(rodape).toHaveTextContent(/Fonte:/);
    const link = within(rodape).getByRole("link", { name: "Ver detalhes" });
    expect(link).toHaveAttribute("href", "/p/obras?ano=2024");
    expect(link).toHaveClass("min-h-11");
  });

  describe("obras", () => {
    it("barra segmentada com legenda (colunas no celular, inline no desktop) e a contagem de cada situação", () => {
      render(<SituacaoCidadeSection {...propsBase} />);
      const obras = screen.getByRole("article", { name: "Obras" });
      expect(
        within(obras).getByRole("img", { name: "Obras por situação" }),
      ).toHaveClass("h-3");
      expect(within(obras).getByRole("list")).toHaveClass("md:flex-wrap");
      expect(
        within(obras).getByText("Paradas").parentElement,
      ).toHaveTextContent("1");
    });

    it("o mini mapa leva à seção do mapa e ocupa a largura do card", () => {
      render(
        <SituacaoCidadeSection
          {...comProps({ obrasCenter: [-21.2, -42.0], obrasMarkers: [] })}
        />,
      );
      const mapa = screen.getByRole("link", {
        name: "Ver no mapa interativo de obras públicas",
      });
      expect(mapa).toHaveAttribute(
        "href",
        "/p/obras?ano=2024#secao-mapa-obras",
      );
      expect(mapa).toHaveClass("w-full");
    });
  });

  describe("saúde: só o mínimo", () => {
    it("valor aplicado e barra com a marca do mínimo explicada na legenda", () => {
      render(
        <SituacaoCidadeSection
          {...comProps({ minimoSaude: minimo(40.9, 15) })}
        />,
      );
      const saude = screen.getByRole("article", { name: "Saúde" });
      expect(saude).toHaveTextContent("40,9%");
      expect(saude).toHaveTextContent("A marca é o mínimo exigido: 15,0%.");
      expect(within(saude).getByRole("meter")).toBeInTheDocument();
      expect(saude).toHaveTextContent("SIOPS");
      expect(saude).not.toHaveTextContent("LC 141");
    });

    it("sem mínimo, o card de saúde não existe", () => {
      render(<SituacaoCidadeSection {...propsBase} />);
      expect(screen.queryByRole("article", { name: "Saúde" })).toBeNull();
    });
  });

  describe("educação", () => {
    const educacaoResumo = {
      notaIdebTexto: "5,7",
      notaAnteriorValorTexto: "5,4",
      evolucaoTom: "destaque",
      metaTexto: null,
      rankingFraseEstado: "1º entre 92 municípios do estado no Ideb",
    };

    it("Ideb com posição e, no mesmo card, o bloco do mínimo com h4 e barra", () => {
      render(
        <SituacaoCidadeSection
          {...comProps({ educacaoResumo, minimoEducacao: minimo(27, 25) })}
        />,
      );
      const card = screen.getByRole("article", { name: "Educação" });
      expect(card).toHaveTextContent("5,7");
      expect(card).toHaveTextContent(
        "1º entre 92 municípios do estado no Ideb",
      );
      expect(
        within(card).getByRole("heading", {
          level: 4,
          name: "E a Prefeitura aplica o mínimo exigido?",
        }),
      ).toBeInTheDocument();
      expect(within(card).getByRole("meter")).toBeInTheDocument();
    });

    it("sem mínimo, só o bloco do Ideb", () => {
      render(<SituacaoCidadeSection {...comProps({ educacaoResumo })} />);
      const card = screen.getByRole("article", { name: "Educação" });
      expect(within(card).queryByRole("heading", { level: 4 })).toBeNull();
    });
  });

  describe("gasto com pessoal", () => {
    const lrfPessoal = {
      ano: 2024,
      periodo: 3,
      periodicidade: "quadrimestral",
      percentualDespesaPessoal: 52.95,
      despesaPessoal12Meses: 123_000_000,
      receitaCorrenteLiquidaAjustada: 232_000_000,
      statusLrf: "prudencial",
      limites: { maximo: 54, prudencial: 51.3, alerta: 48.6 },
    };

    it("um valor, duas marcas (prudencial em warn e máximo em ink) com legenda e contexto em R$", () => {
      render(
        <SituacaoCidadeSection
          {...comProps({ lrfPessoal, lrfDetailUrl: "/p/pessoal" })}
        />,
      );
      const card = screen.getByRole("article", { name: "Gasto com pessoal" });
      expect(card).toHaveTextContent("52,95%");
      expect(
        card.querySelector('[data-testid="threshold-meter-secondary-marker"]'),
      ).toHaveClass("bg-warn-fill");
      expect(
        card.querySelector('[data-testid="threshold-meter-marker"]'),
      ).toHaveClass("bg-ink");
      expect(card).toHaveTextContent("limite prudencial: 51,30%");
      expect(card).toHaveTextContent("limite máximo da lei: 54,00%");
      expect(card).toHaveTextContent(
        /em gasto com pessoal, para uma receita corrente líquida de/,
      );
      expect(card.querySelectorAll('[role="meter"]')).toHaveLength(1);
    });
  });

  describe("licitações e contratos", () => {
    const modelo = (parcial: Record<string, unknown> = {}) => ({
      pergunta: "O que a Prefeitura está comprando agora?",
      manchete: "2 licitações em aberto",
      linhas: [
        {
          chave: "a-0",
          licitacaoId: "a",
          objeto: "Compra de merenda",
          situacaoTexto: "Em andamento",
          situacaoCodigo: "em_andamento",
          valor: 1500,
        },
        {
          chave: "b-1",
          licitacaoId: "b",
          objeto: "Reforma da escola",
          situacaoTexto: "Em andamento",
          situacaoCodigo: "em_andamento",
          valor: 0,
        },
        {
          chave: "c-2",
          licitacaoId: "c",
          objeto: "Serviço sem valor",
          situacaoTexto: "Em andamento",
          situacaoCodigo: "em_andamento",
          valor: null,
        },
      ],
      taxaSemLicitacaoPropria: 12.5,
      taxaEhEstimativa: false,
      taxaTexto: "12,5%",
      resumo: { veredito: "licitações em aberto", valor: "2" },
      ...parcial,
    });
    const renderCard = (parcial: Record<string, unknown> = {}) =>
      render(
        <SituacaoCidadeSection
          {...comProps({
            licitacoesHome: modelo(parcial),
            licitacoesDetailUrl: "/p/licitacoes?ano=2024",
            licitacoesFonteLinha: {
              source: "portal da Prefeitura",
              dataUntil: "novembro de 2024",
            },
          })}
        />,
      );

    it("lista as linhas com objeto, situação e valor; valor 0 aparece como R$ 0 e só a ausência vira Não divulgado", () => {
      renderCard();
      const card = screen.getByRole("article", {
        name: "Licitações e contratos",
      });
      const linhas = within(card).getAllByTestId("licitacoes-home-linha");
      expect(linhas).toHaveLength(3);
      expect(linhas[0]).toHaveTextContent("Compra de merenda");
      expect(linhas[1]).toHaveTextContent(/R\$\s*0/);
      expect(linhas[1]).not.toHaveTextContent("Não divulgado");
      expect(linhas[2]).toHaveTextContent("Não divulgado");
    });

    it("rodapé: fonte do portal com o período, e a ação para /licitacoes", () => {
      renderCard();
      const card = screen.getByRole("article", {
        name: "Licitações e contratos",
      });
      const rodape = card.querySelector("footer") as HTMLElement;
      expect(rodape).toHaveTextContent("Fonte: portal da Prefeitura");
      expect(rodape).toHaveTextContent("dados até novembro de 2024");
      expect(rodape).not.toHaveTextContent(/PNCP/);
      expect(
        within(rodape).getByRole("link", {
          name: "Ver licitações e contratos",
        }),
      ).toHaveAttribute("href", "/p/licitacoes?ano=2024");
    });

    it("régua com a nota normal; com taxa estimada, a nota diz que é estimativa", () => {
      const { unmount } = renderCard();
      expect(
        screen.getByText(/do valor das compras do ano/),
      ).toBeInTheDocument();
      expect(screen.queryByText(/Estimativa do portal/)).toBeNull();
      unmount();
      renderCard({ taxaEhEstimativa: true });
      expect(screen.getByText(/Estimativa do portal/)).toBeInTheDocument();
    });

    it("sem taxa, a régua some; sem linhas, só a régua", () => {
      renderCard({ taxaSemLicitacaoPropria: null, taxaTexto: null });
      expect(screen.queryByText("Comprado sem licitação própria")).toBeNull();
    });
  });
});
