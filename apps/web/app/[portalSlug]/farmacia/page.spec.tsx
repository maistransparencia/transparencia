import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { StatusFarmaciaCard } from "@/lib/situacao-cidade";

const { loadFarmaciaDataMock } = vi.hoisted(() => ({
  loadFarmaciaDataMock: vi.fn(),
}));

vi.mock("./loader", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./loader")>()),
  loadFarmaciaData: loadFarmaciaDataMock,
}));
vi.mock("@/lib/metadata", () => ({ createPortalMetadata: vi.fn() }));
vi.mock("next/dynamic", () => ({
  default: () =>
    function MapaMock() {
      return <div data-testid="mapa-mock" />;
    },
}));

const { default: FarmaciaPage } = await import("./page");
const { PERGUNTA_REMEDIOS, respostaFarmacia } = await import(
  "@/lib/situacao-cidade"
);

function makeRaw(
  farmacia: Record<string, unknown>,
  busca = "",
  foraDaBaseNacional = false,
) {
  const status = (farmacia.status ?? "conforme") as StatusFarmaciaCard;
  return {
    resposta: respostaFarmacia({
      status,
      foraDaBaseNacional: foraDaBaseNacional && status === "indisponivel",
      dataAtualizacao: "2026-10-18",
      busca,
      buscaMinimoCaracteres: 2,
      totalUnidadesAtivas: status === "conforme" ? 4 : 0,
      totalUnidadesComBusca: Number(farmacia.totalUnidades ?? 0),
    }),
    seloFonte: null,
    foraDaBaseNacional,
    portalSlug: "portal_x",
    portalName: "Prefeitura X",
    context: { busca },
    farmacia: {
      status: "conforme",
      dataColeta: "2026-10-20",
      dataPosicaoMaisRecente: "2026-10-18",
      diasDesdePosicaoMaisRecente: 2,
      totalUnidades: 0,
      totalQuantidadeEstoque: 0,
      totalApresentacoes: 0,
      unidades: [],
      remedios: [],
      ...farmacia,
    },
    sentinelas:
      farmacia.status === undefined || farmacia.status === "conforme"
        ? {
            totalUnidadesAtivas: 4,
            indicadores: {
              totalEssenciais: 1,
              essenciaisNoEstoque: 1,
              essenciaisSomenteCombinacao: 0,
              essenciaisSemRegistro: 0,
            },
            sentinelas: [
              {
                codigoPrincipioAtivo: "losartana",
                nomePrincipioAtivo: "Losartana",
                termoBusca: "losartana",
                grupoTerapeutico: "cardiovascular",
                ordemExibicao: 1,
                destaqueCardInicial: true,
                unidadesComRegistro: 3,
                unidadesSomenteCombinacao: 0,
              },
            ],
          }
        : {
            totalUnidadesAtivas: 0,
            indicadores: {
              totalEssenciais: 0,
              essenciaisNoEstoque: 0,
              essenciaisSomenteCombinacao: 0,
              essenciaisSemRegistro: 0,
            },
            sentinelas: [],
          },
  };
}

const comIndice = (farmacia: Record<string, unknown>) => ({
  ...makeRaw(farmacia),
  context: { busca: "", letra: "", letrasVisiveis: 6, itensVisiveis: 25 },
  indice: {
    status: farmacia.status ?? "conforme",
    totalUnidades: 4,
    letrasDisponiveis: ["A"],
    totalLetras: 1,
    letras: [
      {
        letra: "A",
        totalMedicamentos: 1,
        medicamentos: [
          { nomeMedicamento: "Amoxicilina", unidadesComEstoque: 2 },
        ],
      },
    ],
  },
});

const props = {
  params: Promise.resolve({ portalSlug: "portal_x" }),
  searchParams: Promise.resolve({}),
};

const unidadeDipirona = {
  totalUnidades: 1,
  totalQuantidadeEstoque: 10,
  totalApresentacoes: 1,
  unidades: [
    {
      idUnidade: "1",
      nomeUnidade: "UBS CENTRO",
      enderecoUnidade: null,
      telefoneUnidade: null,
      latitudeUnidade: -20.9,
      longitudeUnidade: -42,
      totalQuantidadeEstoque: 10,
      medicamentos: [
        {
          nomeMedicamento: "Dipirona",
          quantidadeEstoque: 10,
          dataPosicaoEstoque: "2026-10-18",
        },
      ],
    },
  ],
  remedios: [
    {
      nomeMedicamento: "Dipirona",
      totalQuantidadeEstoque: 10,
      totalUnidadesComEstoque: 1,
      unidades: [{ idUnidade: "1", quantidadeEstoque: 10 }],
    },
  ],
};

