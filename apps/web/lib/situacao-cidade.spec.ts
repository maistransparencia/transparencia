import {
  type ResumoObrasDTO,
  TEXTO_FARMACIA_FORA_DA_BASE,
} from "@transparencia/db";
import { describe, expect, it } from "vitest";
import { parsePortalRouteContext } from "@/app/[portalSlug]/loader";
import { parseObrasContext } from "@/app/[portalSlug]/obras/loader";
import { parsePrevidenciaContext } from "@/app/[portalSlug]/previdencia/loader";
import type { EducacaoResumoCardData } from "@/components/educacao-resumo-card";
import { FONTES_OFICIAIS } from "@/lib/constants/fontes-oficiais";
import type { LrfDividaEntrada } from "./divida-lrf";
import { montarLicitacoesHome } from "./licitacoes-home";
import {
  buildResumoCidade,
  type ResumoCidadeLinha,
  seloDeObras,
} from "./resumo-cidade";
import {
  type BuildSituacaoCidadeParams,
  buildSituacaoCidadeCards,
  type LrfPessoalEntrada,
  mancheteLrfPessoal,
  montarCardRemedios,
  PERGUNTA_REMEDIOS,
  respostaArrecadacao,
  respostaEducacao,
  respostaEmendas,
  respostaExecucaoOrcamento,
  respostaFarmacia,
  respostaObras,
  respostaPrevidencia,
  respostaRadar,
  resumoRadar,
} from "./situacao-cidade";

const minimo = (
  percentualAplicado: number | null,
  limite = 15,
  resultado = "cumpriu",
) => ({
  limite,
  percentualAplicado,
  baseLegal: "CF/88 Art. 198",
  urlBaseLegal: "https://www.planalto.gov.br/exemplo",
  resultado,
});

const obras = (parcial: Partial<ResumoObrasDTO> = {}): ResumoObrasDTO => ({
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
  ...parcial,
});

const educacao = (
  parcial: Partial<EducacaoResumoCardData> = {},
): EducacaoResumoCardData =>
  ({
    notaIdebTexto: "5,9",
    notaAnteriorValorTexto: "5,4",
    evolucaoTom: "destaque",
    metaTexto: null,
    rankingFraseEstado: "1º entre 92 municípios do estado no Ideb",
    ...parcial,
  }) as EducacaoResumoCardData;

const linha = (
  tema: ResumoCidadeLinha["tema"],
  tom: ResumoCidadeLinha["tom"],
  veredito: string,
): ResumoCidadeLinha => ({
  tema,
  tom,
  veredito,
  titulo: tema,
  href: `#${tema}`,
  valor: "x",
});

const base = (
  parcial: Partial<BuildSituacaoCidadeParams> = {},
): BuildSituacaoCidadeParams => ({
  vereditos: [],
  ano: 2024,
  isCurrentYear: true,
  minimoSaude: minimo(18.2),
  resumoObras: obras(),
  educacaoResumo: educacao(),
  minimoEducacao: minimo(27, 25),
  saudeDetailUrl: "/saude",
  obrasDetailUrl: "/obras",
  educacaoDetailUrl: "/educacao",
  ...parcial,
});

const card = (
  parametros: BuildSituacaoCidadeParams,
  area:
    | "saude"
    | "obras"
    | "educacao"
    | "lrf"
    | "divida"
    | "emendas"
    | "licitacoes",
) => buildSituacaoCidadeCards(parametros).find((c) => c.area === area);

