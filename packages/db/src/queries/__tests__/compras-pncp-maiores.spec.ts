import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "../../client";
import {
  getMaioresComprasPncp,
  getQuantidadeComprasPncp,
} from "../compras-pncp";

const PORTAL = "portal_pncp_maiores_teste";
const OUTRO_PORTAL = "portal_pncp_maiores_outro_teste";

const compra = (dados: {
  portalSlug?: string;
  controle: string;
  ano?: number;
  estimado: number | null;
  publicacao: string;
  situacao?: string;
}) => ({
  portal_slug: dados.portalSlug ?? PORTAL,
  numero_controle_pncp: dados.controle,
  ano: dados.ano ?? 2033,
  objeto: `Objeto ${dados.controle}`,
  modalidade: "pregao_eletronico",
  situacao_compra: dados.situacao ?? "divulgada_no_pncp",
  valor_total_estimado: dados.estimado,
  data_publicacao_pncp: dados.publicacao,
  registro_de_precos: false,
});

const limpar = async () => {
  await db
    .deleteFrom("fct_pncp_compras")
    .where("portal_slug", "in", [PORTAL, OUTRO_PORTAL])
    .execute();
  await db
    .deleteFrom("fct_licitacoes_itens")
    .where("portal_slug", "in", [PORTAL, OUTRO_PORTAL])
    .execute();
};

describe("getMaioresComprasPncp", () => {
  beforeAll(async () => {
    await limpar();
    await db
      .insertInto("fct_pncp_compras")
      .values([
        // A maior compra é a mais antiga: fora de qualquer corte por data.
        compra({
          controle: "antiga-maior",
          estimado: 900000,
          publicacao: "2033-01-02",
        }),
        compra({ controle: "c1", estimado: 500, publicacao: "2033-06-01" }),
        compra({ controle: "c2", estimado: 700, publicacao: "2033-06-02" }),
        compra({ controle: "c3", estimado: 600, publicacao: "2033-06-03" }),
        compra({
          controle: "empate-b",
          estimado: 800,
          publicacao: "2033-06-04",
        }),
        compra({
          controle: "empate-a",
          estimado: 800,
          publicacao: "2033-06-05",
        }),
        compra({
          controle: "sem-valor",
          estimado: null,
          publicacao: "2033-07-01",
        }),
        compra({
          controle: "valor-zero",
          estimado: 0,
          publicacao: "2033-07-02",
        }),
        // Maiores que todas, mas fora do ranking pela situação; entram só na contagem.
        compra({
          controle: "anulada-enorme",
          estimado: 99000000,
          publicacao: "2033-08-01",
          situacao: "anulada",
        }),
        compra({
          controle: "revogada-enorme",
          estimado: 98000000,
          publicacao: "2033-08-02",
          situacao: "revogada",
        }),
        compra({
          controle: "outro-ano",
          ano: 2032,
          estimado: 99999999,
          publicacao: "2032-07-02",
        }),
        compra({
          portalSlug: OUTRO_PORTAL,
          controle: "outro-municipio",
          estimado: 99999999,
          publicacao: "2033-07-03",
        }),
      ])
      .execute();
  });

  afterAll(limpar);

  const controles = async (limit?: number) =>
    (await getMaioresComprasPncp({ portalSlug: PORTAL, ano: 2033, limit })).map(
      (compraEncontrada) => compraEncontrada.numeroControlePncp,
    );

  it("traz as 5 maiores do ano por valor, sobre todas as compras, com empate pelo número de controle", async () => {
    expect(await controles()).toEqual([
      "antiga-maior",
      "empate-a",
      "empate-b",
      "c2",
      "c3",
    ]);
  });

  it("deixa de fora compra sem valor ou com valor zero", async () => {
    const todas = await controles(20);
    expect(todas).toHaveLength(6);
    expect(todas).not.toContain("sem-valor");
    expect(todas).not.toContain("valor-zero");
  });

  it("compra anulada ou revogada, mesmo enorme, não entra no ranking", async () => {
    const todas = await controles(20);
    expect(todas).not.toContain("anulada-enorme");
    expect(todas).not.toContain("revogada-enorme");
    // As duas existem no ano (a contagem as inclui); sem o filtro de situação liderariam o ranking.
    const existentes = await db
      .selectFrom("fct_pncp_compras")
      .select("numero_controle_pncp")
      .where("portal_slug", "=", PORTAL)
      .where("numero_controle_pncp", "in", [
        "anulada-enorme",
        "revogada-enorme",
      ])
      .execute();
    expect(existentes).toHaveLength(2);
  });

  it("conta as compras do ano do município, de qualquer situação e valor", async () => {
    expect(
      await getQuantidadeComprasPncp({ portalSlug: PORTAL, ano: 2033 }),
    ).toBe(10);
    expect(
      await getQuantidadeComprasPncp({ portalSlug: PORTAL, ano: 2032 }),
    ).toBe(1);
    expect(
      await getQuantidadeComprasPncp({ portalSlug: PORTAL, ano: 1999 }),
    ).toBe(0);
    expect(await getQuantidadeComprasPncp({ portalSlug: " ", ano: 2033 })).toBe(
      0,
    );
  });

  it("respeita o limite pedido", async () => {
    expect(await controles(2)).toEqual(["antiga-maior", "empate-a"]);
  });

  it("não mistura outro ano nem outro município", async () => {
    const todas = await controles(20);
    expect(todas).not.toContain("outro-ano");
    expect(todas).not.toContain("outro-municipio");
  });

  it("sem portal informado, devolve lista vazia", async () => {
    expect(await getMaioresComprasPncp({ portalSlug: " ", ano: 2033 })).toEqual(
      [],
    );
  });
});
