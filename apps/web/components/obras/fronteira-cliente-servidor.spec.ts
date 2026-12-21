import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const RAIZ_WEB = resolve(__dirname, "../..");
const EXTENSOES = ["", ".ts", ".tsx", "/index.ts", "/index.tsx"];

/** Módulos de valor que um arquivo importa (ignora `import type` e especificadores só de tipo). */
const importsDeValor = (fonte: string): string[] =>
  [
    ...fonte.matchAll(
      /^(?:import|export)\s+(type\s+)?([^;]*?)\s*from\s*"([^"]+)";/gm,
    ),
  ]
    .filter(([, tipo, especificadores]) => {
      if (tipo) return false;
      const nomes = especificadores
        .replace(/[{}]/g, "")
        .split(",")
        .map((nome) => nome.trim())
        .filter(Boolean);
      return !(
        nomes.length > 0 && nomes.every((nome) => nome.startsWith("type "))
      );
    })
    .map(([, , , modulo]) => modulo);

const resolverArquivo = (de: string, modulo: string): string | null => {
  const base = modulo.startsWith("@/")
    ? join(RAIZ_WEB, modulo.slice(2))
    : modulo.startsWith(".")
      ? resolve(dirname(de), modulo)
      : null;
  if (!base) return null;
  const achado = EXTENSOES.map((extensao) => `${base}${extensao}`).find(
    (candidato) => existsSync(candidato) && /\.(ts|tsx)$/.test(candidato),
  );
  return achado ?? null;
};

/** Caminho do primeiro import de valor de `@transparencia/db` ou `pg` alcançável a partir do arquivo. */
const caminhoAteServidor = (
  arquivo: string,
  visitados: Set<string> = new Set(),
): string[] | null => {
  if (visitados.has(arquivo)) return null;
  visitados.add(arquivo);
  const modulos = importsDeValor(readFileSync(arquivo, "utf8"));
  if (
    modulos.some((modulo) => modulo === "@transparencia/db" || modulo === "pg")
  ) {
    return [arquivo];
  }
  return modulos.reduce<string[] | null>((achado, modulo) => {
    if (achado) return achado;
    const destino = resolverArquivo(arquivo, modulo);
    const caminho = destino ? caminhoAteServidor(destino, visitados) : null;
    return caminho ? [arquivo, ...caminho] : null;
  }, null);
};

const modulosDeClienteDeObras = readdirSync(__dirname)
  .filter((nome) => nome.endsWith(".tsx") && !nome.endsWith(".spec.tsx"))
  .map((nome) => join(__dirname, nome))
  .filter((arquivo) =>
    readFileSync(arquivo, "utf8").trimStart().startsWith('"use client"'),
  );

describe("fronteira entre servidor e cliente em obras", () => {
  it("encontra os módulos de cliente de obras", () => {
    expect(modulosDeClienteDeObras.length).toBeGreaterThan(0);
  });

  it.each(modulosDeClienteDeObras.map((arquivo) => [arquivo]))(
    "%s não alcança @transparencia/db nem pg, direto ou por import indireto",
    (arquivo) => {
      const caminho = caminhoAteServidor(arquivo);
      expect(
        caminho?.map((passo) => passo.replace(`${RAIZ_WEB}/`, "")),
      ).toBeUndefined();
    },
  );

  it("view-model.ts importa só estes módulos de valor", () => {
    const fonte = readFileSync(
      join(RAIZ_WEB, "app/[portalSlug]/obras/view-model.ts"),
      "utf8",
    );
    expect(importsDeValor(fonte).sort()).toEqual([
      "@/lib/constants/fontes-oficiais",
      "@/lib/constants/legislacao",
      "@transparencia/ui",
    ]);
  });
});