describe("buildSituacaoCidadeCards", () => {
  it("mantém a ordem fixa Saúde, Obras, Educação", () => {
    expect(buildSituacaoCidadeCards(base()).map((c) => c.area)).toEqual([
      "saude",
      "obras",
      "educacao",
    ]);
  });

  it("não tem nenhum campo de compartilhar nem etiqueta própria: o selo vem do resumo", () => {
    const todos = buildSituacaoCidadeCards(base());
    expect(todos.every((c) => c.selo === null)).toBe(true);
  });

  describe("saúde: só o mínimo", () => {
    it("valor é o aplicado e a barra tem a marca do mínimo, com a fonte do SIOPS", () => {
      const saude = card(base(), "saude");
      expect(saude).toMatchObject({
        pergunta: "A Prefeitura aplica o mínimo exigido em saúde?",
        manchete: "18,2%",
        ancora: "saude",
        fontes: [FONTES_OFICIAIS.siops],
      });
      expect(saude?.apoio).toMatchObject({
        barraPercentual: 18.2,
        tracoMinimoPercentual: 15,
        estado: "normal",
      });
    });

    it("o selo vem da linha do resumo (mesmo veredito)", () => {
      const saude = card(
        base({ vereditos: [linha("saude", "ok", "Acima dos 15% exigidos")] }),
        "saude",
      );
      expect(saude?.selo).toEqual({
        tom: "ok",
        texto: "Acima dos 15% exigidos",
      });
    });

    it("abaixo no ano atual é 'Em andamento'; com o ano encerrado é 'Ainda não'", () => {
      const abaixo = minimo(10, 15, "abaixo");
      expect(card(base({ minimoSaude: abaixo }), "saude")?.apoio?.estado).toBe(
        "parcial",
      );
      expect(
        card(base({ minimoSaude: abaixo, isCurrentYear: false }), "saude")
          ?.apoio?.estado,
      ).toBe("abaixo");
    });

    it("dados incompletos: sem número nem barra, só o texto", () => {
      const saude = card(
        base({ minimoSaude: minimo(null, 15, "dados_incompletos") }),
        "saude",
      );
      expect(saude?.manchete).toBeNull();
      expect(saude?.apoio).toBeNull();
      expect(saude?.notaPeriodo).toMatch(/ainda não há dados completos/);
    });

    it("sem mínimo, o card some", () => {
      expect(card(base({ minimoSaude: null }), "saude")).toBeUndefined();
    });
  });

  describe("obras", () => {
    it("selo igual ao do resumo, rodapé 'Ver detalhes' e âncora", () => {
      const cartao = card(
        base({ vereditos: [linha("obras", "warn", "1 obra parada")] }),
        "obras",
      );
      expect(cartao).toMatchObject({
        selo: { tom: "warn", texto: "1 obra parada" },
        rotuloDetalhe: "Ver detalhes",
        ancora: "obras",
        manchete: "2 em andamento",
      });
    });

    it("sem obra andando nem parada, a manchete mostra as não iniciadas", () => {
      const cartao = card(
        base({
          resumoObras: obras({
            emExecucao: 0,
            paralisadas: 0,
            cadastradas: 3,
            concluidas: 0,
          }),
        }),
        "obras",
      );
      expect(cartao?.manchete).toBe("3 não iniciadas");
    });

    it("sem obras, o card não existe", () => {
      expect(
        card(base({ resumoObras: obras({ totalObras: 0 }) }), "obras"),
      ).toBeUndefined();
    });
  });

  describe("educação", () => {
    it("Ideb como valor com 'era X' e a posição entre os municípios vinda dos dados", () => {
      const cartao = card(base(), "educacao");
      expect(cartao).toMatchObject({
        manchete: "5,9",
        complemento: "Ideb, era 5,4",
        sentidoComplemento: "subiu",
        linhaComplementar: "1º entre 92 municípios do estado no Ideb",
      });
    });

    it("tem dois selos: o do Ideb e o do mínimo", () => {
      const cartao = card(
        base({
          vereditos: [
            linha("ideb", "ok", "Subiu, era 5,4"),
            linha(
              "minimo_educacao",
              "neutro",
              "Em andamento, mínimo de 25% no ano",
            ),
          ],
        }),
        "educacao",
      );
      expect(cartao?.selo?.tom).toBe("ok");
      expect(cartao?.seloApoio?.tom).toBe("neutro");
      expect(cartao?.apoio?.pergunta).toBe(
        "E a Prefeitura aplica o mínimo exigido?",
      );
    });

    it("Ideb em queda mostra a seta para baixo e o selo do resumo", () => {
      const cartao = card(
        base({
          educacaoResumo: educacao({ evolucaoTom: "atencao" }),
          vereditos: [linha("ideb", "warn", "Caiu, era 5,4")],
        }),
        "educacao",
      );
      expect(cartao?.sentidoComplemento).toBe("caiu");
      expect(cartao?.selo?.tom).toBe("warn");
    });

    it("sem Ideb, o card não existe", () => {
      expect(card(base({ educacaoResumo: null }), "educacao")).toBeUndefined();
    });
  });
});

describe("card de remédios", () => {
  const params = {
    ano: 2024,
    isCurrentYear: true,
    farmaciaStatus: "conforme" as const,
    farmaciaDataPosicao: "2024-05-02",
    farmaciaDetailUrl: "/farmacia",
  };

  it("com estoque divulgado: pergunta, data do estoque e fontes", () => {
    expect(montarCardRemedios(params)).toMatchObject({
      status: "conforme",
      pergunta: "Tem remédio no posto de saúde?",
      legenda: expect.stringContaining("Estoque atualizado em"),
    });
  });

  it("sem estoque divulgado (apagão): mantém o card com o aviso", () => {
    expect(
      montarCardRemedios({ ...params, farmaciaStatus: "apagao" }),
    ).toMatchObject({ status: "apagao", legenda: "Sem informação de estoque" });
  });

  it("sem farmácia, o card não existe", () => {
    expect(
      montarCardRemedios({ ...params, farmaciaStatus: "indisponivel" }),
    ).toBeNull();
  });

  it("só estoque estadual: o card de remédios não existe", () => {
    expect(
      montarCardRemedios({
        ...params,
        farmaciaStatus: "sem_unidade_municipal",
      }),
    ).toBeNull();
  });

  it("ano encerrado: avisa que o estoque é o atual", () => {
    expect(
      montarCardRemedios({ ...params, isCurrentYear: false })?.notaPeriodo,
    ).toBe("Situação atual, não de 2024.");
  });
});

describe("gasto com pessoal (LRF)", () => {
  const lrfPessoal: LrfPessoalEntrada = {
    ano: 2031,
    periodo: 3,
    periodicidade: "quadrimestral",
    percentualDespesaPessoal: 48.5,
    despesaPessoal12Meses: 123_000_000,
    receitaCorrenteLiquidaAjustada: 250_000_000,
    statusLrf: "normal",
    limites: { maximo: 54, prudencial: 51.3, alerta: 48.6 },
  };
  const comLrf = (parcial: Partial<LrfPessoalEntrada> = {}) =>
    base({
      lrfPessoal: { ...lrfPessoal, ...parcial },
      lrfDetailUrl: "/p/pessoal",
    });

  it.each([
    ["número oficial", {}],
    ["período a conferir", { dadoAConferir: true }],
    ["período oculto", { ocultoPorAnoAnterior: true }],
  ])(
    "a manchete do card é a do helper compartilhado com a página (%s)",
    (_, parcial) => {
      const entrada = { ...lrfPessoal, ...parcial };
      expect(card(comLrf(parcial), "lrf")?.manchete).toBe(
        mancheteLrfPessoal(entrada),
      );
    },
  );

  it("a manchete usa 2 casas, a precisão da régua do limite", () => {
    expect(
      mancheteLrfPessoal({ ...lrfPessoal, percentualDespesaPessoal: 53.87 }),
    ).toBe("53,87%");
  });

  it("sem RGF ou sem link de detalhe, o card não existe", () => {
    expect(card(base(), "lrf")).toBeUndefined();
    expect(card(base({ lrfPessoal }), "lrf")).toBeUndefined();
  });

  it("um valor só, barra com duas marcas e contexto com o gasto em R$ e a RCL", () => {
    const pessoal = card(comLrf(), "lrf");
    expect(pessoal).toMatchObject({
      manchete: "48,50%",
      ancora: "limite-pessoal",
      fontes: [FONTES_OFICIAIS.siconfi],
      medidorLimite: null,
    });
    expect(pessoal?.medidorPessoal).toMatchObject({
      percentual: 48.5,
      limitePrudencial: 51.3,
      limiteMaximo: 54,
    });
    expect(pessoal?.linhaComplementar).toMatch(
      /em gasto com pessoal, para uma receita corrente líquida de .*nos 12 meses até o fim do 3º quadrimestre de 2031/,
    );
  });

  it("o selo é o do resumo e o limite do ano ausente tira a barra", () => {
    const pessoal = card(
      base({
        lrfPessoal: { ...lrfPessoal, limites: null },
        lrfDetailUrl: "/p/pessoal",
        vereditos: [linha("pessoal", "warn", "Acima do limite prudencial")],
      }),
      "lrf",
    );
    expect(pessoal?.selo?.tom).toBe("warn");
    expect(pessoal?.medidorPessoal).toBeNull();
  });

  it("dado a conferir: sem barra, sem percentual como valor", () => {
    const pessoal = card(comLrf({ dadoAConferir: true }), "lrf");
    expect(pessoal?.medidorPessoal).toBeNull();
    expect(pessoal?.manchete).not.toBe("48,50%");
  });

  it("ano anterior oculto: sem valores nem barra", () => {
    const pessoal = card(comLrf({ ocultoPorAnoAnterior: true }), "lrf");
    expect(pessoal?.medidorPessoal).toBeNull();
    expect(pessoal?.linhaComplementar).toBeNull();
  });
});

