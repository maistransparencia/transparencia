import { ordenarLicitacoesPorValor } from "@transparencia/db";
import { describe, expect, it } from "vitest";
import { buildLicitacoesViewModel } from "@/app/[portalSlug]/licitacoes/view-model";
import { montarLicitacoesHome } from "./licitacoes-home";

const licitacao = (licitacaoId: string, valorEstimado: number | null) => ({
  licitacaoId,
  objeto: `Objeto ${licitacaoId}`,
  situacao: "Em andamento",
  situacaoCodigo: "em_andamento" as const,
  modalidade: "pregao_eletronico",
  valorEstimado,
  valor: null,
  dataAbertura: "2026-02-01",
});

const modalidades = [
  { modalidade: "pregao_eletronico", valorTotal: 700, quantidade: 7 },
  { modalidade: "dispensa", valorTotal: 200, quantidade: 2 },
  { modalidade: "adesao_ata_externa", valorTotal: 100, quantidade: 1 },
];

describe("montarLicitacoesHome", () => {
  it("paridade com /licitacoes: mesma taxa e as 3 maiores no topo da mesma ordem", () => {
    const licitacoes = [
      licitacao("a", 10),
      licitacao("b", 90),
      licitacao("c", 50),
      licitacao("d", 70),
      licitacao("e", null),
    ];
    const alertaDispensa = {
      tipoAnomalia: "concentracao_dispensa",
      valorObservado: 99,
    };
    const home = montarLicitacoesHome({
      licitacoes,
      modalidades,
      alertaDispensa,
      ano: 2026,
      isCurrentYear: true,
    });
    const pagina = buildLicitacoesViewModel({
      gaps: [],
      anomalias: { fracionamento: [] },
      modalidades,
      alertasRadar: [alertaDispensa],
      context: {},
      contratosServicosVigentes: [],
      licitacoesEmAndamento: licitacoes,
    } as unknown as Parameters<typeof buildLicitacoesViewModel>[0]);

    expect(home?.taxaSemLicitacaoPropria).toBe(pagina.taxaContratacaoDireta);
    expect(home?.linhas.map((linha) => linha.licitacaoId)).toEqual(
      ordenarLicitacoesPorValor(licitacoes)
        .slice(0, 3)
        .map((item) => item.licitacaoId),
    );
  });

  it("sem licitação e sem compras, não há card", () => {
    expect(
      montarLicitacoesHome({
        licitacoes: [],
        modalidades: [],
        alertaDispensa: null,
        ano: 2026,
        isCurrentYear: true,
      }),
    ).toBeNull();
  });

  it("licitação sem valor aparece com valor nulo ('Não divulgado')", () => {
    const home = montarLicitacoesHome({
      licitacoes: [licitacao("a", null)],
      modalidades: [],
      alertaDispensa: null,
      ano: 2026,
      isCurrentYear: true,
    });
    expect(home?.linhas[0]?.valor).toBeNull();
  });

  it("em andamento sem nenhuma em aberto diz 'Nenhuma licitação em aberto'", () => {
    const home = montarLicitacoesHome({
      licitacoes: [
        {
          ...licitacao("a", 5),
          situacao: "Homologada",
          situacaoCodigo: "homologada" as const,
        },
      ],
      modalidades,
      alertaDispensa: null,
      ano: 2026,
      isCurrentYear: true,
    });
    expect(home?.manchete).toBe("Nenhuma licitação em aberto");
  });
  it("sem valor nas compras nem alerta, esconde a taxa em vez de mostrar 0,0%", () => {
    const home = montarLicitacoesHome({
      licitacoes: [licitacao("a", 5)],
      modalidades: [{ modalidade: "dispensa", valorTotal: 0, quantidade: 3 }],
      alertaDispensa: null,
      ano: 2026,
      isCurrentYear: true,
    });
    expect(home?.taxaSemLicitacaoPropria).toBeNull();
    expect(home?.taxaTexto).toBeNull();
  });

  it("sem licitação e com compras sem base, não há card", () => {
    expect(
      montarLicitacoesHome({
        licitacoes: [],
        modalidades: [{ modalidade: "dispensa", valorTotal: 0, quantidade: 3 }],
        alertaDispensa: null,
        ano: 2026,
        isCurrentYear: true,
      }),
    ).toBeNull();
  });
});
