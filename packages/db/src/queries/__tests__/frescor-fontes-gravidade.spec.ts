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

/** Primeira coluna de cada linha do seed e a frequência (segunda), respeitando aspas. */
function frequenciasDoSeed(): string[] {
  const [, ...linhas] = readFileSync(SEED, "utf8").trim().split("\n");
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
