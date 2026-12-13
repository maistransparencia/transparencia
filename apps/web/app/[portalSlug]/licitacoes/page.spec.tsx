import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { loadLicitacoesData } from "./loader";

// Sem banco nos testes de página: nenhuma cidade fica sem provedor municipal.
vi.mock("@transparencia/db", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@transparencia/db")>()),
  getPortalConfig: vi.fn().mockResolvedValue(null),
}));

type RawData = Awaited<ReturnType<typeof loadLicitacoesData>>;

const { loadLicitacoesDataMock } = vi.hoisted(() => ({
  loadLicitacoesDataMock: vi.fn(),
}));

vi.mock("./loader", () => ({
  loadLicitacoesData: loadLicitacoesDataMock,
}));

const { default: LicitacoesPage } = await import("./page");

function makeRaw(overrides: Record<string, unknown> = {}): RawData {
  return {
    portalSlug: "porciuncula-rj",
    context: {
      selectedYear: 2024,
      isCurrentYear: false,
      entidadesIds: undefined,
    },
    gaps: [],
    adesao: { quantidade: 0 },
    adesaoExterna: { quantidade: 0 },
    anomalias: { fracionamento: [] },
    modalidades: [],
    ...overrides,
  } as unknown as RawData;
}

const props = {
  params: Promise.resolve({ portalSlug: "porciuncula-rj" }),
  searchParams: Promise.resolve({}),
};

