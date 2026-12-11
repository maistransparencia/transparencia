import {
  contarLicitacoesAtivas,
  ordenarLicitacoesPorValor,
} from "@transparencia/db";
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
    // Mesma contagem de em aberto: o valor do resumo é a quantidade da página.
    expect(home?.resumo.valor).toBe(String(pagina.quantidadeLicitacoesAtivas));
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

  const homologada = (id: string, valor: number) => ({
    ...licitacao(id, valor),
    situacao: "Homologada",
    situacaoCodigo: "homologada" as const,
  });

  it("ano em andamento sem nenhuma em aberto: conta e lista as do ano, nunca 'nenhuma em aberto' ao lado de linhas", () => {
    const home = montarLicitacoesHome({
      licitacoes: [homologada("a", 5), homologada("b", 9)],
      modalidades,
      alertaDispensa: null,
      ano: 2026,
      isCurrentYear: true,
    });
    expect(home?.manchete).toBe("2 licitações do ano");
    expect(home?.linhas.map((linha) => linha.licitacaoId)).toEqual(["b", "a"]);
    expect(home?.resumo.veredito).toBe("licitações do ano");
  });

  it("ano em andamento com em aberto: só as em aberto, sem homologada na lista", () => {
    const home = montarLicitacoesHome({
      licitacoes: [homologada("h", 999), licitacao("a", 5), licitacao("b", 9)],
      modalidades,
      alertaDispensa: null,
      ano: 2026,
      isCurrentYear: true,
    });
    expect(home?.manchete).toBe("2 licitações em aberto");
    expect(home?.linhas.map((linha) => linha.licitacaoId)).toEqual(["b", "a"]);
  });

  it("ano fechado: 'licitações do ano', com as maiores do ano inteiro", () => {
    const home = montarLicitacoesHome({
      licitacoes: [homologada("h", 999), licitacao("a", 5)],
      modalidades,
      alertaDispensa: null,
      ano: 2025,
      isCurrentYear: false,
    });
    expect(home?.manchete).toBe("2 licitações do ano");
    expect(home?.linhas[0]?.licitacaoId).toBe("h");
  });

  it("a contagem do card bate com a de /licitacoes (em aberto)", () => {
    const licitacoes = [
      licitacao("a", 1),
      homologada("h", 2),
      licitacao("b", 3),
    ];
    const home = montarLicitacoesHome({
      licitacoes,
      modalidades,
      alertaDispensa: null,
      ano: 2026,
      isCurrentYear: true,
    });
    expect(home?.resumo.valor).toBe(String(contarLicitacoesAtivas(licitacoes)));
  });

  it("taxa vinda só do alerta de dispensa é marcada como estimativa; com modalidades, não", () => {
    const base = {
      licitacoes: [licitacao("a", 1)],
      alertaDispensa: { valorObservado: 40 },
      ano: 2026,
      isCurrentYear: true,
    };
    expect(
      montarLicitacoesHome({ ...base, modalidades: [] })?.taxaEhEstimativa,
    ).toBe(true);
    expect(
      montarLicitacoesHome({ ...base, modalidades })?.taxaEhEstimativa,
    ).toBe(false);
  });

  it("o mesmo processo em duas entidades gera chaves de linha distintas", () => {
    const home = montarLicitacoesHome({
      licitacoes: [licitacao("a", 5), licitacao("a", 4)],
      modalidades,
      alertaDispensa: null,
      ano: 2026,
      isCurrentYear: true,
    });
    const chaves = home?.linhas.map((linha) => linha.chave) ?? [];
    expect(new Set(chaves).size).toBe(2);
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