describe("emendas federais", () => {
  const resumo = {
    ano: 2031,
    recebidoFavorecido: 39_878_676,
    pagoEmenda: 5_000_000,
    quantidadeEmendas: 32,
    quantidadeChegou: 30,
    dataArquivo: "2031-04-01",
  };
  const comEmendas = (parcial: Partial<typeof resumo> = {}) =>
    base({
      emendasResumo: { ...resumo, ...parcial },
      emendasDetailUrl: "/p/emendas?ano=2031",
    });

  it("sem resumo ou sem link de detalhe, o card não existe", () => {
    expect(card(base(), "emendas")).toBeUndefined();
    expect(card(base({ emendasResumo: resumo }), "emendas")).toBeUndefined();
  });

  it("valor e quantidade; a nota do critério da União sai do card (fica no detalhe)", () => {
    const emendas = card(comEmendas(), "emendas");
    expect(emendas).toMatchObject({
      complemento: "em 30 emendas",
      linhaComplementar: null,
      selo: null,
      ancora: "emendas-federais",
      fontes: [FONTES_OFICIAIS.cguEmendas],
    });
  });

  it("ano sem pagamento diz isso, sem R$ 0", () => {
    const emendas = card(
      comEmendas({ quantidadeEmendas: 0, quantidadeChegou: 0, pagoEmenda: 0 }),
      "emendas",
    );
    expect(emendas?.manchete).toBe("Nenhuma emenda paga em 2031");
  });

  describe("respostaEmendas", () => {
    const anoAnterior = {
      ano: 2030,
      recebidoFavorecido: 12_000_000,
      quantidadeChegou: 10,
    };

    it("ano fechado: valor, medida e a régua do ano anterior", () => {
      const resposta = respostaEmendas({ resumo, anoAnterior });
      expect(resposta.estado).toBe("com_recebido");
      expect(resposta.valor).toBe(resposta.manchete);
      expect(resposta.medida).toContain("em 30 emendas pagas em 2031");
      expect(resposta.regua).toMatch(/^Em 2030 chegaram /);
    });

    it("ano em andamento: a régua diz que o ano anterior é inteiro", () => {
      const resposta = respostaEmendas({
        resumo,
        anoAnterior,
        isCurrentYear: true,
      });
      expect(resposta.regua).toContain("no ano inteiro");
      expect(resposta.regua).toContain("em andamento");
    });

    it("ano anterior ausente ou sem recebido: só o valor, sem régua nem R$ 0", () => {
      expect(respostaEmendas({ resumo }).regua).toBeNull();
      expect(
        respostaEmendas({
          resumo,
          anoAnterior: { ...anoAnterior, quantidadeChegou: 0 },
        }).regua,
      ).toBeNull();
    });

    it("emenda paga e nada recebido: valor traço e a causa", () => {
      const resposta = respostaEmendas({
        resumo: { ...resumo, quantidadeChegou: 0 },
        anoAnterior,
      });
      expect(resposta).toMatchObject({ estado: "sem_recebido", valor: "—" });
      expect(resposta.medida).toBe(
        "Nenhuma emenda aparece como recebida pela Prefeitura ou por um fundo municipal.",
      );
      expect(resposta.regua).toBeNull();
    });

    it("ano sem pagamento: traço e a frase do ano", () => {
      const resposta = respostaEmendas({
        resumo: { ...resumo, quantidadeEmendas: 0, quantidadeChegou: 0 },
      });
      expect(resposta).toMatchObject({
        estado: "sem_pagamento_no_ano",
        valor: "—",
      });
      expect(resposta.medida).toContain("em 2031");
    });

    it("home e página mostram o mesmo número no mesmo ano e portal", () => {
      const resposta = respostaEmendas({ resumo, anoAnterior });
      expect(card(comEmendas(), "emendas")).toMatchObject({
        pergunta: resposta.pergunta,
        manchete: resposta.manchete,
        complemento: resposta.complemento,
      });
    });
  });
});

