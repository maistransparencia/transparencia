import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { respostaObras } from "@/lib/situacao-cidade";
import type { loadObrasData } from "./loader";

type RawData = Awaited<ReturnType<typeof loadObrasData>>;

const { loadObrasDataMock } = vi.hoisted(() => ({
  loadObrasDataMock: vi.fn(),
}));

vi.mock("./loader", () => ({
  loadObrasData: loadObrasDataMock,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/porciuncula-rj/obras",
  useSearchParams: () => new URLSearchParams({ ano: "2026" }),
}));

const { default: ObrasPage } = await import("./page");

const resumoPadrao = {
  totalObras: 4,
  emExecucao: 2,
  paralisadas: 1,
  concluidas: 1,
  cadastradas: 0,
  canceladas: 0,
  valorTotalInvestimento: 4500000,
  valorEmExecucao: 2800000,
  valorParalisadas: 1200000,
  valorConcluidas: 500000,
  valorCadastradas: 0,
  percentualMedioExecucaoFisica: 62.5,
  obrasSemMedicaoCount: 0,
};

function makeRawObrasData(): RawData {
  return {
    portalSlug: "porciuncula-rj",
    portalConfig: {
      displayName: "Porciúncula",
      uf: "RJ",
      dataExtracao: "2026-10-01",
    } as unknown as Awaited<
      ReturnType<typeof import("@transparencia/db").getPortalConfig>
    >,
    context: {
      selectedYear: 2026,
      isCurrentYear: true,
    },
    filtros: {
      status: "todas",
    },
    seloFonte: null,
    resposta: respostaObras({ resumoObras: resumoPadrao, selo: null }),
    resumo: resumoPadrao,
    obras: [
      {
        idProjeto: "OBR-001",
        portalSlug: "porciuncula-rj",
        nomeObra: "Construção de Escola Modelo",
        situacao: "em_execucao",
        orgaoResponsavel: "Secretaria de Educação",
        executorNome: "Empresa Construtora Alfa",
        valorInvestimentoPrevisto: 2500000,
        percentualExecucaoFisica: 55.0,
        dataUltimaMedicao: "2026-04-10",
        latitude: -20.9634,
        longitude: -42.0408,
        motivoParalisacao: null,
        dataInicioPrevista: "2026-01-10",
        dataFimPrevista: "2026-12-20",
      },
      {
        idProjeto: "OBR-002",
        portalSlug: "porciuncula-rj",
        nomeObra: "Reforma da Ponte do Rio Carangola",
        situacao: "paralisada",
        orgaoResponsavel: "Secretaria de Obras",
        valorInvestimentoPrevisto: 1200000,
        percentualExecucaoFisica: 30.0,
        dataUltimaMedicao: "2024-02-15",
        latitude: -20.965,
        longitude: -42.042,
        motivoParalisacao: "Atraso no repasse do convênio estadual",
        dataInicioPrevista: "2023-05-01",
        dataFimPrevista: "2024-06-30",
      },
      {
        idProjeto: "OBR-003",
        portalSlug: "porciuncula-rj",
        nomeObra: "Revitalização da Praça da Matriz",
        situacao: "concluida",
        orgaoResponsavel: "Secretaria de Turismo",
        valorInvestimentoPrevisto: 500000,
        percentualExecucaoFisica: 100.0,
        dataUltimaMedicao: "2026-03-01",
        latitude: -20.961,
        longitude: -42.039,
        motivoParalisacao: null,
        dataInicioPrevista: "2025-08-01",
        dataFimPrevista: "2026-02-28",
      },
      {
        idProjeto: "OBR-004",
        portalSlug: "porciuncula-rj",
        nomeObra: "Extensão da Rede de Iluminação Rural",
        situacao: "em_execucao",
        orgaoResponsavel: "Secretaria de Agricultura",
        valorInvestimentoPrevisto: 300000,
        percentualExecucaoFisica: 15.0,
        dataUltimaMedicao: null,
        latitude: null,
        longitude: null,
        motivoParalisacao: null,
        dataInicioPrevista: null,
        dataFimPrevista: null,
      },
    ],
  };
}

