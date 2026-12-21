import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const RAIZ_WEB = join(__dirname, "..");
const RAIZ_UI = join(RAIZ_WEB, "..", "..", "packages", "ui", "src");

/** Único dono do `stat-value-lg` fora das exceções: o `AnswerBlock`. */
const DONO_DO_STAT_VALUE_LG =
  "../../packages/ui/src/components/answer-block.tsx";

const listarFontes = (pasta: string): string[] =>
  readdirSync(pasta, { withFileTypes: true }).flatMap((entrada) => {
    const caminho = join(pasta, entrada.name);
    if (entrada.isDirectory()) {
      return entrada.name === "node_modules" || entrada.name === ".next"
        ? []
        : listarFontes(caminho);
    }
    return /\.(ts|tsx)$/.test(entrada.name) && !/\.spec\./.test(entrada.name)
      ? [caminho]
      : [];
  });

const comStatValueLg = [
  ...["app", "components"].flatMap((pasta) =>
    listarFontes(join(RAIZ_WEB, pasta)),
  ),
  ...listarFontes(RAIZ_UI),
]
  .filter((arquivo) => readFileSync(arquivo, "utf8").includes("stat-value-lg"))
  .map((arquivo) => relative(RAIZ_WEB, arquivo))
  .sort();

describe("um stat-value-lg por página, dentro do AnswerBlock", () => {
  it("nenhuma página nova escreve stat-value-lg à mão", () => {
    const novos = comStatValueLg.filter(
      (arquivo) => arquivo !== DONO_DO_STAT_VALUE_LG,
    );
    expect(novos).toEqual([]);
  });

  it("o AnswerBlock é o dono do stat-value-lg em packages/ui", () => {
    expect(comStatValueLg).toContain(DONO_DO_STAT_VALUE_LG);
    expect(
      comStatValueLg.filter((arquivo) => arquivo.startsWith("../../packages")),
    ).toEqual([DONO_DO_STAT_VALUE_LG]);
  });
});
