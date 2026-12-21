import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const RAIZ_WEB = join(__dirname, "..", "..");
const ler = (arquivo: string) => readFileSync(join(RAIZ_WEB, arquivo), "utf8");

const COMPONENTES_DE_CLIENTE = [
  "components/radar-linha.tsx",
  "components/radar-anomalia-card.tsx",
  "components/radar-civico-feed.tsx",
];

describe("Radar: fronteira servidor/cliente", () => {
  it.each(COMPONENTES_DE_CLIENTE)(
    "%s é de cliente e só importa tipos do view-model",
    (arquivo) => {
      const fonte = ler(arquivo);
      expect(fonte.startsWith('"use client"')).toBe(true);
      const importsDoViewModel = fonte
        .split("\n")
        .filter((linha) => linha.includes("view-model"));
      importsDoViewModel.forEach((linha) => {
        expect(linha).not.toMatch(/^import \{/);
      });
      expect(fonte).not.toMatch(/radar\/(view-model|loader)/);
    },
  );

  it("a Resposta é calculada no servidor: o componente só recebe o resultado pronto", () => {
    const fonte = ler("components/radar-resposta.tsx");
    expect(fonte).not.toContain('"use client"');
    expect(fonte).not.toMatch(/respostaRadar\(|resumoRadar\(/);
    expect(ler("app/[portalSlug]/radar/view-model.ts")).toContain(
      "respostaRadar(",
    );
  });
});

describe("Radar: celular (390px e 360px)", () => {
  it("a linha do aviso empilha no celular e deixa o texto encolher", () => {
    const fonte = ler("components/radar-linha.tsx");
    expect(fonte).toContain("flex-col");
    expect(fonte).toContain("sm:flex-row");
    expect(fonte).toContain("min-w-0");
    expect(fonte).toContain("min-h-11");
  });

  it.each([
    "app/[portalSlug]/radar/page.tsx",
    "components/radar-avisos-lista.tsx",
    "components/radar-linha.tsx",
    "components/radar-resposta.tsx",
  ])("%s não força rolagem lateral", (arquivo) => {
    expect(ler(arquivo)).not.toMatch(/overflow-x|min-w-\[|w-\[\d+px\]/);
  });
});