describe("dívida da Prefeitura", () => {
  const divida: LrfDividaEntrada = {
    ano: 2031,
    periodo: 3,
    periodicidade: "quadrimestral",
    origemAnexo: "divida_consolidada",
    dividaConsolidada: 150_000_000,
    deducoesDividaConsolidada: 90_000_000,
    dividaConsolidadaLiquida: 60_000_000,
    limiteDividaReais: 120_000_000,
    limitePercentualReceita: 120,
    alertaPercentualDoLimite: 90,
    percentualDoLimite: 95,
    statusDivida: "perto_do_limite",
    baseLegalLimite: {
      baseLegal: "Res. SF 40/2001 art. 3º II",
      urlBaseLegal: "https://exemplo.gov.br/resolucao-40",
    },
  } as LrfDividaEntrada;

  it("só aparece perto ou acima do limite, sem selo e com link para /orcamento#divida", () => {
    const cartao = card(
      base({ lrfDivida: divida, orcamentoDividaUrl: "/p/orcamento#divida" }),
      "divida",
    );
    expect(cartao).toMatchObject({
      selo: null,
      detailUrl: "/p/orcamento#divida",
      ancora: "divida",
    });
    expect(
      card(
        base({
          lrfDivida: { ...divida, statusDivida: "abaixo_do_alerta" },
          orcamentoDividaUrl: "/p/orcamento#divida",
        }),
        "divida",
      ),
    ).toBeUndefined();
  });
});

describe("licitações e contratos", () => {
  const licitacoesHome = montarLicitacoesHome({
    licitacoes: [
      {
        licitacaoId: "a",
        objeto: "Compra de merenda",
        situacao: "Em andamento",
        situacaoCodigo: "em_andamento",
        valorEstimado: 100,
        valor: null,
        dataAbertura: "2024-03-01",
      },
    ],
    modalidades: [{ modalidade: "dispensa", valorTotal: 10, quantidade: 1 }],
    alertaDispensa: null,
    ano: 2024,
    isCurrentYear: true,
  });
  const comLicitacoes = (parcial: Partial<BuildSituacaoCidadeParams> = {}) =>
    base({
      licitacoesHome,
      licitacoesDetailUrl: "/p/licitacoes?ano=2024",
      licitacoesFonteLinha: { source: "portal da Prefeitura" },
      ...parcial,
    });

  it("sem modelo ou sem link de detalhe, o card não existe", () => {
    expect(card(base(), "licitacoes")).toBeUndefined();
    expect(card(base({ licitacoesHome }), "licitacoes")).toBeUndefined();
  });

  it("é o último card, neutro (sem selo), com a fonte do portal e a ação própria", () => {
    const todos = buildSituacaoCidadeCards(comLicitacoes());
    expect(todos.at(-1)?.area).toBe("licitacoes");
    expect(todos.at(-1)).toMatchObject({
      selo: null,
      fontes: [],
      fonteLinha: { source: "portal da Prefeitura" },
      detailUrl: "/p/licitacoes?ano=2024",
      rotuloDetalhe: "Ver licitações e contratos",
      ancora: "licitacoes",
    });
  });
});

describe("respostaArrecadacao", () => {
  const base = {
    totalArrecadado: 1309,
    totalPrevisto: 1562,
    isCurrentYear: false,
    selectedYear: 2024,
  };

  it("ano fechado: pergunta no passado e percentual com 1 casa", () => {
    const resposta = respostaArrecadacao(base);
    expect(resposta.pergunta).toBe("Quanto dinheiro entrou em 2024?");
    expect(resposta.percentualTexto).toBe("83,8%");
    expect(resposta.periodo).toBe("exercício 2024");
  });

  it("ano em andamento: pergunta no presente e período parcial", () => {
    const resposta = respostaArrecadacao({
      ...base,
      isCurrentYear: true,
      partialPeriod: "jan–nov",
    });
    expect(resposta.pergunta).toBe("Quanto dinheiro entrou?");
    expect(resposta.periodo).toBe("arrecadado no período (jan–nov)");
  });

  it("sem previsão: só o total e o aviso, sem barra", () => {
    const resposta = respostaArrecadacao({ ...base, totalPrevisto: 0 });
    expect(resposta.temPrevisao).toBe(false);
    expect(resposta.contexto).toBe("Previsão do ano não informada.");
  });

  it("acima do previsto: barra cheia e percentual com 1 casa", () => {
    const resposta = respostaArrecadacao({
      ...base,
      totalArrecadado: 1034,
      totalPrevisto: 1000,
    });
    expect(resposta.percentualTexto).toBe("103,4%");
    expect(resposta.larguraBarra).toBe(100);
    expect(resposta.acimaDoPrevisto).toBe(true);
    expect(resposta.contexto).toMatch(/acima dos/);
  });

  it("entre 100,00% e 100,05% mostra 100,0% sem dizer acima dos", () => {
    const resposta = respostaArrecadacao({
      ...base,
      totalArrecadado: 100_030,
      totalPrevisto: 100_000,
    });
    expect(resposta.percentualTexto).toBe("100,0%");
    expect(resposta.acimaDoPrevisto).toBe(false);
    expect(resposta.contexto).not.toMatch(/acima dos/);
  });
});

