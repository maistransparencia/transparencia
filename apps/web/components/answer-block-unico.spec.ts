import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const RAIZ_WEB = join(__dirname, "..");
const RAIZ_UI = join(RAIZ_WEB, "..", "..", "packages", "ui", "src");

/** Único dono do `stat-value-lg` fora das exceções: o `AnswerBlock`. */
const DONO_DO_STAT_VALUE_LG =
  "../../packages/ui/src/components/answer-block.tsx";

/**
 * Exceções justificadas ao "um `stat-value-lg` por página, dentro do AnswerBlock".
 * `hero-dois-valores.tsx` só é usado por `emendas-federais-section.tsx` (/emendas),
 * que a story 29.10 redesenha; migrar aqui seria refazer o trabalho. A 29.10
 * remove esta linha (e o componente).
 */
const EXCECOES_JUSTIFICADAS = ["components/hero-dois-valores.tsx"];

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
      (arquivo) =>
        arquivo !== DONO_DO_STAT_VALUE_LG &&
        !EXCECOES_JUSTIFICADAS.includes(arquivo),
    );
    expect(novos).toEqual([]);
  });

  it("o AnswerBlock é o dono do stat-value-lg em packages/ui", () => {
    expect(comStatValueLg).toContain(DONO_DO_STAT_VALUE_LG);
    expect(
      comStatValueLg.filter((arquivo) => arquivo.startsWith("../../packages")),
    ).toEqual([DONO_DO_STAT_VALUE_LG]);
  });

  it("a lista de exceções só tem arquivos que ainda usam stat-value-lg", () => {
    const jaMigrados = EXCECOES_JUSTIFICADAS.filter(
      (arquivo) => !comStatValueLg.includes(arquivo),
    );
    expect(jaMigrados).toEqual([]);
  });

  it("a exceção do hero só é usada por /emendas, até a 29.10 redesenhar a página", () => {
    const quemImporta = [
      ...["app", "components"].flatMap((pasta) =>
        listarFontes(join(RAIZ_WEB, pasta)),
      ),
    ]
      .filter((arquivo) =>
        /from "\.{1,2}\/(.*\/)?hero-dois-valores"|@\/components\/hero-dois-valores/.test(
          readFileSync(arquivo, "utf8"),
        ),
      )
      .map((arquivo) => relative(RAIZ_WEB, arquivo));
    expect(quemImporta).toEqual(["components/emendas-federais-section.tsx"]);
  });
});
