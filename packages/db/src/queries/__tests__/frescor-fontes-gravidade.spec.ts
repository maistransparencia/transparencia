import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  CICLOS_DE_ATRASO_GRAVE,
  DIAS_POR_CICLO_DA_FREQUENCIA,
  type FrescorFonteLinha,
  montarFrescorFontes,
} from "../frescor-fontes";

const DATA_REFERENCIA = "2031-06-10";

const SEED = join(
  __dirname,
  "../../../../../elt/transform/seeds/seed_fontes_coleta.csv",
);

/**
 * Frequência (segunda coluna) de cada linha do seed. O parse é um `split(",")`,
 * válido porque a primeira coluna (slug da fonte) nunca tem vírgula nem aspas;
 * o teste abaixo trava essa premissa.
 */
function frequenciasDoSeed(): string[] {
  const [, ...linhas] = readFileSync(SEED, "utf8").trim().split(/\r?\n/);
  return linhas.map((linha) => linha.split(",")[1]);
}

function linha(
  frequencia: string,
  toleranciaDias: number | null,
  diasDesdeColeta: number,
): FrescorFonteLinha {
  const coleta = new Date(
    Date.parse(DATA_REFERENCIA) - diasDesdeColeta * 86_400_000,
  );
  return {
    fonte: "fonte_teste",
    descricao_dados: "dados de teste",
    nome_fonte: null,
    url_fonte: null,
    esfera_fonte: "nacional",
    frequencia_esperada: frequencia,
    situacao_monitoramento: "monitorado",
    ultima_coleta_em: coleta.toISOString(),
    tolerancia_dias: toleranciaDias,
    periodo_mais_recente_fim: null,
    granularidade_periodo: null,
    defasagem_publicacao_dias: null,
  };
}

const gravidade = (
  frequencia: string,
  toleranciaDias: number | null,
  diasDesdeColeta: number,
) =>
  montarFrescorFontes(
    [linha(frequencia, toleranciaDias, diasDesdeColeta)],
    DATA_REFERENCIA,
  )[0].gravidadeAtraso;

describe("gravidade do atraso da coleta", () => {
  it("o mapa de ciclos cobre toda frequência do seed, menos sob_demanda", () => {
    const frequencias = [...new Set(frequenciasDoSeed())].filter(
      (frequencia) => frequencia !== "sob_demanda",
    );
    expect(frequencias.length).toBeGreaterThan(0);
    frequencias.forEach((frequencia) => {
      expect(DIAS_POR_CICLO_DA_FREQUENCIA[frequencia]).toBeGreaterThan(0);
    });
  });

  it("o parse do seed vale: a primeira coluna não tem aspas", () => {
    const [, ...linhas] = readFileSync(SEED, "utf8").trim().split(/\r?\n/);
    linhas.forEach((linha) => {
      expect(linha.split(",")[0]).not.toContain('"');
    });
  });

  it("em dia: nenhuma", () => {
    expect(gravidade("diaria", 4, 3)).toBe("nenhuma");
  });

  it("passou do prazo mas dentro de 2 ciclos: leve", () => {
    // tolerância 4 + atraso de 2 dias (2 ciclos de 1 dia) = 6 dias
    expect(gravidade("diaria", 4, 6)).toBe("leve");
    expect(gravidade("diaria", 4, 5)).toBe("leve");
  });

  it("atraso acima de 2 ciclos: grave", () => {
    expect(gravidade("diaria", 4, 7)).toBe("grave");
    // semanal: 2 ciclos = 14 dias de atraso além dos 10 de tolerância
    expect(gravidade("semanal", 10, 24)).toBe("leve");
    expect(gravidade("semanal", 10, 25)).toBe("grave");
    expect(CICLOS_DE_ATRASO_GRAVE).toBe(2);
  });

  it("tolerância 0: no dia da coleta nenhuma; depois, o atraso conta desde o primeiro dia", () => {
    expect(gravidade("diaria", 0, 0)).toBe("nenhuma");
    expect(gravidade("diaria", 0, 1)).toBe("leve");
    expect(gravidade("diaria", 0, 2)).toBe("leve");
    expect(gravidade("diaria", 0, 3)).toBe("grave");
  });

  it("limite exato de 2 ciclos: leve; um dia a mais: grave (mensal e anual)", () => {
    // mensal: ciclo de 30 dias, tolerância 30
    expect(gravidade("mensal", 30, 30)).toBe("nenhuma");
    expect(gravidade("mensal", 30, 31)).toBe("leve");
    expect(gravidade("mensal", 30, 90)).toBe("leve");
    expect(gravidade("mensal", 30, 91)).toBe("grave");
    // anual: ciclo de 365 dias, tolerância 365
    expect(gravidade("anual", 365, 365)).toBe("nenhuma");
    expect(gravidade("anual", 365, 1095)).toBe("leve");
    expect(gravidade("anual", 365, 1096)).toBe("grave");
  });

  it("frequência fora do mapa ou sem tolerância nunca vira grave", () => {
    expect(gravidade("quinzenal", 4, 400)).toBe("leve");
    expect(gravidade("diaria", null, 400)).toBe("nenhuma");
  });

  it("fonte sem registro ou não monitorada não tem gravidade de atraso", () => {
    const base = linha("diaria", 4, 400);
    const [semRegistro, naoMonitorada] = montarFrescorFontes(
      [
        { ...base, situacao_monitoramento: "sem_registro" },
        { ...base, situacao_monitoramento: "nao_monitorado" },
      ],
      DATA_REFERENCIA,
    );
    expect(semRegistro.gravidadeAtraso).toBe("nenhuma");
    expect(naoMonitorada.gravidadeAtraso).toBe("nenhuma");
  });
});