describe("respostaExecucaoOrcamento", () => {
  const base = {
    totalPago: 600,
    totalDotacao: 1000,
    isCurrentYear: false,
    selectedYear: 2024,
    percentualPagoAnoAnterior: 91.04,
  };

  it("ano fechado: pergunta no passado, 1 casa e comparação", () => {
    const resposta = respostaExecucaoOrcamento(base);
    expect(resposta.pergunta).toBe(
      "Quanto do orçamento a Prefeitura já pagou em 2024?",
    );
    expect(resposta.percentualTexto).toBe("60,0%");
    expect(resposta.contexto).toContain("60,0% dos");
    expect(resposta.comparacaoAnoAnterior).toContain("Em 2023");
    expect(resposta.comparacaoAnoAnterior).toContain("91,0%");
  });

  it("ano em andamento: pergunta no presente e aviso de acúmulo", () => {
    const resposta = respostaExecucaoOrcamento({
      ...base,
      isCurrentYear: true,
      partialPeriod: "jan–nov",
    });
    expect(resposta.pergunta).toBe(
      "Quanto do orçamento a Prefeitura já pagou?",
    );
    expect(resposta.rotuloPago).toContain("jan–nov");
    expect(resposta.contexto).toContain("se acumulam até dezembro");
  });

  it("ano em andamento sem período: rótulo sem parênteses repetidos", () => {
    const resposta = respostaExecucaoOrcamento({
      ...base,
      isCurrentYear: true,
      partialPeriod: "",
    });
    expect(resposta.rotuloPago).toBe("pago no ano até agora");
  });

  it("sem orçamento autorizado: travessão e frase de ausência", () => {
    const resposta = respostaExecucaoOrcamento({
      ...base,
      totalDotacao: 0,
      totalPago: 0,
    });
    expect(resposta.temOrcamento).toBe(false);
    expect(resposta.totalPagoTexto).toBe("—");
    expect(resposta.contexto).toBe(
      "Ainda não há orçamento autorizado registrado para 2024.",
    );
    expect(resposta.comparacaoAnoAnterior).toBeNull();
  });

  it("pago acima do autorizado: barra cheia e percentual com 1 casa", () => {
    const resposta = respostaExecucaoOrcamento({
      ...base,
      totalPago: 1013,
    });
    expect(resposta.percentualTexto).toBe("101,3%");
    expect(resposta.larguraBarra).toBe(100);
  });

  it("sem ano anterior: sem comparação", () => {
    expect(
      respostaExecucaoOrcamento({ ...base, percentualPagoAnoAnterior: null })
        .comparacaoAnoAnterior,
    ).toBeNull();
  });
});

describe("respostaEducacao", () => {
  const entrada = (
    parcial: Partial<Parameters<typeof respostaEducacao>[0]> = {},
  ) => ({
    educacaoResumo: educacao(),
    minimoEducacao: minimo(27, 25),
    ano: 2024,
    isCurrentYear: false,
    ...parcial,
  });

  it("é a mesma resposta do card da home", () => {
    const parametros = base({ isCurrentYear: false });
    const cartao = card(parametros, "educacao");
    const resposta = respostaEducacao(entrada());
    expect(resposta.pergunta).toBe(cartao?.pergunta);
    expect(resposta.manchete).toBe(cartao?.manchete);
    expect(resposta.complemento).toBe(cartao?.complemento);
    expect(resposta.sentidoComplemento).toBe(cartao?.sentidoComplemento);
    expect(resposta.metaTexto).toBe(cartao?.notaOrigem);
    expect(resposta.rankingFrase).toBe(cartao?.linhaComplementar);
    expect(resposta.apoio).toEqual(cartao?.apoio);
  });

  it("ano em andamento: mesma resposta do card da home, com os mesmos dados de entrada", () => {
    const parametros = base({ isCurrentYear: true });
    const cartao = card(parametros, "educacao");
    const resposta = respostaEducacao(
      entrada({
        educacaoResumo: parametros.educacaoResumo,
        minimoEducacao: parametros.minimoEducacao,
        ano: parametros.ano,
        isCurrentYear: true,
      }),
    );
    expect(resposta.pergunta).toBe(cartao?.pergunta);
    expect(resposta.manchete).toBe(cartao?.manchete);
    expect(resposta.complemento).toBe(cartao?.complemento);
    expect(resposta.metaTexto).toBe(cartao?.notaOrigem);
    expect(resposta.rankingFrase).toBe(cartao?.linhaComplementar);
    expect(resposta.apoio).toEqual(cartao?.apoio);
  });

  it("sem nota do Ideb, diz o motivo e não inventa número", () => {
    const resposta = respostaEducacao(entrada({ educacaoResumo: null }));
    expect(resposta.temNota).toBe(false);
    expect(resposta.manchete).toBe("—");
    expect(resposta.semNotaCausa).toMatch(/Ideb/);
  });

  it("dado incompleto do mínimo fala de educação, não de saúde", () => {
    const resposta = respostaEducacao(
      entrada({
        minimoEducacao: minimo(null, 25, "dados_incompletos"),
        isCurrentYear: true,
      }),
    );
    expect(resposta.apoio?.texto).toMatch(
      /dados completos de educação de 2024/,
    );
    expect(resposta.apoio?.texto).not.toMatch(/saúde/);
  });
});

interface CasoObras {
  resumoObras: ResumoObrasDTO;
  ano: number;
  anoAtual: number;
}

describe("respostaObras", () => {
  /** Como a home monta o selo: vereditos do resumo da cidade, depois o card. */
  const cartaoDaHome = ({ resumoObras, ano, anoAtual }: CasoObras) => {
    const vereditos = buildResumoCidade({
      anoExercicio: ano,
      anoAtual,
      somenteFederalEstadual: false,
      lrfPessoal: null,
      resumoObras,
      minimoSaude: null,
      minimoEducacao: null,
      ideb: null,
      emendasResumo: null,
      arrecadacao: null,
      despesa: null,
      caixa: null,
      licitacoes: null,
    }).flatMap((grupo) => grupo.linhas);
    return card(
      base({ resumoObras, vereditos, ano, isCurrentYear: ano === anoAtual }),
      "obras",
    );
  };

  const paginaDeObras = ({ resumoObras, ano, anoAtual }: CasoObras) =>
    respostaObras({
      resumoObras,
      selo: seloDeObras(resumoObras, ano, anoAtual),
    });

  const casos: Array<CasoObras & { nome: string }> = [
    {
      nome: "ano fechado, com obra parada",
      resumoObras: obras({ paralisadas: 1 }),
      ano: 2024,
      anoAtual: 2026,
    },
    {
      nome: "ano em andamento",
      resumoObras: obras({ paralisadas: 0, canceladas: 2 }),
      ano: 2026,
      anoAtual: 2026,
    },
    {
      nome: "só não iniciadas",
      resumoObras: obras({
        emExecucao: 0,
        paralisadas: 0,
        cadastradas: 3,
        concluidas: 0,
      }),
      ano: 2026,
      anoAtual: 2026,
    },
  ];

  it.each(casos)("$nome: a página responde igual ao card da home", (caso) => {
    const cartao = cartaoDaHome(caso);
    const resposta = paginaDeObras(caso);
    expect(resposta.pergunta).toBe(cartao?.pergunta);
    expect(resposta.manchete).toBe(cartao?.manchete);
    expect(resposta.complemento).toBe(cartao?.complemento);
    expect(resposta.selo).toEqual(cartao?.selo);
  });

  it("sem ?ano, a página e a home usam o mesmo ano", () => {
    expect(parseObrasContext({}).selectedYear).toBe(
      parsePortalRouteContext({}).selectedYear,
    );
    expect(parseObrasContext({}).isCurrentYear).toBe(
      parsePortalRouteContext({}).isCurrentYear,
    );
  });

  it("a barra segue o ciclo da obra e só mostra canceladas quando existem", () => {
    const rotulos = (resumo: ResumoObrasDTO) =>
      respostaObras({ resumoObras: resumo, selo: null }).segmentos.map(
        (segmento) => segmento.rotulo,
      );
    expect(rotulos(obras({ canceladas: 0 }))).toEqual([
      "Concluídas",
      "Em andamento",
      "Paradas",
      "Não iniciadas",
    ]);
    expect(rotulos(obras({ canceladas: 1 }))).toContain("Canceladas");
  });
});

