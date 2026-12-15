import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildAlertaUrl, TIPOS_ANOMALIA_MONITORADOS } from "../radar-url";

const RAIZ_WEB = join(__dirname, "..", "..");

/**
 * Confere no código-fonte que cada id existe. O que o código-fonte não vê (id montado por variável,
 * item recolhido que abre pelo hash) é coberto renderizando as páginas: `previdencia/page.spec.tsx`,
 * `despesas/page.spec.tsx`, `pessoal/page.spec.tsx` e `orcamento/page.spec.tsx`.
 */

/** Arquivos que podem declarar o `id` de uma seção, por página de destino. */
const FONTES_POR_PAGINA: Record<string, string[]> = {
  despesas: ["app/[portalSlug]/despesas/page.tsx"],
  pessoal: [
    "app/[portalSlug]/pessoal/page.tsx",
    "components/pessoal-regime-section.tsx",
  ],
  orcamento: ["app/[portalSlug]/orcamento/page.tsx"],
  previdencia: [
    "app/[portalSlug]/previdencia/page.tsx",
    "components/previdencia/previdencia-causas-section.tsx",
    "components/previdencia-patrimonio-historico-section.tsx",
  ],
};

const declaraId = (arquivo: string, id: string): boolean =>
  readFileSync(join(RAIZ_WEB, arquivo), "utf8").includes(`id="${id}"`);

describe("âncoras de saída do Radar (buildAlertaUrl)", () => {
  const destinos = TIPOS_ANOMALIA_MONITORADOS.map((tipoAnomalia) => ({
    tipoAnomalia,
    url: buildAlertaUrl({ tipoAnomalia, portalSlug: "cidade" }),
  })).filter(({ url }) => url.includes("#"));

  it("cada tipo com âncora aponta para uma página que mapeamos", () => {
    expect(destinos.length).toBeGreaterThan(0);
    destinos.forEach(({ url }) => {
      const pagina = url.split("#")[0].split("/")[2];
      expect(Object.keys(FONTES_POR_PAGINA), url).toContain(pagina);
    });
  });

  it.each(destinos)(
    "$tipoAnomalia: o id de $url existe na página de destino",
    ({ url }) => {
      const [caminho, id] = url.split("#");
      const pagina = caminho.split("/")[2];
      const encontrou = FONTES_POR_PAGINA[pagina].some((arquivo) =>
        declaraId(arquivo, id),
      );
      expect(encontrou, `#${id} não existe em /${pagina}`).toBe(true);
    },
  );
});
