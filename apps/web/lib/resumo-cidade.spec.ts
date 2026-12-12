import { describe, expect, it } from "vitest";
import {
  buildResumoCidade,
  calcularVereditosDaHome,
  type ResumoCidadeEntrada,
  TITULO_GRUPO_RESUMO,
} from "./resumo-cidade";

const minimo = (percentualAplicado: number, limite: number) => ({
  limite,
  percentualAplicado,
  baseLegal: null,
  urlBaseLegal: null,
  resultado: "cumpriu" as const,
});

const comPortal: ResumoCidadeEntrada = {
  anoExercicio: 2026,
  anoAtual: 2026,
  somenteFederalEstadual: false,
  lrfPessoal: {
    ano: 2026,
    periodo: 2,
    periodicidade: "quadrimestral",
    percentualDespesaPessoal: 40,
    despesaPessoal12Meses: 4_000_000,
    receitaCorrenteLiquidaAjustada: 10_000_000,
    statusLrf: "normal",
    limites: { maximo: 54, prudencial: 51.3, alerta: 48.6 },
  },
  resumoObras: { totalObras: 31, emExecucao: 30, paralisadas: 0 },
  minimoSaude: minimo(40.9, 15),
  minimoEducacao: { ...minimo(15.6, 25), resultado: "abaixo" },
  ideb: { atual: 5.7, crescimentoPontos: 0.3 },
  emendasResumo: {
    ano: 2026,
    recebidoFavorecido: 16_900_000,
    pagoEmenda: 1_000_000,
    quantidadeEmendas: 20,
    quantidadeChegou: 17,
  },
  arrecadacao: { totalArrecadado: 139_900_000, percentualPrevisto: 89.6 },
  despesa: {
    totalPago: 131_600_000,
    totalDotacao: 200_000_000,
    percentualPago: 64,
  },
  caixa: {
    totalOficial: 494_900_000,
    variacaoAnualPercentual: 10.1,
    anoAnterior: 2025,
  },
  licitacoes: {
    veredito: "licitações em aberto",
    valor: "12",
  },
};

const semPortal: ResumoCidadeEntrada = {
  ...comPortal,
  somenteFederalEstadual: true,
  licitacoes: null,
};

const temas = (entrada: ResumoCidadeEntrada) =>
  buildResumoCidade(entrada).map((grupo) => ({
    grupo: grupo.grupo,
    temas: grupo.linhas.map((linha) => linha.tema),
  }));

describe("calcularVereditosDaHome", () => {
  it("licitacoes: false (sem card) não gera veredito; com card, gera um neutro por último", () => {
    const semCard = calcularVereditosDaHome({ ...comPortal, licitacoes: null });
    expect(semCard.map((item) => item.tema)).not.toContain("licitacoes");
    const comCard = calcularVereditosDaHome(comPortal);
    expect(comCard.at(-1)).toMatchObject({ tema: "licitacoes", tom: "neutro" });
  });
});