describe("respostaPrevidencia", () => {
  const base = {
    escopo: "aporte" as const,
    selectedYear: 2025,
    isCurrentYear: false,
    siglaInstituto: "RPPS",
    totalAporteExigido: 1_000_000,
    totalAporteQuitado: 600_000,
    totalPago: 3_000_000,
    totalPagoAnoAnterior: null,
  };

  it("ano fechado com aporte parcial: percentual na manchete, selo Estimativa, valor em reais e barra", () => {
    const resposta = respostaPrevidencia(base);
    expect(resposta.estado).toBe("aporte");
    expect(resposta.pergunta).toBe(
      "A Prefeitura repassou o aporte que reservou no orçamento em 2025?",
    );
    expect(resposta.manchete).toBe("60%");
    expect(resposta.unidade).toBe(
      "do aporte reservado no orçamento foi repassado",
    );
    expect(resposta.achado).toContain("Faltam");
    expect(resposta.estimativa).toBe(true);
    expect(resposta.segmentos.map((item) => item.rotulo)).toEqual([
      "Repassado",
      "Falta repassar",
    ]);
    expect(resposta.segmentos.map((item) => item.quantidade)).toEqual([
      600_000, 400_000,
    ]);
    expect(resposta.notas[0]).toContain("ponto de partida");
    expect(resposta.notas[0]).not.toMatch(/cálculo atuarial (pede|pedia)/);
  });

  it("ano em andamento fala no presente", () => {
    const resposta = respostaPrevidencia({ ...base, isCurrentYear: true });
    expect(resposta.pergunta).toBe(
      "A Prefeitura está repassando o aporte que reservou no orçamento?",
    );
  });

  it("sem ?ano usa o ano corrente, o mesmo da pergunta no presente", () => {
    const contexto = parsePrevidenciaContext({});
    const resposta = respostaPrevidencia({
      ...base,
      selectedYear: contexto.selectedYear,
      isCurrentYear: contexto.isCurrentYear,
    });
    expect(contexto.isCurrentYear).toBe(true);
    expect(resposta.pergunta).toContain("está repassando");
  });

  it("repasse acima do reservado: manchete 100%, barra limitada e achado diz que repassou mais", () => {
    const resposta = respostaPrevidencia({
      ...base,
      totalAporteQuitado: 1_500_000,
    });
    expect(resposta.manchete).toBe("100%");
    expect(resposta.achado).toContain("mais do que");
    expect(resposta.segmentos.map((item) => item.quantidade)).toEqual([
      1_000_000, 0,
    ]);
  });

  it("repasse igual ao reservado: 100% sem dizer que passou", () => {
    const resposta = respostaPrevidencia({
      ...base,
      totalAporteQuitado: 1_000_000,
    });
    expect(resposta.manchete).toBe("100%");
    expect(resposta.achado).toContain("o total reservado");
  });

  it("quase tudo repassado não arredonda para 100% e lembra o que a barra mede", () => {
    const resposta = respostaPrevidencia({
      ...base,
      totalAporteQuitado: 996_000,
    });
    expect(resposta.manchete).toBe("99,6%");
    expect(resposta.segmentos[1].quantidade).toBe(4_000);
    expect(resposta.notas.join(" ")).toContain(
      "Se o reservado for menor que o necessário",
    );
    expect(
      respostaPrevidencia({ ...base, totalAporteQuitado: 500_000 }).notas.join(
        " ",
      ),
    ).not.toContain("Se o reservado for menor");
  });

  it("ano em andamento diz que o percentual usa o reservado do ano inteiro; ano fechado não", () => {
    const andamento = respostaPrevidencia({
      ...base,
      isCurrentYear: true,
      totalAporteQuitado: 500_000,
    });
    expect(andamento.notas.join(" ")).toContain("O ano ainda não terminou");
    const fechado = respostaPrevidencia({
      ...base,
      isCurrentYear: false,
      totalAporteQuitado: 500_000,
    });
    expect(fechado.notas.join(" ")).not.toContain("O ano ainda não terminou");
  });

  it("repasse negativo (estorno) não gera segmento nem percentual negativo", () => {
    const resposta = respostaPrevidencia({
      ...base,
      totalAporteQuitado: -50_000,
    });
    expect(resposta.manchete).toBe("—");
    expect(resposta.segmentos).toEqual([]);
  });

  it("nada repassado de aporte não vira 0% nem R$ 0: traço e causa dita", () => {
    const resposta = respostaPrevidencia({ ...base, totalAporteQuitado: 0 });
    expect(resposta.manchete).toBe("—");
    expect(resposta.unidade).toContain("não registra repasse de aporte");
    expect(resposta.estimativa).toBe(false);
    expect(resposta.segmentos).toEqual([]);
  });

  it("sem aporte reservado, mas com pagamento: total pago, sem selo e sem barra", () => {
    const resposta = respostaPrevidencia({
      ...base,
      totalAporteExigido: 0,
      totalAporteQuitado: 0,
    });
    expect(resposta.estado).toBe("repasse_total");
    expect(resposta.pergunta).toBe(
      "Quanto a Prefeitura pagou com previdência em 2025?",
    );
    expect(resposta.manchete).toBe("R$ 3,0 mi");
    expect(resposta.unidade).toBe("pagos com previdência e encargos");
    expect(resposta.estimativa).toBe(false);
    expect(resposta.segmentos).toEqual([]);
    expect(resposta.achado).toBeNull();
    expect(resposta.notas[0]).toContain("não registra aporte atuarial");
  });

  it("sem aporte reservado, a régua é o pago do ano anterior, dito inteiro quando o ano está em andamento", () => {
    const fechado = respostaPrevidencia({
      ...base,
      totalAporteExigido: 0,
      totalPagoAnoAnterior: 2_000_000,
    });
    expect(fechado.achado).toBe("No ano anterior foram R$ 2,0 mi.");
    expect(fechado.notas.join(" ")).not.toContain("ano anterior inteiro");
    const andamento = respostaPrevidencia({
      ...base,
      isCurrentYear: true,
      totalAporteExigido: 0,
      totalPagoAnoAnterior: 2_000_000,
    });
    expect(andamento.notas.join(" ")).toContain("ano anterior inteiro");
  });

  it("sem nenhum dado no ano diz a causa, sem selo", () => {
    const resposta = respostaPrevidencia({
      ...base,
      totalAporteExigido: 0,
      totalAporteQuitado: 0,
      totalPago: 0,
    });
    expect(resposta.estado).toBe("sem_repasse");
    expect(resposta.manchete).toBe("—");
    expect(resposta.unidade).toBe(
      "o portal não tem pagamentos com previdência para o RPPS em 2025",
    );
    expect(resposta.estimativa).toBe(false);
  });

  it("cidade sem portal municipal responde com o saldo em caixa", () => {
    const resposta = respostaPrevidencia({
      escopo: "caixa",
      selectedYear: 2025,
      isCurrentYear: false,
      saldoCaixa: 5_000_000,
    });
    expect(resposta.estado).toBe("caixa");
    expect(resposta.pergunta).toContain("tinha em caixa em 2025");
    expect(resposta.manchete).toBe("R$ 5,0 mi");
    expect(resposta.estimativa).toBe(false);
    expect(resposta.segmentos).toEqual([]);
    expect(resposta.notas[0]).toContain("portal da cidade");
  });
});

