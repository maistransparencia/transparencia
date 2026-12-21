import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  TIPOS_ANOMALIA_MONITORADOS,
  TIPOS_ANOMALIA_NAO_MONITORADOS,
} from "../radar-url";

const RAIZ_REPO = join(__dirname, "..", "..", "..", "..");
const ler = (caminho: string) => readFileSync(join(RAIZ_REPO, caminho), "utf8");

const tiposEm = (fonte: string, padrao: RegExp): string[] =>
  Array.from(fonte.matchAll(padrao), (achado) => achado[1]);

describe("tipos de aviso do Radar", () => {
  const uniaoDoBanco = (() => {
    const fonte = ler("packages/db/src/queries/radar-civico-alertas.ts");
    const trecho = fonte.slice(
      fonte.indexOf("export type TipoAnomalia"),
      fonte.indexOf("(string & {})"),
    );
    return tiposEm(trecho, /\| "([a-z_]+)"/g);
  })();
  const declarados = [
    ...TIPOS_ANOMALIA_MONITORADOS,
    ...TIPOS_ANOMALIA_NAO_MONITORADOS,
  ];

  it("a leitura da união do banco encontrou os tipos", () => {
    expect(uniaoDoBanco.length).toBeGreaterThan(0);
  });

  it("todo tipo do banco é monitorado ou está na lista explícita de não monitorados", () => {
    expect(uniaoDoBanco.filter((tipo) => !declarados.includes(tipo))).toEqual(
      [],
    );
  });

  it("a lista de monitorados não tem tipo que o banco desconhece", () => {
    expect(declarados.filter((tipo) => !uniaoDoBanco.includes(tipo))).toEqual(
      [],
    );
  });

  it("todo tipo com rota própria em buildAlertaUrl está declarado", () => {
    const comRota = tiposEm(
      ler("apps/web/lib/radar-url.ts"),
      /case "([a-z_]+)":/g,
    );
    expect(comRota.filter((tipo) => !declarados.includes(tipo))).toEqual([]);
  });

  it("um tipo não pode estar nas duas listas", () => {
    expect(
      TIPOS_ANOMALIA_NAO_MONITORADOS.filter((tipo) =>
        (TIPOS_ANOMALIA_MONITORADOS as readonly string[]).includes(tipo),
      ),
    ).toEqual([]);
  });
});
