import { describe, expect, it } from "vitest";
import {
  agruparVereditos,
  type CalcularVereditosCidadeParams,
  calcularVereditosCidade,
  estadoDoMinimoLegal,
  pessoalAcimaDoPrudencial,
  TEMAS_VEREDITO,
  type TemaVeredito,
} from "../veredito-cidade";

const base: CalcularVereditosCidadeParams = {
  anoExercicio: 2026,
  anoAtual: 2026,
};

const doTema = (params: CalcularVereditosCidadeParams, tema: TemaVeredito) =>
  calcularVereditosCidade(params).find((item) => item.tema === tema);

describe("calcularVereditosCidade", () => {
  it("sem dado nenhum não gera linha", () => {
    expect(calcularVereditosCidade(base)).toEqual([]);
  });

  describe("gasto com pessoal", () => {
    it.each([
      ["normal", "ok", "em_dia"],
      ["alerta", "ok", "em_dia"],
      ["prudencial", "warn", "atencao"],
      ["excedido", "danger", "atencao"],
    ] as const)("%s vira %s", (statusLrf, tom, grupo) => {
      expect(
        doTema({ ...base, pessoal: { statusLrf } }, "pessoal"),
      ).toMatchObject({ tom, grupo });
    });

    it("sem status (dado a conferir) não gera linha", () => {
      expect(doTema({ ...base, pessoal: { statusLrf: null } }, "pessoal")).toBe(
        undefined,
      );
    });
  });

  describe("obras", () => {
    it("obra parada é warn", () => {
      expect(
        doTema({ ...base, obras: { totalObras: 31, paralisadas: 1 } }, "obras"),
      ).toMatchObject({ tom: "warn", codigoVeredito: "obras_paradas" });
    });

    it("sem obra parada é neutro", () => {
      expect(
        doTema({ ...base, obras: { totalObras: 30, paralisadas: 0 } }, "obras"),
      ).toMatchObject({ tom: "neutro", grupo: "acompanhar" });
    });

    it("sem obras não gera linha", () => {
      expect(
        doTema({ ...base, obras: { totalObras: 0, paralisadas: 0 } }, "obras"),
      ).toBe(undefined);
    });
  });

  describe.each([
    ["saude", "minimoSaude"],
    ["minimo_educacao", "minimoEducacao"],
  ] as const)("mínimo de %s", (tema, campo) => {
    it("cumprido é ok, em qualquer ano", () => {
      expect(
        doTema({ ...base, [campo]: { resultado: "cumpriu" } }, tema),
      ).toMatchObject({ tom: "ok" });
    });

    it("abaixo no ano atual é neutro em andamento", () => {
      expect(
        doTema({ ...base, [campo]: { resultado: "abaixo" } }, tema),
      ).toMatchObject({ tom: "neutro", grupo: "acompanhar" });
    });

    it("abaixo com o ano encerrado é warn", () => {
      expect(
        doTema(
          {
            anoExercicio: 2025,
            anoAtual: 2026,
            [campo]: { resultado: "abaixo" },
          },
          tema,
        ),
      ).toMatchObject({ tom: "warn", grupo: "atencao" });
    });

    it("parcial nunca dá atenção", () => {
      expect(
        doTema(
          {
            anoExercicio: 2025,
            anoAtual: 2026,
            [campo]: { resultado: "parcial" },
          },
          tema,
        ),
      ).toMatchObject({ tom: "neutro" });
    });

    it("sem dado não gera linha", () => {
      expect(
        doTema({ ...base, [campo]: { resultado: "sem_dado" } }, tema),
      ).toBe(undefined);
    });
  });

  describe("ideb", () => {
    it.each([
      { atual: 5.7, anterior: 5.4, tom: "ok", codigoVeredito: "ideb_subiu" },
      {
        atual: 5.4,
        anterior: 5.4,
        tom: "neutro",
        codigoVeredito: "ideb_igual",
      },
      { atual: 5.1, anterior: 5.4, tom: "warn", codigoVeredito: "ideb_caiu" },
      {
        atual: 5.7,
        anterior: null,
        tom: "neutro",
        codigoVeredito: "ideb_sem_comparacao",
      },
    ] as const)(
      "$atual contra $anterior",
      ({ atual, anterior, ...esperado }) => {
        expect(
          doTema({ ...base, ideb: { atual, anterior } }, "ideb"),
        ).toMatchObject(esperado);
      },
    );

    it("sem nota atual não gera linha", () => {
      expect(
        doTema({ ...base, ideb: { atual: null, anterior: 5.4 } }, "ideb"),
      ).toBe(undefined);
    });
  });

  it("emendas, arrecadação, despesa e caixa são sempre neutros", () => {
    const vereditos = calcularVereditosCidade({
      ...base,
      emendas: true,
      arrecadacao: true,
      despesa: true,
      caixa: true,
    });
    expect(vereditos.map((item) => item.tom)).toEqual([
      "neutro",
      "neutro",
      "neutro",
      "neutro",
    ]);
  });
});