describe("respostaFarmacia", () => {
  const entrada = {
    status: "conforme" as const,
    foraDaBaseNacional: false,
    dataAtualizacao: "2026-12-10",
    busca: "",
    buscaMinimoCaracteres: 2,
    totalUnidadesAtivas: 8,
    totalUnidadesComBusca: 0,
  };

  it("usa a mesma pergunta do card de remédios da home", () => {
    const card = montarCardRemedios({
      ano: 2026,
      isCurrentYear: true,
      farmaciaStatus: "conforme",
      farmaciaDataPosicao: "2026-12-10",
      farmaciaDetailUrl: "/x/farmacia",
    });
    expect(respostaFarmacia(entrada).pergunta).toBe(PERGUNTA_REMEDIOS);
    expect(card?.pergunta).toBe(respostaFarmacia(entrada).pergunta);
  });

  it("a data da legenda do card é a mesma do eyebrow da Resposta", () => {
    const card = montarCardRemedios({
      ano: 2026,
      isCurrentYear: true,
      farmaciaStatus: "conforme",
      farmaciaDataPosicao: "2026-12-10",
      farmaciaDetailUrl: "/x/farmacia",
    });
    const dataDoCard = card?.legenda?.replace("Estoque atualizado em ", "");
    expect(respostaFarmacia(entrada).eyebrow).toBe(
      `Lista de estoque de ${dataDoCard}`,
    );
  });

  it("(a) sem busca, o número é de unidades que informaram a lista, não de unidades com estoque", () => {
    const resposta = respostaFarmacia(entrada);
    expect(resposta).toMatchObject({
      valor: "8",
      tomValor: "brand",
      mostrarBusca: true,
      avisoBuscaCurta: false,
    });
    expect(resposta.medida).toBe(
      "unidades informaram a lista de estoque mais recente",
    );
    expect(resposta.notas.join(" ")).toContain("Confirme com a unidade");
  });

  it("(b) com busca e resultado, o número é 'N de M' e fala em lista de estoque", () => {
    const resposta = respostaFarmacia({
      ...entrada,
      busca: "dipirona",
      totalUnidadesComBusca: 3,
    });
    expect(resposta.valor).toBe("3 de 8");
    expect(resposta.medida).toBe("unidades com “dipirona” na lista de estoque");
  });

  it("(b) sem resultado, o valor é a palavra 'Nenhuma' em tinta e diz que não prova falta", () => {
    const resposta = respostaFarmacia({ ...entrada, busca: "xyz" });
    expect(resposta.valor).toBe("Nenhuma");
    expect(resposta.tomValor).toBe("ink");
    expect(resposta.medida).toContain("Isso não prova que falta");
    expect(resposta.valor).not.toBe("0");
  });

  it("(c) busca de 1 letra mantém o aviso e o número de unidades", () => {
    const resposta = respostaFarmacia({ ...entrada, busca: "a" });
    expect(resposta.avisoBuscaCurta).toBe(true);
    expect(resposta.valor).toBe("8");
  });

  it("(d) lista parada: traço, data da última lista, sem busca", () => {
    const resposta = respostaFarmacia({ ...entrada, status: "apagao" });
    expect(resposta).toMatchObject({ valor: "—", mostrarBusca: false });
    expect(resposta.medida).toBe(
      "A lista de estoque desta cidade não foi atualizada desde 10/12/2026",
    );
    expect(resposta.medida).not.toMatch(/descumpr|n[aã]o divulga/i);
  });

  it("(e) fora da base nacional diz a causa; (f) falha passageira; (g) sem unidade municipal", () => {
    const fora = respostaFarmacia({
      ...entrada,
      status: "indisponivel",
      foraDaBaseNacional: true,
    });
    const falha = respostaFarmacia({ ...entrada, status: "indisponivel" });
    const semUnidade = respostaFarmacia({
      ...entrada,
      status: "sem_unidade_municipal",
    });
    expect(fora.medida).toBe(TEXTO_FARMACIA_FORA_DA_BASE);
    expect(falha.medida).toContain("não estão disponíveis no momento");
    expect(semUnidade.medida).toContain("A Prefeitura não informa o estoque");
    for (const resposta of [fora, falha, semUnidade]) {
      expect(resposta).toMatchObject({ valor: "—", mostrarBusca: false });
    }
  });

  it("nenhum estado promete estoque sem 'na lista'", () => {
    const textos = [
      respostaFarmacia(entrada),
      respostaFarmacia({
        ...entrada,
        busca: "dipirona",
        totalUnidadesComBusca: 2,
      }),
      respostaFarmacia({ ...entrada, busca: "xyz" }),
      respostaFarmacia({ ...entrada, status: "apagao" }),
    ].map((resposta) => `${resposta.medida} ${resposta.notas.join(" ")}`);
    for (const texto of textos) {
      expect(texto).not.toMatch(/\bdispon[ií]vel\b|em estoque/i);
    }
  });
});

