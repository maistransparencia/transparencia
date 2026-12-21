import { describe, expect, it } from "vitest";
import { itensDaLicitacao } from "../licitacao-itens-entidade";
import type { LicitacaoItemDTO } from "../licitacoes-metrics";

const item = (itemId: string, empresaId: string | null): LicitacaoItemDTO =>
  ({ itemId, empresaId }) as LicitacaoItemDTO;

describe("itensDaLicitacao", () => {
  const lote = [item("fundo", "9"), item("prefeitura", "7"), item("sem", null)];

  it("com a entidade, descarta itens de outra entidade e mantém os sem entidade identificada", () => {
    expect(itensDaLicitacao(lote, "9").map((i) => i.itemId)).toEqual([
      "fundo",
      "sem",
    ]);
  });

  it("sem entidade, devolve tudo; sem itens, lista vazia", () => {
    expect(itensDaLicitacao(lote, null)).toHaveLength(3);
    expect(itensDaLicitacao(undefined, "9")).toEqual([]);
  });
});