describe("agruparVereditos", () => {
  it("grupo vazio não aparece: pessoal abaixo do prudencial e sem obra parada", () => {
    const grupos = agruparVereditos(
      calcularVereditosCidade({
        ...base,
        pessoal: { statusLrf: "normal" },
        obras: { totalObras: 5, paralisadas: 0 },
      }),
    );
    expect(grupos.map((item) => item.grupo)).toEqual(["em_dia", "acompanhar"]);
  });

  it("danger vem antes de warn e depois vale a ordem dos temas", () => {
    const grupos = agruparVereditos(
      calcularVereditosCidade({
        ...base,
        obras: { totalObras: 5, paralisadas: 2 },
        ideb: { atual: 5, anterior: 6 },
        pessoal: { statusLrf: "excedido" },
      }),
    );
    expect(grupos).toHaveLength(1);
    expect(grupos[0]?.vereditos.map((item) => item.tema)).toEqual([
      "pessoal",
      "obras",
      "ideb",
    ]);
  });
});

describe("regras do mínimo e do prudencial no db", () => {
  it("estadoDoMinimoLegal: abaixo só é abaixo com o ano encerrado", () => {
    expect(estadoDoMinimoLegal("cumpriu", false)).toBe("normal");
    expect(estadoDoMinimoLegal("abaixo", true)).toBe("abaixo");
    expect(estadoDoMinimoLegal("abaixo", false)).toBe("parcial");
    expect(estadoDoMinimoLegal("parcial", true)).toBe("parcial");
    expect(estadoDoMinimoLegal("dados_incompletos", true)).toBe("incompleto");
    expect(estadoDoMinimoLegal("desconhecido", true)).toBeNull();
    expect(estadoDoMinimoLegal(null, true)).toBeNull();
  });

  it("pessoalAcimaDoPrudencial: alcançar o prudencial já conta", () => {
    expect(pessoalAcimaDoPrudencial(51.3, 51.3)).toBe(true);
    expect(pessoalAcimaDoPrudencial(51.29, 51.3)).toBe(false);
  });
});

describe("ordem dos temas", () => {
  it("o veredito sai na ordem de TEMAS_VEREDITO quando todos os temas têm valor", () => {
    const vereditos = calcularVereditosCidade({
      anoExercicio: 2026,
      anoAtual: 2026,
      pessoal: { statusLrf: "normal" },
      obras: { totalObras: 2, paralisadas: 0 },
      minimoSaude: { resultado: "cumpriu" },
      minimoEducacao: { resultado: "cumpriu" },
      ideb: { atual: 5, anterior: 4 },
      emendas: true,
      arrecadacao: true,
      despesa: true,
      caixa: true,
      licitacoes: true,
    });
    expect(vereditos.map((item) => item.tema)).toEqual([...TEMAS_VEREDITO]);
  });
});