describe("resumoRadar e respostaRadar", () => {
  const avisos = [
    { ano: 2025, grauSeveridade: "critico" },
    { ano: 2025, grauSeveridade: "alto" },
    { ano: 2025, grauSeveridade: "moderado" },
    { ano: 2025, grauSeveridade: "moderado" },
    { ano: 2024, grauSeveridade: "critico" },
  ];
  const entrada = {
    ano: 2025,
    anoCorrente: 2025,
    semProvedorMunicipal: false,
    resumo: resumoRadar(avisos, 2025),
    resumoAnoAnterior: resumoRadar(avisos, 2024),
    totalTemasMonitorados: 11,
  };

  it("resumoRadar conta só o ano pedido, por gravidade", () => {
    expect(resumoRadar(avisos, 2025)).toEqual({
      total: 4,
      atencaoEspecial: 1,
      atencao: 1,
      acompanhamento: 2,
    });
  });

  it("com avisos: contagem, barra por gravidade, régua do ano anterior e nota de leitura", () => {
    const resposta = respostaRadar(entrada);
    expect(resposta.valor).toBe("4 avisos");
    expect(resposta.segmentos.map((segmento) => segmento.rotulo)).toEqual([
      "Atenção especial",
      "Atenção",
      "Acompanhamento",
    ]);
    expect(resposta.regua).toBe("Em 2024, foi 1 aviso");
    expect(resposta.notas.join(" ")).toContain("Mais avisos não quer dizer");
  });

  it("sem avisos: 'Nenhum aviso' com nota de limite e sem a palavra conformidade", () => {
    const resposta = respostaRadar({
      ...entrada,
      resumo: resumoRadar([], 2025),
    });
    expect(resposta.valor).toBe("Nenhum aviso");
    expect(resposta.segmentos).toEqual([]);
    expect(resposta.notas.join(" ")).toContain("em 11 temas");
    expect(JSON.stringify(resposta).toLowerCase()).not.toContain(
      "conformidade",
    );
  });

  it("sem portal municipal: '—', nunca 'Nenhum aviso'", () => {
    const resposta = respostaRadar({ ...entrada, semProvedorMunicipal: true });
    expect(resposta.valor).toBe("—");
    expect(resposta.semProvedorMunicipal).toBe(true);
  });

  it("ano ainda não analisado: '—' e sem régua", () => {
    const resposta = respostaRadar({ ...entrada, ano: 2026 });
    expect(resposta.valor).toBe("—");
    expect(resposta.medida).toContain("ainda não analisou 2026");
    expect(resposta.regua).toBeNull();
  });

  it("ano antes do início dos dados da cidade: '—', o Radar não analisou, nunca 'Nenhum aviso'", () => {
    const resposta = respostaRadar({
      ...entrada,
      ano: 2020,
      anoInicial: 2021,
      resumo: resumoRadar([], 2020),
      resumoAnoAnterior: null,
    });
    expect(resposta.valor).toBe("—");
    expect(resposta.medida).toContain("O Radar não analisou 2020");
    expect(resposta.medida).toContain("começam em 2021");
    expect(JSON.stringify(resposta)).not.toContain("Nenhum aviso");
    expect(resposta.regua).toBeNull();
  });

  it("ano igual ao início dos dados é analisado normalmente", () => {
    const resposta = respostaRadar({
      ...entrada,
      ano: 2021,
      anoInicial: 2021,
      resumo: resumoRadar([], 2021),
      resumoAnoAnterior: null,
    });
    expect(resposta.valor).toBe("Nenhum aviso");
  });

  it("primeiro ano da série: sem régua", () => {
    expect(
      respostaRadar({ ...entrada, resumoAnoAnterior: null }).regua,
    ).toBeNull();
  });

  it("régua no singular, plural e zero", () => {
    const comAnterior = (total: number) =>
      respostaRadar({
        ...entrada,
        resumoAnoAnterior: { ...entrada.resumo, total },
      }).regua;
    expect(comAnterior(0)).toBe("Em 2024, não houve aviso");
    expect(comAnterior(3)).toBe("Em 2024, foram 3 avisos");
  });
});
