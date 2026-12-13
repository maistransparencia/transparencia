import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const RAIZ_WEB = join(__dirname, "..");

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

const comStatValueLg = ["app", "components"]
  .flatMap((pasta) => listarFontes(join(RAIZ_WEB, pasta)))
  .filter((arquivo) => readFileSync(arquivo, "utf8").includes("stat-value-lg"))
  .map((arquivo) => relative(RAIZ_WEB, arquivo))
  .sort();

describe("um stat-value-lg por página, dentro do AnswerBlock", () => {
  it("nenhuma página nova escreve stat-value-lg à mão", () => {
    const novos = comStatValueLg.filter(
      (arquivo) => !EXCECOES_JUSTIFICADAS.includes(arquivo),
    );
    expect(novos).toEqual([]);
  });

  it("a lista de exceções só tem arquivos que ainda usam stat-value-lg", () => {
    const jaMigrados = EXCECOES_JUSTIFICADAS.filter(
      (arquivo) => !comStatValueLg.includes(arquivo),
    );
    expect(jaMigrados).toEqual([]);
  });
});