describe("FarmaciaPage", () => {
  it("conforme sem busca: pergunta da home, número de unidades, busca e um único stat-value-lg", async () => {
    loadFarmaciaDataMock.mockResolvedValue(makeRaw({}));
    const { container } = render(await FarmaciaPage(props));
    expect(
      screen.getByRole("heading", { level: 1, name: "Farmácia SUS" }),
    ).toBeInTheDocument();
    const h2s = screen.getAllByRole("heading", { level: 2 });
    expect(h2s[0]).toHaveTextContent(PERGUNTA_REMEDIOS);
    expect(
      screen.getByText("Lista de estoque de 18/10/2026"),
    ).toBeInTheDocument();
    expect(screen.getByText("4")).toHaveClass("stat-value-lg");
    expect(
      screen.getByText("unidades informaram a lista de estoque mais recente"),
    ).toBeInTheDocument();
    expect(container.querySelectorAll(".stat-value-lg")).toHaveLength(1);
    expect(
      screen.getByRole("search", { name: "Busca de remédios" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Losartana" })).toHaveAttribute(
      "href",
      "/portal_x/farmacia?q=losartana#resultados",
    );
    expect(screen.queryByText("Fonte dos dados")).toBeNull();
    expect(screen.queryByTestId("mapa-mock")).toBeNull();
  });

  it("a busca fica dentro da Resposta, depois do número", async () => {
    loadFarmaciaDataMock.mockResolvedValue(makeRaw({}));
    render(await FarmaciaPage(props));
    const resposta = screen.getByTestId("farmacia-resposta");
    const busca = screen.getByRole("search", { name: "Busca de remédios" });
    expect(resposta).toContainElement(busca);
    expect(
      screen.getByText("4").compareDocumentPosition(busca) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("a linha de Fonte cita a BNAFAR sem Hórus e oferece a planilha", async () => {
    loadFarmaciaDataMock.mockResolvedValue(makeRaw({}));
    render(await FarmaciaPage(props));
    const resposta = screen.getByTestId("farmacia-resposta");
    expect(resposta).toHaveTextContent("BNAFAR (Ministério da Saúde)");
    expect(resposta).not.toHaveTextContent(/Hórus/);
    expect(
      screen.getAllByRole("button", { name: /Baixar a lista de estoque/ })
        .length,
    ).toBeGreaterThan(0);
  });

  it("o A–Z fica visível no corpo, logo depois da busca, e #indice aponta para ele", async () => {
    loadFarmaciaDataMock.mockResolvedValue(comIndice({}));
    const { container } = render(await FarmaciaPage(props));
    const indice = container.querySelector("#indice");
    expect(indice).not.toBeNull();
    expect(indice?.closest("details")).toBeNull();
    expect(indice?.closest("#para-fiscalizar")).toBeNull();
    expect(
      screen.getByRole("heading", {
        name: "Não sei o nome do remédio. Como procuro?",
      }),
    ).toBeInTheDocument();
    const busca = screen.getByRole("search", { name: "Busca de remédios" });
    expect(
      busca.compareDocumentPosition(indice as Element) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    const essenciais = screen.getByText(
      "Os remédios essenciais aparecem na lista de estoque?",
    );
    expect(
      (indice as Element).compareDocumentPosition(essenciais) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("conforme sem lotes a vencer: Para fiscalizar traz só a planilha", async () => {
    loadFarmaciaDataMock.mockResolvedValue(makeRaw({}));
    const { container } = render(await FarmaciaPage(props));
    const zona = container.querySelector("#para-fiscalizar");
    expect(zona).not.toBeNull();
    expect(zona?.querySelector("#planilha-estoque")).not.toBeNull();
    expect(zona?.querySelector("#lotes-a-vencer")).toBeNull();
  });

  it("fora de conforme: sem A–Z", async () => {
    loadFarmaciaDataMock.mockResolvedValue(comIndice({ status: "apagao" }));
    const { container } = render(await FarmaciaPage(props));
    expect(container.querySelector("#para-fiscalizar")).toBeNull();
    expect(container.querySelector("#indice")).toBeNull();
  });

  it("conforme com busca: número 'N de M', resultados por unidade, mapa e Nenhum 0", async () => {
    loadFarmaciaDataMock.mockResolvedValue(makeRaw(unidadeDipirona, "dip"));
    render(await FarmaciaPage(props));
    expect(screen.getByText("1 de 4")).toHaveClass("stat-value-lg");
    expect(
      screen.getByText("unidades com “dip” na lista de estoque"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Em quais unidades aparece “dip”?" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Ubs Centro")).toBeInTheDocument();
    expect(screen.getByTestId("mapa-mock")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "1 de 4 unidades com “dip” na lista de estoque",
    );
  });

  it("busca sem resultado: 'Nenhuma' em tinta, sem '0' e sem afirmar falta", async () => {
    loadFarmaciaDataMock.mockResolvedValue(makeRaw({}, "xyz"));
    render(await FarmaciaPage(props));
    const numero = screen.getByText("Nenhuma");
    expect(numero).toHaveClass("stat-value-lg", "text-ink");
    expect(screen.queryByText("0")).toBeNull();
    expect(
      screen.getAllByText(/Isso não prova que falta/).length,
    ).toBeGreaterThan(0);
    expect(screen.queryByTestId("mapa-mock")).toBeNull();
    expect(screen.getByRole("link", { name: "de A a Z" })).toHaveAttribute(
      "href",
      "/portal_x/farmacia#indice",
    );
    expect(screen.queryByTestId("mapa-mock")).toBeNull();
  });

  it("conforme: bloco dos essenciais com pergunta, resumo e lista", async () => {
    loadFarmaciaDataMock.mockResolvedValue(makeRaw({}));
    render(await FarmaciaPage(props));
    expect(
      screen.getByText("Os remédios essenciais aparecem na lista de estoque?"),
    ).toBeInTheDocument();
    expect(screen.getByText("3 de 4 unidades")).toBeInTheDocument();
    expect(
      screen.getByText("Essenciais na lista de estoque"),
    ).toBeInTheDocument();
  });

  it("lista parada: traço, data, bloco neutro com pedido opcional e sem busca", async () => {
    loadFarmaciaDataMock.mockResolvedValue(makeRaw({ status: "apagao" }));
    const { container } = render(await FarmaciaPage(props));
    expect(screen.getByText("—")).toHaveClass("stat-value-lg");
    expect(
      screen.getByText(
        "A lista de estoque desta cidade não foi atualizada desde 18/10/2026",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Por que não vemos o estoque?" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Copiar pedido de informação/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Compartilhar no WhatsApp/ }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("search")).toBeNull();
    expect(screen.queryByText(/essenciais/)).toBeNull();
    expect(container.textContent).not.toMatch(/descumpr|Hórus|infra[çc]ão/i);
  });

  it("indisponivel por falha: traço, causa e seção de direitos, sem busca", async () => {
    loadFarmaciaDataMock.mockResolvedValue(makeRaw({ status: "indisponivel" }));
    render(await FarmaciaPage(props));
    expect(screen.getByText("—")).toBeInTheDocument();
    expect(
      screen.getByText(/não estão disponíveis no momento/),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Quem pode retirar remédio na Farmácia SUS?"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/base nacional/)).toBeNull();
    expect(screen.queryByRole("search")).toBeNull();
  });

  it("indisponivel fora da base nacional: diz isso, sem instabilidade, obrigação ou acusação", async () => {
    loadFarmaciaDataMock.mockResolvedValue(
      makeRaw({ status: "indisponivel" }, "", true),
    );
    render(await FarmaciaPage(props));
    const aviso = screen.getByText(
      "O estoque de medicamentos desta cidade não aparece na base nacional.",
    );
    expect(aviso).toBeInTheDocument();
    expect(screen.queryByText(/não estão disponíveis/)).toBeNull();
    expect(
      screen.queryByText("Quem pode retirar remédio na Farmácia SUS?"),
    ).toBeNull();
    const resposta = screen.getByTestId("farmacia-resposta");
    expect(resposta.textContent).not.toMatch(/obrigat|descumpr|lei /i);
    expect(resposta).toHaveTextContent("Isso não diz se há ou não remédio");
  });

  it("sem_unidade_municipal: traço, aviso neutro, sem busca e sem a seção de direitos", async () => {
    loadFarmaciaDataMock.mockResolvedValue(
      makeRaw({ status: "sem_unidade_municipal" }),
    );
    render(await FarmaciaPage(props));
    expect(screen.getByText("—")).toBeInTheDocument();
    expect(
      screen.getByText(
        "A Prefeitura não informa o estoque das unidades por esta fonte",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Quem pode retirar remédio na Farmácia SUS?"),
    ).toBeNull();
    expect(screen.queryByRole("search")).toBeNull();
  });

  it("dica de 2 letras só aparece em conforme com busca curta", async () => {
    loadFarmaciaDataMock.mockResolvedValue(makeRaw({}, "d"));
    const { unmount } = render(await FarmaciaPage(props));
    expect(screen.getByText(/Digite pelo menos 2 letras/)).toBeInTheDocument();
    expect((screen.getByRole("searchbox") as HTMLInputElement).value).toBe("d");
    unmount();
    for (const status of ["apagao", "indisponivel"]) {
      loadFarmaciaDataMock.mockResolvedValue(makeRaw({ status }, "d"));
      const { unmount: desmontar } = render(await FarmaciaPage(props));
      expect(screen.queryByText(/Digite pelo menos 2 letras/)).toBeNull();
      desmontar();
    }
  });

  it("com o seletor em outro ano, a Resposta avisa que o estoque é o de hoje", async () => {
    loadFarmaciaDataMock.mockResolvedValue(makeRaw({}));
    render(
      await FarmaciaPage({
        ...props,
        searchParams: Promise.resolve({ ano: "2019" }),
      }),
    );
    expect(
      screen.getByText("Situação atual, não de 2019."),
    ).toBeInTheDocument();
    expect(loadFarmaciaDataMock).toHaveBeenLastCalledWith("portal_x", {});
  });
});