describe("LicitacoesPage", () => {
  it("happy-path: renderiza cabeçalho e KPIs com dados vazios (sem crash)", async () => {
    loadLicitacoesDataMock.mockResolvedValue(makeRaw());

    const element = await LicitacoesPage(props);
    render(element);

    expect(
      screen.getByRole("heading", { level: 1, name: "Licitações e contratos" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Comprado sem licitação própria"),
    ).toBeInTheDocument();
  });

  it("cidade com portal municipal não mostra a seção de compras do PNCP nem avisos do ComprasGov", async () => {
    loadLicitacoesDataMock.mockResolvedValue(makeRaw());

    const { container } = render(await LicitacoesPage(props));

    expect(container.querySelector("#compras-pncp")).toBeNull();
    expect(screen.queryByTestId("aviso-somente-comprasgov")).toBeNull();
    expect(screen.queryByTestId("aviso-compras-pncp-e-comprasgov")).toBeNull();
  });

  it("destaque: licitações ativas e total empenhado em contratos vigentes", async () => {
    loadLicitacoesDataMock.mockResolvedValue(
      makeRaw({
        licitacoesEmAndamento: [
          { situacao: "Em andamento", situacaoCodigo: "em_andamento" },
          { situacao: "Aberta", situacaoCodigo: "nao_informada" },
          { situacao: "Homologada", situacaoCodigo: "homologada" },
        ],
        contratosServicosVigentes: [
          { totalEmpenhado: 1000 },
          { totalEmpenhado: 500 },
        ],
      }),
    );
    render(await LicitacoesPage(props));
    expect(screen.getByTestId("licitacoes-destaque")).toHaveTextContent("2");
    expect(
      screen.getByTestId("licitacoes-destaque-empenhado"),
    ).toHaveTextContent(/contratos vigentes em 2024/);
  });

  it("destaque: ano atual usa 'agora' e 'já'", async () => {
    loadLicitacoesDataMock.mockResolvedValue(
      makeRaw({
        context: { selectedYear: 2024, isCurrentYear: true },
      }),
    );
    render(await LicitacoesPage(props));
    expect(screen.getByText(/ativas agora\?/)).toBeInTheDocument();
    expect(document.querySelectorAll(".stat-value-lg")).toHaveLength(1);
    expect(screen.getByText(/Quanto já foi reservado/)).toBeInTheDocument();
  });

  it("destaque: ano passado evita 'agora' e 'já'", async () => {
    loadLicitacoesDataMock.mockResolvedValue(makeRaw());
    render(await LicitacoesPage(props));
    expect(screen.getByText(/estiveram ativas em 2024\?/)).toBeInTheDocument();
    expect(screen.getByText(/Quanto foi reservado/)).toBeInTheDocument();
  });

  it("destaque: sem contratos vigentes mostra estado neutro", async () => {
    loadLicitacoesDataMock.mockResolvedValue(makeRaw());
    render(await LicitacoesPage(props));
    expect(
      screen.getByTestId("licitacoes-destaque-empenhado"),
    ).toHaveTextContent("sem contratos vigentes em 2024");
    expect(screen.getByTestId("licitacoes-destaque")).toHaveTextContent(
      "nenhuma licitação ativa em 2024",
    );
  });

  it("não exibe alerta de fracionamento quando não há casos", async () => {
    loadLicitacoesDataMock.mockResolvedValue(makeRaw());

    const element = await LicitacoesPage(props);
    render(element);

    expect(screen.queryByText(/de possível/)).not.toBeInTheDocument();
  });

  it("a seção de contratos acima do limite só aparece quando há contratos", async () => {
    loadLicitacoesDataMock.mockResolvedValue(makeRaw());
    const vazia = render(await LicitacoesPage(props));
    expect(
      screen.queryByText("Quais contratos passaram do limite sem licitação?"),
    ).not.toBeInTheDocument();
    vazia.unmount();

    loadLicitacoesDataMock.mockResolvedValue(
      makeRaw({
        gaps: [
          {
            acimaLimite: true,
            fornecedor: "Fornecedor X",
            valorContrato: 100000,
            periodo: "01/2024",
          },
        ],
      }),
    );
    render(await LicitacoesPage(props));
    expect(
      screen.getByText("Quais contratos passaram do limite sem licitação?"),
    ).toBeInTheDocument();
  });

  it("exibe alerta de fracionamento quando há dados", async () => {
    loadLicitacoesDataMock.mockResolvedValue(
      makeRaw({
        gaps: [
          {
            acimaLimite: true,
            fornecedor: "Fornecedor X",
            valorContrato: 100000,
            periodo: "01/2024",
          },
        ],
        anomalias: {
          fracionamento: [
            { fornecedor: "Fornecedor X" },
            { fornecedor: "Fornecedor X" },
            { fornecedor: "Fornecedor X" },
          ],
        },
        modalidades: [
          {
            modalidade: "Pregão",
            valorTotal: 1000,
            quantidade: 3,
            percentual_valor: 100,
            pctValor: 100,
          },
        ],
      }),
    );

    const element = await LicitacoesPage(props);
    render(element);

    expect(
      screen.getByText(/1 caso de compra que pode ter sido dividida/),
    ).toBeInTheDocument();
  });

  it("exibe Taxa de Contratação Direta quando sem anomalia", async () => {
    loadLicitacoesDataMock.mockResolvedValue(
      makeRaw({
        modalidades: [
          { modalidade: "Pregão Eletrônico", valorTotal: 80000 },
          { modalidade: "Dispensa", valorTotal: 20000 },
        ],
        alertasRadar: [],
      }),
    );

    const element = await LicitacoesPage(props);
    render(element);

    expect(
      screen.getByText("Comprado sem licitação própria"),
    ).toBeInTheDocument();
    expect(screen.getByText(/20[.,]0%/)).toBeInTheDocument();
    expect(
      screen.queryByText("Muitas compras sem licitação própria"),
    ).not.toBeInTheDocument();
  });

  it("exibe banner contextual articulando volume financeiro e processos com links da Lei 14.133/2021", async () => {
    loadLicitacoesDataMock.mockResolvedValue(
      makeRaw({
        modalidades: [
          { modalidade: "Pregão Eletrônico", valorTotal: 25000 },
          { modalidade: "Dispensa", valorTotal: 75000 },
        ],
        alertasRadar: [
          {
            tipoAnomalia: "concentracao_dispensa",
            valorObservado: 75,
            valorEsperado: 30,
          },
        ],
      }),
    );

    const element = await LicitacoesPage(props);
    render(element);

    expect(
      screen.getByText("Comprado sem licitação própria"),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/75[.,]0%/).length).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByText("Muitas compras sem licitação própria"),
    ).toBeInTheDocument();

    const linkArt74 = screen.getByRole("link", {
      name: /Art\. 74 da Lei Federal nº 14\.133\/2021/i,
    });
    expect(linkArt74).toBeInTheDocument();
    expect(linkArt74).toHaveAttribute(
      "href",
      "https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2021/lei/l14133.htm#art74",
    );

    const linkArt75 = screen.getByRole("link", {
      name: /Art\. 75 da Lei Federal nº 14\.133\/2021/i,
    });
    expect(linkArt75).toBeInTheDocument();
    expect(linkArt75).toHaveAttribute(
      "href",
      "https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2021/lei/l14133.htm#art75",
    );

    const linkArt86 = screen.getByRole("link", {
      name: /Art\. 86 da Lei Federal nº 14\.133\/2021/i,
    });
    expect(linkArt86).toBeInTheDocument();
    expect(linkArt86).toHaveAttribute(
      "href",
      "https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2021/lei/l14133.htm#art86",
    );

    expect(
      screen.getByText(/Compras sem licitação própria somam/),
    ).toBeInTheDocument();
    expect(screen.queryByText(/card acima/)).not.toBeInTheDocument();
  });

  it("não exibe alerta quando entidade filtrada possui contratação direta baixa", async () => {
    loadLicitacoesDataMock.mockResolvedValue(
      makeRaw({
        context: {
          selectedYear: 2024,
          isCurrentYear: false,
          entidadesIds: ["2"],
        },
        modalidades: [
          { modalidade: "Pregão Eletrônico", valorTotal: 90000 },
          { modalidade: "Dispensa", valorTotal: 10000 },
        ],
        alertasRadar: [
          {
            tipoAnomalia: "concentracao_dispensa",
            valorObservado: 85,
            valorEsperado: 40,
          },
        ],
      }),
    );

    const propsComEntidade = {
      ...props,
      searchParams: Promise.resolve({ entidades: "2" }),
    };

    const element = await LicitacoesPage(propsComEntidade);
    render(element);

    expect(
      screen.getByText("Comprado sem licitação própria"),
    ).toBeInTheDocument();
    expect(screen.getByText(/10[.,]0%/)).toBeInTheDocument();
    expect(
      screen.queryByText("Muitas compras sem licitação própria"),
    ).not.toBeInTheDocument();
  });

  it("exibe alerta contextualizado para a entidade quando contratação direta for anômala", async () => {
    loadLicitacoesDataMock.mockResolvedValue(
      makeRaw({
        context: {
          selectedYear: 2024,
          isCurrentYear: false,
          entidadesIds: ["7"],
        },
        modalidades: [
          { modalidade: "Pregão Eletrônico", valorTotal: 40000 },
          { modalidade: "Dispensa", valorTotal: 60000 },
        ],
        alertasRadar: [
          {
            tipoAnomalia: "concentracao_dispensa",
            valorObservado: 85,
            valorEsperado: 40,
          },
        ],
      }),
    );

    const propsComEntidade = {
      ...props,
      searchParams: Promise.resolve({ entidades: "7" }),
    };

    const element = await LicitacoesPage(propsComEntidade);
    render(element);

    expect(
      screen.getByText("Comprado sem licitação própria"),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/60[.,]0%/).length).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByText(/Nas entidades selecionadas, 60,0% do valor apurado/),
    ).toBeInTheDocument();
  });

  it("renderiza a seção de Licitações Abertas e em Andamento com lista de processos", async () => {
    loadLicitacoesDataMock.mockResolvedValue(
      makeRaw({
        licitacoesEmAndamento: [
          {
            licitacaoId: "lic-and-1",
            licitacaoNumero: "042/2024",
            objeto: "Contratação de empresa para reforma de pontes",
            modalidade: "concorrencia",
            valor: 450000,
            valorEstimado: 450000,
            entidadeNome: "Secretaria de Obras",
            dataAbertura: "2024-10-15",
          },
        ],
      }),
    );

    const element = await LicitacoesPage(props);
    render(element);

    expect(
      screen.getByText("O que a Prefeitura está comprando por licitação?"),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/042\/2024/).length).toBeGreaterThanOrEqual(1);
    fireEvent.click(
      screen.getAllByRole("button", { name: "Expandir detalhes da linha" })[0],
    );
    expect(
      screen.getAllByText(/Secretaria de Obras/).length,
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getAllByText("Contratação de empresa para reforma de pontes")
        .length,
    ).toBeGreaterThanOrEqual(1);
  });

  it("repassa itensByLicitacao para LicitacoesEmAndamentoSection permitindo abrir modal de itens", async () => {
    loadLicitacoesDataMock.mockResolvedValue(
      makeRaw({
        licitacoesEmAndamento: [
          {
            licitacaoId: "lic-and-1",
            licitacaoNumero: "042/2024",
            objeto: "Contratação de empresa para reforma de pontes",
            modalidade: "concorrencia",
            valor: 450000,
            valorEstimado: 450000,
            entidadeNome: "Secretaria de Obras",
            dataAbertura: "2024-10-15",
            fonteObjeto: "pncp",
            linkSistemaOrigem: "https://pncp.gov.br/app/editais/123/2024/1",
          },
        ],
        itensByLicitacao: {
          "042/2024": [
            {
              itemId: "item-1",
              portalSlug: "porciuncula-rj",
              ano: 2024,
              licitacaoNumero: "042/2024",
              numeroItem: 1,
              descricao: "Viga pré-moldada de concreto",
              quantidade: 50,
              unidadeMedida: "UN",
              valorUnitarioEstimado: 1000,
              valorTotalEstimado: 50000,
              valorUnitarioHomologado: 900,
              valorTotalHomologado: 45000,
              percentualDesconto: 10,
              fornecedorNome: "Construtora Alfa LTDA",
              fornecedorCpfCnpj: "12.345.678/0001-00",
              situacaoItem: "adjudicado",
            },
          ],
        },
      }),
    );

    const element = await LicitacoesPage(props);
    render(element);

    fireEvent.click(
      screen.getAllByRole("button", { name: "Expandir detalhes da linha" })[0],
    );
    expect(
      screen.getAllByRole("link", { name: /sala de disputa/i })[0],
    ).toHaveAttribute("href", "https://pncp.gov.br/app/editais/123/2024/1");
    expect(
      screen.getAllByRole("button", { name: /ver detalhes/i })[0],
    ).toBeInTheDocument();
  });

  it("renderiza a barra de busca no topo, antes dos destaques", async () => {
    loadLicitacoesDataMock.mockResolvedValue(makeRaw());

    const element = await LicitacoesPage(props);
    render(element);

    const busca = screen.getByRole("button", {
      name: /abrir busca global de licitações e contratos/i,
    });
    const destaque = screen.getByTestId("licitacoes-destaque");
    expect(
      busca.compareDocumentPosition(destaque) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("renderiza a seção de contratos de serviços vigentes quando há contratos nos dados", async () => {
    loadLicitacoesDataMock.mockResolvedValue(
      makeRaw({
        contratosServicosVigentes: [
          {
            contratoServicoId: "1",
            portalSlug: "porciuncula-rj",
            ano: 2024,
            contratoNumero: "0010/24",
            fornecedorNome: "Empresa Limpeza XYZ LTDA",
            fornecedorCnpj: "12345678000199",
            objetoDescricao: "Prestação de serviços contínuos de limpeza",
            totalEmpenhado: 50000,
            totalLiquidado: 30000,
            totalPago: 20000,
            saldoPendente: 30000,
            percentualPago: 40,
            statusExecucao: "em_execucao",
          },
        ],
      }),
    );

    const element = await LicitacoesPage(props);
    render(element);

    expect(
      screen.getByRole("heading", {
        name: "Quais contratos de serviço estão valendo?",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText("Empresa Limpeza XYZ LTDA")[0],
    ).toBeInTheDocument();
  });

  describe("lista no corpo, tabelas em Para fiscalizar", () => {
    const licitacoes = (quantidade: number) =>
      Array.from({ length: quantidade }, (_, i) => ({
        licitacaoId: `lic-${i}`,
        licitacaoNumero: `${String(i + 1).padStart(3, "0")}/2024`,
        objeto: `OBJETO ${i + 1}`,
        modalidade: "pregao_eletronico",
        situacaoCodigo: "em_andamento",
        valor: (100 - i) * 1000,
        valorEstimado: (100 - i) * 1000,
        ano: 2024,
      }));
    const contrato = (
      id: string,
      statusExecucao: "em_execucao" | "concluido",
    ) => ({
      contratoServicoId: id,
      portalSlug: "porciuncula-rj",
      ano: 2024,
      contratoNumero: `${id}/24`,
      fornecedorNome: `FORNECEDOR ${id}`,
      fornecedorCnpj: "12345678000199",
      objetoDescricao: `SERVIÇO ${id}`,
      totalEmpenhado: 50000,
      totalLiquidado: 30000,
      totalPago: 20000,
      saldoPendente: 30000,
      percentualPago: 40,
      statusExecucao,
    });

    it("corpo sem tabela nem CSV; Para fiscalizar com as duas tabelas recolhidas", async () => {
      loadLicitacoesDataMock.mockResolvedValue(
        makeRaw({
          licitacoesEmAndamento: licitacoes(37),
          contratosServicosVigentes: [contrato("1", "em_execucao")],
        }),
      );
      const { container } = render(await LicitacoesPage(props));

      const corpoLicitacoes = container.querySelector(
        "#licitacoes-em-andamento",
      ) as HTMLElement;
      const corpoContratos = container.querySelector(
        "#contratos-servicos-vigentes",
      ) as HTMLElement;
      for (const corpo of [corpoLicitacoes, corpoContratos]) {
        expect(corpo.querySelector("table")).toBeNull();
        expect(
          within(corpo).queryByRole("button", { name: /baixar csv/i }),
        ).not.toBeInTheDocument();
      }
      expect(
        within(corpoLicitacoes).getAllByTestId("licitacao-linha"),
      ).toHaveLength(5);
      expect(
        within(corpoLicitacoes).getByRole("link", {
          name: "Ver todas as 37 licitações",
        }),
      ).toHaveAttribute("href", "#todas-licitacoes");
      expect(
        within(corpoContratos).getByRole("link", {
          name: "Ver na tabela completa",
        }),
      ).toHaveAttribute("href", "#todos-contratos");

      const zona = container.querySelector("#para-fiscalizar") as HTMLElement;
      const todasLicitacoes = zona.querySelector(
        "#todas-licitacoes",
      ) as HTMLElement;
      const todosContratos = zona.querySelector(
        "#todos-contratos",
      ) as HTMLElement;
      expect(todasLicitacoes.querySelector("details")).not.toHaveAttribute(
        "open",
      );
      expect(todosContratos.querySelector("details")).not.toHaveAttribute(
        "open",
      );
      expect(todasLicitacoes.querySelector("table")).not.toBeNull();
      expect(todosContratos.querySelector("table")).not.toBeNull();
      expect(todasLicitacoes).toHaveTextContent(
        "Quais são todas as licitações em andamento?",
      );
      expect(todasLicitacoes).toHaveTextContent(
        "37 licitações, com ordem por coluna e planilha para baixar",
      );
      // A busca do topo já procura licitações e contratos; as tabelas não têm busca própria.
      expect(
        todasLicitacoes.querySelector(
          'input[type="search"], input[placeholder^="Buscar"]',
        ),
      ).toBeNull();
      expect(
        todosContratos.querySelector(
          'input[type="search"], input[placeholder^="Buscar"]',
        ),
      ).toBeNull();
      expect(todosContratos).toHaveTextContent(
        "1 contrato, com filtro pela situação e planilha para baixar",
      );
      expect(zona).toHaveTextContent(
        "as listas completas de licitações e contratos (com planilha para baixar)",
      );

      const ids = Array.from(container.querySelectorAll("[id]")).map(
        (el) => el.id,
      );
      expect(new Set(ids).size).toBe(ids.length);
    });

    it("sem licitações: mensagem no corpo e nenhum item de licitações na zona", async () => {
      loadLicitacoesDataMock.mockResolvedValue(
        makeRaw({
          licitacoesEmAndamento: [],
          contratosServicosVigentes: [contrato("1", "em_execucao")],
        }),
      );
      const { container } = render(await LicitacoesPage(props));
      expect(
        screen.getByText(/Nenhuma licitação em andamento ou aberta/),
      ).toBeInTheDocument();
      expect(container.querySelector("#todas-licitacoes")).toBeNull();
      expect(container.querySelector("#todos-contratos")).not.toBeNull();
    });

    it("deep link ?numero= abre a tabela de licitações; ?contratoNumero= a de contratos", async () => {
      loadLicitacoesDataMock.mockResolvedValue(
        makeRaw({
          licitacoesEmAndamento: licitacoes(30),
          contratosServicosVigentes: [contrato("1", "em_execucao")],
        }),
      );
      const comNumero = render(
        await LicitacoesPage({
          ...props,
          searchParams: Promise.resolve({ numero: "030/2024" }),
        }),
      );
      expect(
        comNumero.container.querySelector("#todas-licitacoes details"),
      ).toHaveAttribute("open");
      expect(
        comNumero.container.querySelector("#todos-contratos details"),
      ).not.toHaveAttribute("open");
      comNumero.unmount();

      const comContrato = render(
        await LicitacoesPage({
          ...props,
          searchParams: Promise.resolve({ contratoNumero: "1/24" }),
        }),
      );
      expect(
        comContrato.container.querySelector("#todos-contratos details"),
      ).toHaveAttribute("open");
    });

    it("só contratos concluídos: corpo diz que nenhum está em execução e leva aos 3", async () => {
      loadLicitacoesDataMock.mockResolvedValue(
        makeRaw({
          contratosServicosVigentes: [
            contrato("1", "concluido"),
            contrato("2", "concluido"),
            contrato("3", "concluido"),
          ],
        }),
      );
      const { container } = render(await LicitacoesPage(props));
      const corpo = container.querySelector(
        "#contratos-servicos-vigentes",
      ) as HTMLElement;
      expect(corpo).toHaveTextContent(
        "Nenhum contrato de serviço está em execução",
      );
      expect(
        within(corpo).getByRole("link", { name: "Ver todos os 3 contratos" }),
      ).toBeInTheDocument();
    });

    it("descrição das licitações não diz mais que itens e descrição vêm do PNCP", async () => {
      loadLicitacoesDataMock.mockResolvedValue(
        makeRaw({ licitacoesEmAndamento: licitacoes(1) }),
      );
      render(await LicitacoesPage(props));
      expect(
        screen.getByText(/que traz a lista de itens quando tem a compra/),
      ).toBeInTheDocument();
      expect(screen.queryByText(/Art\. 174/)).not.toBeInTheDocument();
    });
  });

  describe("compra sem licitação própria em duas colunas", () => {
    it("mostra a proporção com régua e as contagens em lista, sem o indicador de pagamentos reservados", async () => {
      loadLicitacoesDataMock.mockResolvedValue(
        makeRaw({
          adesao: { quantidade: 10 },
          adesaoExterna: { quantidade: 353 },
          gaps: Array.from({ length: 11 }, (_, i) => ({
            licitacaoId: `g${i}`,
            acimaLimite: false,
          })),
          modalidades: [
            { modalidade: "dispensa", valorTotal: 104 },
            { modalidade: "pregao", valorTotal: 896 },
          ],
        }),
      );
      render(await LicitacoesPage(props));
      const colunas = screen.getByTestId("licitacoes-sem-disputa-colunas");
      expect(
        within(colunas).getByRole("meter", {
          name: "Comprado sem licitação própria",
        }),
      ).toHaveAttribute("aria-valuetext", "10,4%");
      expect(
        within(colunas).getByRole("meter", {
          name: "Comprado sem licitação própria",
        }),
      ).toHaveAttribute("aria-valuenow", "10.4");
      const linhas = within(colunas).getAllByTestId("count-list-row");
      expect(
        linhas.map((linha) => linha.querySelector("dt")?.textContent),
      ).toEqual([
        "Acima do limite, sem licitação",
        "Sem processo de licitação",
        "Compras pela ata de outro órgão (carona)",
      ]);
      expect(within(linhas[1]).getByText("11")).toBeInTheDocument();
      expect(
        within(linhas[2]).getByText("em 353 pagamentos reservados"),
      ).toBeInTheDocument();
      expect(
        screen.queryByText("Pagamentos reservados por ata de outro órgão"),
      ).not.toBeInTheDocument();
    });

    it("pinta de alerta a contagem acima do limite quando há casos", async () => {
      loadLicitacoesDataMock.mockResolvedValue(
        makeRaw({ gaps: [{ licitacaoId: "g1", acimaLimite: true }] }),
      );
      render(await LicitacoesPage(props));
      const linha = screen
        .getAllByTestId("count-list-row")
        .find((row) => row.textContent?.includes("Acima do limite"));
      expect(within(linha as HTMLElement).getByText("1")).toHaveClass(
        "text-warn-text",
      );
    });
  });

  describe("linha de Fonte", () => {
    const fonteEmDia = {
      fonte: "portal_municipal",
      descricaoDados: "portal da Prefeitura",
      frequenciaEsperada: "diaria",
      ultimaColetaEm: "2026-11-12T08:00:00.000Z",
      situacao: "coleta_em_dia",
    };

    it("fecha cada bloco com a Fonte, sem aviso quando a fonte está em dia", async () => {
      loadLicitacoesDataMock.mockResolvedValue(
        makeRaw({ frescorFontes: [fonteEmDia] }),
      );
      render(await LicitacoesPage(props));
      const rodapes = screen.getAllByTestId("card-rodape");
      expect(rodapes.length).toBeGreaterThanOrEqual(2);
      for (const rodape of rodapes) {
        expect(rodape).toHaveTextContent("Fonte: portal da Prefeitura");
        expect(rodape).not.toHaveTextContent("Como atualizamos");
      }
      expect(
        within(screen.getByTestId("licitacoes-sem-disputa")).getByTestId(
          "card-rodape",
        ),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("link", { name: "Como atualizamos" }),
      ).not.toBeInTheDocument();
    });

    it("sem dado de frescor, não mostra linha de Fonte", async () => {
      loadLicitacoesDataMock.mockResolvedValue(makeRaw({ frescorFontes: [] }));
      render(await LicitacoesPage(props));
      expect(screen.queryByTestId("card-rodape")).not.toBeInTheDocument();
    });

    it("com fonte atrasada, mostra o aviso uma única vez, no topo", async () => {
      loadLicitacoesDataMock.mockResolvedValue(
        makeRaw({
          frescorFontes: [
            {
              ...fonteEmDia,
              ultimaColetaEm: "2026-10-01T08:00:00.000Z",
              situacao: "coleta_atrasada",
            },
          ],
        }),
      );
      render(await LicitacoesPage(props));
      const avisos = screen.getAllByText(/Não conseguimos verificar/);
      expect(avisos).toHaveLength(1);
      expect(avisos[0].closest("header")).not.toBeNull();
      expect(
        screen.getByRole("link", { name: "Como atualizamos" }),
      ).toHaveAttribute("href", "/porciuncula-rj/como-atualizamos");
    });

    it("a Fonte divide a linha com o link para a tabela completa", async () => {
      loadLicitacoesDataMock.mockResolvedValue(
        makeRaw({
          frescorFontes: [fonteEmDia],
          licitacoesEmAndamento: [
            {
              licitacaoId: "l1",
              licitacaoNumero: "001/2024",
              objeto: "COMPRA",
              situacao: "Em andamento",
            },
          ],
        }),
      );
      render(await LicitacoesPage(props));
      const lista = screen.getByTestId("licitacoes-lista").parentElement;
      const rodape = within(lista as HTMLElement).getByTestId("card-rodape");
      expect(rodape).toHaveTextContent("Fonte: portal da Prefeitura");
      expect(
        within(rodape).getByRole("link", { name: /Ver na tabela completa/ }),
      ).toHaveAttribute("href", "#todas-licitacoes");
    });
  });
});
