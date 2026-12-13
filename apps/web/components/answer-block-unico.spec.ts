import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const RAIZ_WEB = join(__dirname, "..");

/**
 * Páginas ainda não migradas para o `AnswerBlock`. Cada migração remove a sua
 * linha; ao fim da story a lista fica vazia e nenhum `stat-value-lg` sobra fora
 * de `packages/ui`.
 */
const AINDA_NAO_MIGRADOS = [
  "app/[portalSlug]/despesas/page.tsx",
  "app/[portalSlug]/receitas/page.tsx",
  "app/[portalSlug]/orcamento/page.tsx",
  "app/[portalSlug]/pessoal/pessoal-sem-provedor.tsx",
  "app/[portalSlug]/pessoal/page.tsx",
  "components/hero-dois-valores.tsx",
  "components/educacao/educacao-destaques.tsx",
  "components/educacao/educacao-resposta.tsx",
  "components/saude/saude-minimo-destaque.tsx",
  "components/saude/saude-destaques.tsx",
  "components/obras/obras-resposta.tsx",
];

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
      (arquivo) => !AINDA_NAO_MIGRADOS.includes(arquivo),
    );
    expect(novos).toEqual([]);
  });

  it("a lista de pendentes só tem arquivos que ainda usam stat-value-lg", () => {
    const jaMigrados = AINDA_NAO_MIGRADOS.filter(
      (arquivo) => !comStatValueLg.includes(arquivo),
    );
    expect(jaMigrados).toEqual([]);
  });
});