describe("ObrasPage Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("abre com a pergunta, a manchete e a barra por situação; blocos com pergunta no título", async () => {
    loadObrasDataMock.mockResolvedValue(makeRawObrasData());

    const page = await ObrasPage({
      params: Promise.resolve({ portalSlug: "porciuncula-rj" }),
      searchParams: Promise.resolve({ ano: "2026" }),
    });

    render(page);

    expect(
      screen.getByRole("heading", { level: 1, name: "Obras" }),
    ).toBeInTheDocument();
    const resposta = screen.getByTestId("obras-resposta");
    expect(
      within(resposta).getByRole("heading", {
        name: "As obras da cidade estão andando?",
      }),
    ).toBeInTheDocument();
    expect(within(resposta).getByText("2 em andamento")).toBeInTheDocument();
    expect(within(resposta).getByText(/^Exercício 2026/)).toBeInTheDocument();
    expect(document.querySelectorAll(".stat-value-lg")).toHaveLength(1);
    expect(
      within(resposta).getByRole("img", { name: /Obras por situação/i }),
    ).toBeInTheDocument();
    ["Alguma obra está parada?", "Onde estão as obras?"].forEach((titulo) => {
      expect(screen.getByRole("heading", { name: titulo })).toBeInTheDocument();
    });
    expect(
      screen.getByRole("heading", {
        name: "Quanto as obras devem custar e quanto já foi feito?",
      }),
    ).toBeInTheDocument();
  });

  it("usa o mesmo nome para cada situação na barra e nos filtros da lista", async () => {
    loadObrasDataMock.mockResolvedValue(makeRawObrasData());

    const page = await ObrasPage({
      params: Promise.resolve({ portalSlug: "porciuncula-rj" }),
      searchParams: Promise.resolve({ ano: "2026" }),
    });

    render(page);

    const rotulosDaBarra = respostaObras({
      resumoObras: resumoPadrao,
      selo: null,
    }).segmentos.map((segmento) => segmento.rotulo);
    const filtros = screen.getByRole("tablist", {
      name: "Filtro por situação da obra",
    });
    rotulosDaBarra.forEach((rotulo) => {
      expect(
        within(filtros).getByRole("tab", { name: new RegExp(`^${rotulo}`) }),
      ).toBeInTheDocument();
    });
  });

  it("com obra parada, mostra a contagem, o link ao mapa filtrado e o texto de indício", async () => {
    loadObrasDataMock.mockResolvedValue(makeRawObrasData());

    const page = await ObrasPage({
      params: Promise.resolve({ portalSlug: "porciuncula-rj" }),
      searchParams: Promise.resolve({ ano: "2026" }),
    });

    render(page);

    const bloco = screen.getByTestId("obras-paradas");
    expect(
      within(bloco).getByText(/1 obra está parada no cadastro/),
    ).toBeInTheDocument();
    expect(
      within(bloco).getByRole("link", { name: "Ver no mapa" }),
    ).toHaveAttribute("href", "?ano=2026&status=paralisada#secao-mapa-obras");
    expect(
      within(bloco).getByText(
        "Obra parada é motivo para perguntar, não prova de erro.",
      ),
    ).toBeInTheDocument();
  });

  it("no bloco de valores, diz que valor e avanço são informados pela Prefeitura", async () => {
    loadObrasDataMock.mockResolvedValue(makeRawObrasData());

    const page = await ObrasPage({
      params: Promise.resolve({ portalSlug: "porciuncula-rj" }),
      searchParams: Promise.resolve({ ano: "2026" }),
    });

    render(page);

    const bloco = screen.getByTestId("obras-valores");
    expect(
      within(bloco).getByText(/informados pela Prefeitura no ObrasGov\.br/),
    ).toBeInTheDocument();
    expect(
      within(bloco).getByText("Avanço médio informado"),
    ).toBeInTheDocument();
  });

  it("sem nenhuma obra no ano, a resposta diz a causa e os blocos 1 a 3 não aparecem", async () => {
    const raw = makeRawObrasData();
    loadObrasDataMock.mockResolvedValue({
      ...raw,
      resumo: {
        ...raw.resumo,
        totalObras: 0,
        emExecucao: 0,
        paralisadas: 0,
        concluidas: 0,
        cadastradas: 0,
        canceladas: 0,
        valorTotalInvestimento: 0,
        percentualMedioExecucaoFisica: null,
      },
      obras: [],
      resposta: null,
    });

    const page = await ObrasPage({
      params: Promise.resolve({ portalSlug: "porciuncula-rj" }),
      searchParams: Promise.resolve({ ano: "2026" }),
    });

    render(page);

    expect(
      screen.getByText(/Nenhuma obra registrada no ObrasGov\.br para 2026/),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("obras-paradas")).not.toBeInTheDocument();
    expect(screen.queryByTestId("obras-valores")).not.toBeInTheDocument();
  });

  it("renderiza a seção 'Onde estão as obras' com alternância urbana/território e lista de cards", async () => {
    loadObrasDataMock.mockResolvedValue(makeRawObrasData());

    const page = await ObrasPage({
      params: Promise.resolve({ portalSlug: "porciuncula-rj" }),
      searchParams: Promise.resolve({}),
    });

    render(page);

    expect(
      screen.getByRole("heading", { name: "Onde estão as obras?" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Área urbana" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Todo o território" }),
    ).toBeInTheDocument();

    // Lista de obras
    expect(
      screen.getAllByText("Construção de Escola Modelo").length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText("Reforma da Ponte do Rio Carangola").length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText("Revitalização da Praça da Matriz").length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText("Extensão da Rede de Iluminação Rural").length,
    ).toBeGreaterThan(0);
  });

  it("permite filtrar obras por status clicando na pílula correspondente", async () => {
    loadObrasDataMock.mockResolvedValue(makeRawObrasData());

    const page = await ObrasPage({
      params: Promise.resolve({ portalSlug: "porciuncula-rj" }),
      searchParams: Promise.resolve({}),
    });

    render(page);

    const tabConcluidas = screen.getByRole("tab", { name: /Concluída/i });
    fireEvent.click(tabConcluidas);

    // Na lista de cards
    expect(
      screen.getAllByText("Revitalização da Praça da Matriz").length,
    ).toBeGreaterThan(0);
    expect(
      screen.queryByText("Construção de Escola Modelo"),
    ).not.toBeInTheDocument();
  });

  it("filtra obras por busca textual considerando nome, executor ou órgão", async () => {
    loadObrasDataMock.mockResolvedValue(makeRawObrasData());

    const page = await ObrasPage({
      params: Promise.resolve({ portalSlug: "porciuncula-rj" }),
      searchParams: Promise.resolve({}),
    });

    render(page);

    const searchInput = screen.getByLabelText("Buscar obras públicas");
    expect(searchInput).toBeInTheDocument();

    // Busca textual por nome
    fireEvent.change(searchInput, { target: { value: "ponte" } });

    expect(
      screen.getAllByText("Reforma da Ponte do Rio Carangola").length,
    ).toBeGreaterThan(0);
    expect(
      document.querySelector("#obra-item-OBR-001"),
    ).not.toBeInTheDocument();

    // Busca textual por executorNome
    fireEvent.change(searchInput, { target: { value: "Construtora Alfa" } });
    expect(
      screen.getAllByText("Construção de Escola Modelo").length,
    ).toBeGreaterThan(0);
    expect(
      document.querySelector("#obra-item-OBR-002"),
    ).not.toBeInTheDocument();

    // Busca textual por orgaoResponsavel quando executorNome também está presente
    fireEvent.change(searchInput, { target: { value: "Educação" } });
    expect(
      screen.getAllByText("Construção de Escola Modelo").length,
    ).toBeGreaterThan(0);
    expect(
      document.querySelector("#obra-item-OBR-002"),
    ).not.toBeInTheDocument();
  });

  it("exibe box expandido de detalhes com dados de previsão e fonte ObrasGov.br ao selecionar uma obra", async () => {
    loadObrasDataMock.mockResolvedValue(makeRawObrasData());

    const page = await ObrasPage({
      params: Promise.resolve({ portalSlug: "porciuncula-rj" }),
      searchParams: Promise.resolve({}),
    });

    render(page);

    const obraButtons = screen.getAllByRole("button", {
      name: /Construção de Escola Modelo/i,
    });
    fireEvent.click(obraButtons[0]);

    // Box expandido com detalhes e menção a ObrasGov.br
    expect(screen.getByText("Órgão Executor")).toBeInTheDocument();
    expect(screen.getByText("Previsão")).toBeInTheDocument();
    expect(screen.getAllByText("Última Medição").length).toBeGreaterThan(0);
    expect(
      screen.getAllByRole("link", { name: /ObrasGov\.br/ }).length,
    ).toBeGreaterThan(0);
    const cipiLink = screen.getByRole("link", {
      name: /Ver no Cadastro de Obras/i,
    });
    expect(cipiLink).toBeInTheDocument();
    expect(cipiLink).toHaveAttribute(
      "href",
      "https://cipi.economia.gov.br/cipi-frontend/acesso-livre/visao-geral-intervencao/OBR-001",
    );

    const detalhesBtns = screen.getAllByRole("button", {
      name: /Ver detalhes/i,
    });
    expect(detalhesBtns.length).toBeGreaterThan(0);
    fireEvent.click(detalhesBtns[0]);

    // Modal de Detalhes da Obra deve ser aberto
    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(
      within(dialog).getByText("Auditoria de Avanço Físico vs. Financeiro"),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText("Execução Física Oficial"),
    ).toBeInTheDocument();
  });

  it("permite alternar abas mobile entre Mapa e Lista e usar o botão flutuante de território", async () => {
    loadObrasDataMock.mockResolvedValue(makeRawObrasData());

    const page = await ObrasPage({
      params: Promise.resolve({ portalSlug: "porciuncula-rj" }),
      searchParams: Promise.resolve({}),
    });

    render(page);

    // Botões mobile Mapa e Lista
    const btnMapa = screen.getByRole("button", { name: "Mapa" });
    const btnLista = screen.getByRole("button", { name: "Lista" });
    expect(btnMapa).toBeInTheDocument();
    expect(btnLista).toBeInTheDocument();

    // No modo Mapa (padrão mobile), o carrossel horizontal de cards e instrução estão visíveis
    expect(
      screen.getByText("Deslize os cards ou toque num ponto do mapa"),
    ).toBeInTheDocument();

    // Botão flutuante de território mobile
    const floatingTerritorioBtn = screen.getByRole("button", {
      name: "Ver todo o território",
    });
    expect(floatingTerritorioBtn).toBeInTheDocument();

    // Ao clicar no botão flutuante, altera o modo para 'territorio' e atualiza o label
    fireEvent.click(floatingTerritorioBtn);
    expect(
      screen.getByRole("button", { name: "Ver área urbana" }),
    ).toBeInTheDocument();

    // Ao alternar para a aba 'Lista' no mobile
    fireEvent.click(btnLista);
    expect(
      screen.getByText("Por situação, maior valor primeiro"),
    ).toBeInTheDocument();
  });

  it("renderiza a seção de disclaimer cívico com orientação para cobrança de vereadores e link do ObrasGov.br", async () => {
    loadObrasDataMock.mockResolvedValue(makeRawObrasData());

    const page = await ObrasPage({
      params: Promise.resolve({ portalSlug: "porciuncula-rj" }),
      searchParams: Promise.resolve({}),
    });

    render(page);

    expect(
      screen.getByText("Notou obra sem contrato ou licitação vinculados?"),
    ).toBeInTheDocument();

    const btnCopiar = screen.getByRole("button", {
      name: /Copiar mensagem para cobrar vereador ou autoridade/i,
    });
    expect(btnCopiar).toBeInTheDocument();

    const disclaimerSection = screen.getByTestId("obras-sem-vinculo-conteudo");
    expect(disclaimerSection).toBeInTheDocument();

    const linkConhecerObrasGov = within(disclaimerSection).getAllByRole(
      "link",
      {
        name: /ObrasGov\.br/i,
      },
    )[0];
    expect(linkConhecerObrasGov).toHaveAttribute(
      "href",
      "https://dd-publico.serpro.gov.br/extensions/painel/ObrasgovbrIntervencao.html",
    );
  });
});
