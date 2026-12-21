import type { LicitacaoItemDTO } from "./licitacoes-metrics";

// Sem acesso ao banco: pode ser importado por componentes de cliente.
/**
 * Itens de uma licitação dentro do lote (chaveado só pelo número): com a entidade do processo,
 * descarta os itens de outra entidade com o mesmo número e mantém os sem entidade identificada.
 */
export function itensDaLicitacao(
  itens: LicitacaoItemDTO[] | undefined,
  empresaId?: string | null,
): LicitacaoItemDTO[] {
  if (!itens) return [];
  if (!empresaId) return itens;
  return itens.filter(
    (item) => item.empresaId === null || item.empresaId === empresaId,
  );
}