describe("buildResumoCidade", () => {
  it("cidade com portal: grupos em dia e para acompanhar, sem grupo de atenção (grupo vazio não aparece)", () => {
    const grupos = buildResumoCidade(comPortal);
    expect(grupos.map((grupo) => grupo.grupo)).toEqual([
      "em_dia",
      "acompanhar",
    ]);
    expect(grupos.map((grupo) => grupo.titulo)).toEqual([
      TITULO_GRUPO_RESUMO.em_dia,
      TITULO_GRUPO_RESUMO.acompanhar,
    ]);
  });

  it("pessoal abaixo do prudencial e sem obra parada: nada em Merece atenção", () => {
    expect(temas(comPortal).some((item) => item.grupo === "atencao")).toBe(
      false,
    );
  });

  it("educação gera duas linhas para o mesmo card (mínimo e Ideb)", () => {
    const linhas = buildResumoCidade(comPortal).flatMap(
      (grupo) => grupo.linhas,
    );
    const educacao = linhas.filter((linha) => linha.href === "#educacao");
    expect(educacao.map((linha) => linha.tema).sort()).toEqual([
      "ideb",
      "minimo_educacao",
    ]);
    expect(linhas.find((linha) => linha.tema === "ideb")).toMatchObject({
      tom: "ok",
      veredito: "Subiu, era 5,4",
      valor: "5,7",
    });
  });

  it("mínimo de educação abaixo no ano atual é neutro, 'Em andamento'", () => {
    const linha = buildResumoCidade(comPortal)
      .flatMap((grupo) => grupo.linhas)
      .find((item) => item.tema === "minimo_educacao");
    expect(linha).toMatchObject({
      tom: "neutro",
      veredito: "Em andamento, mínimo de 25% no ano",
    });
  });

  it("mínimo de educação abaixo com o ano encerrado vai para Merece atenção", () => {
    const grupos = buildResumoCidade({ ...comPortal, anoExercicio: 2025 });
    expect(grupos[0]).toMatchObject({ grupo: "atencao" });
    expect(grupos[0]?.linhas.map((linha) => linha.tema)).toEqual([
      "minimo_educacao",
    ]);
  });

  it("obra parada e pessoal acima do prudencial: atenção, na ordem dos temas", () => {
    const grupos = buildResumoCidade({
      ...comPortal,
      resumoObras: { totalObras: 31, emExecucao: 29, paralisadas: 2 },
      lrfPessoal: comPortal.lrfPessoal && {
        ...comPortal.lrfPessoal,
        statusLrf: "prudencial",
      },
    });
    expect(
      grupos[0]?.linhas.map((linha) => [linha.tema, linha.veredito]),
    ).toEqual([
      ["obras", "2 obras paradas"],
      ["pessoal", "Acima do limite prudencial"],
    ]);
  });

  it("Ideb que caiu é warn", () => {
    const linha = buildResumoCidade({
      ...comPortal,
      ideb: { atual: 5.1, crescimentoPontos: -0.3 },
    })
      .flatMap((grupo) => grupo.linhas)
      .find((item) => item.tema === "ideb");
    expect(linha).toMatchObject({ tom: "warn", veredito: "Caiu, era 5,4" });
  });

  it("licitações: linha neutra em Para acompanhar, com o texto e o valor do card, e sem linha sem card", () => {
    const linha = buildResumoCidade(comPortal)
      .flatMap((grupo) => grupo.linhas)
      .find((item) => item.tema === "licitacoes");
    expect(linha).toMatchObject({
      tom: "neutro",
      href: "#licitacoes",
      veredito: "licitações em aberto",
      valor: "12",
    });
    const semCard = buildResumoCidade({ ...comPortal, licitacoes: null });
    expect(
      semCard.flatMap((item) => item.linhas.map((l) => l.tema)),
    ).not.toContain("licitacoes");
  });

  it("sem portal da Prefeitura: sem arrecadação nem despesa", () => {
    const todos = temas(semPortal).flatMap((item) => item.temas);
    expect(todos).not.toContain("arrecadacao");
    expect(todos).not.toContain("despesa");
    expect(todos).toContain("emendas");
    expect(todos).toContain("caixa");
  });

  it("com portal: arrecadação, despesa e caixa trazem o mesmo valor do card", () => {
    const linhas = buildResumoCidade(comPortal).flatMap(
      (grupo) => grupo.linhas,
    );
    const porTema = (tema: string) =>
      linhas.find((linha) => linha.tema === tema);
    expect(porTema("arrecadacao")).toMatchObject({
      veredito: "89,6% da previsão do ano",
      href: "#dinheiro-publico",
    });
    expect(porTema("despesa")).toMatchObject({
      veredito: "64,0% do valor autorizado",
      href: "#orcamento-pago",
    });
    expect(porTema("caixa")).toMatchObject({
      veredito: "10,1% a mais que em 2025",
      href: "#caixa-bancos",
    });
  });

  it("dado a conferir ou oculto no gasto com pessoal não gera linha", () => {
    const base = comPortal.lrfPessoal;
    if (!base) throw new Error("fixture");
    const oculto = temas({
      ...comPortal,
      lrfPessoal: { ...base, ocultoPorAnoAnterior: true },
    });
    const aConferir = temas({
      ...comPortal,
      lrfPessoal: { ...base, dadoAConferir: true },
    });
    expect(oculto.flatMap((item) => item.temas)).not.toContain("pessoal");
    expect(aConferir.flatMap((item) => item.temas)).not.toContain("pessoal");
  });

  it("sem nenhum dado, o resumo fica vazio", () => {
    expect(
      buildResumoCidade({
        anoExercicio: 2026,
        anoAtual: 2026,
        somenteFederalEstadual: true,
        lrfPessoal: null,
        resumoObras: null,
        minimoSaude: null,
        minimoEducacao: null,
        ideb: null,
        emendasResumo: null,
        arrecadacao: null,
        despesa: null,
        caixa: null,
        licitacoes: null,
      }),
    ).toEqual([]);
  });

  it("selo nunca vazio, para todo status de pessoal, resultado de mínimo e variação do Ideb", () => {
    const linhasDe = (entrada: ResumoCidadeEntrada) =>
      buildResumoCidade(entrada).flatMap((grupo) => grupo.linhas);
    const entradas: ResumoCidadeEntrada[] = [
      ...(["normal", "alerta", "prudencial", "excedido"] as const).map(
        (statusLrf) => ({
          ...comPortal,
          lrfPessoal: comPortal.lrfPessoal && {
            ...comPortal.lrfPessoal,
            statusLrf,
          },
        }),
      ),
      ...(["cumpriu", "abaixo", "parcial"] as const).flatMap((resultado) =>
        [true, false].map((anoFechado) => ({
          ...comPortal,
          anoExercicio: anoFechado ? 2025 : 2026,
          minimoSaude: { ...minimo(10, 15), resultado },
          minimoEducacao: { ...minimo(10, 25), resultado },
        })),
      ),
      ...([5.4, 5.7, 6, null] as const).map((anterior) => ({
        ...comPortal,
        ideb: {
          atual: 5.7,
          crescimentoPontos: anterior === null ? null : 5.7 - anterior,
        },
      })),
      {
        ...comPortal,
        resumoObras: { totalObras: 3, emExecucao: 1, paralisadas: 2 },
      },
    ];
    const vereditos = entradas.flatMap(linhasDe).map((linha) => linha.veredito);
    expect(vereditos.length).toBeGreaterThan(0);
    expect(vereditos.every((texto) => texto.trim().length > 0)).toBe(true);
  });

  it("pessoal excedido usa o texto de acima do limite máximo", () => {
    const linhas = buildResumoCidade({
      ...comPortal,
      lrfPessoal: comPortal.lrfPessoal && {
        ...comPortal.lrfPessoal,
        statusLrf: "excedido",
      },
    }).flatMap((grupo) => grupo.linhas);
    expect(linhas.find((linha) => linha.tema === "pessoal")?.veredito).toBe(
      "Acima do limite máximo",
    );
  });

  it("a queda de caixa fica em tom neutro, sem alerta", () => {
    const linhas = buildResumoCidade({
      ...comPortal,
      caixa: {
        totalOficial: 1_000_000,
        variacaoAnualPercentual: -30,
        anoAnterior: 2025,
      },
    }).flatMap((grupo) => grupo.linhas);
    expect(linhas.find((linha) => linha.tema === "caixa")).toMatchObject({
      tom: "neutro",
      veredito: "30,0% a menos que em 2025",
    });
  });
});
