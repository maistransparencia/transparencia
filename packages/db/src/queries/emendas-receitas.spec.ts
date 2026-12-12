import { describe, expect, it } from "vitest";
import type { EmendasEstaduaisDTO } from "./emendas-estaduais";
import { emendasEstaduaisVazio } from "./emendas-estaduais";
import type { ComparacaoReceitaEstadualDTO } from "./emendas-estaduais-receita";
import type { EmendasFederaisDTO } from "./emendas-federais";
import { montarEmendasReceitas } from "./emendas-receitas";

const comparacao: ComparacaoReceitaEstadualDTO = {
  ano: 2026,
  situacao: "nao_identificado",
  posicaoExecucao: null,
  emendasConsideradas: 0,
  emendasSemPagoInformado: 0,
  pagoEstado: null,
  arrecadadoOutrasTransferenciasCorrente: null,
  arrecadadoOutrasTransferenciasCapital: null,
  arrecadadoOutrasTransferencias: null,
  valorAindaNaoApareceNaReceita: null,
};

const programadoZerado = {
  emendasFederaisTransferenciaEspecialProgramado: 0,
  emendasFederaisIndividuaisProgramado: 0,
  emendasFederaisBancadaProgramado: 0,
  emendasFederaisComissaoProgramado: 0,
  emendasFederaisDemaisProgramado: 0,
  emendasEstaduaisTransferenciaEspecialProgramado: 0,
  emendasEstaduaisDemaisProgramado: 0,
  emendasTotalProgramado: 0,
  emendasTotalEmpenhado: 0,
};

function federais(
  emendas: Array<{ tipoEmenda: string; recebidoFavorecido: number | null }>,
): EmendasFederaisDTO {
  const recebido = emendas.reduce(
    (total, emenda) => total + (emenda.recebidoFavorecido ?? 0),
    0,
  );
  return {
    totais: {
      quantidadeEmendas: emendas.length,
      quantidadeChegou: emendas.length,
      pagoEmenda: 0,
      recebidoFavorecido: recebido,
      recebidoOutrosFavorecidos: 0,
    },
    dataArquivo: "2026-11-01",
    emendas,
  } as unknown as EmendasFederaisDTO;
}

function estaduais(
  emendas: Array<{ modalidade: string; valor: number; pago: number | null }>,
): EmendasEstaduaisDTO {
  return {
    ...emendasEstaduaisVazio,
    situacao: "com_emendas",
    posicaoExecucao: "08/2026",
    emendas: emendas.map((emenda) => ({
      modalidade: emenda.modalidade,
      valor: emenda.valor,
      execucao: emenda.pago === null ? null : { pago: emenda.pago },
    })),
  } as unknown as EmendasEstaduaisDTO;
}

const base = {
  ano: 2026,
  semDadoDaUniao: false,
  estaduais: emendasEstaduaisVazio,
  comparacaoEstadual: comparacao,
  programado: programadoZerado,
};

describe("montarEmendasReceitas", () => {
  it("separa o recebido federal em Pix e demais, pelo tipo da União", () => {
    const dto = montarEmendasReceitas({
      ...base,
      federais: federais([
        { tipoEmenda: "transferencia_especial", recebidoFavorecido: 100 },
        { tipoEmenda: "bancada", recebidoFavorecido: 300 },
        { tipoEmenda: "comissao", recebidoFavorecido: null },
      ]),
    });
    expect(dto.federal.recebido).toMatchObject({
      total: 400,
      transferenciaEspecial: 100,
      demais: 300,
      quantidadeEmendas: 2,
    });
    expect(dto.temEmendas).toBe(true);
  });

  it("só estadual: federal fica ausente, sem R$ 0 inventado", () => {
    const dto = montarEmendasReceitas({
      ...base,
      federais: federais([]),
      estaduais: estaduais([
        { modalidade: "transferencia_especial", valor: 200, pago: null },
        { modalidade: "execucao_direta", valor: 999, pago: null },
      ]),
    });
    expect(dto.federal.recebido).toBeNull();
    expect(dto.estadual.transferenciaEspecial).toMatchObject({
      previsto: 200,
      pago: null,
      emendasSemPagoInformado: 1,
    });
    expect(dto.temEmendas).toBe(true);
  });

  it("estadual com pago informado soma só o pago informado", () => {
    const dto = montarEmendasReceitas({
      ...base,
      federais: federais([]),
      estaduais: estaduais([
        { modalidade: "transferencia_especial", valor: 200, pago: 50 },
        { modalidade: "transferencia_especial", valor: 100, pago: null },
      ]),
    });
    expect(dto.estadual.transferenciaEspecial).toMatchObject({
      previsto: 300,
      pago: 50,
      emendasSemPagoInformado: 1,
    });
  });

  it("só programado: nenhum recebido, e o programado soma esferas sem misturar estágios", () => {
    const dto = montarEmendasReceitas({
      ...base,
      semDadoDaUniao: true,
      federais: federais([]),
      programado: {
        ...programadoZerado,
        emendasFederaisBancadaProgramado: 1769411,
        emendasFederaisIndividuaisProgramado: 100,
        emendasEstaduaisDemaisProgramado: 50,
        emendasTotalProgramado: 1769561,
        emendasTotalEmpenhado: 10,
      },
    });
    expect(dto.federal.recebido).toBeNull();
    expect(dto.federal.semDadoDaUniao).toBe(true);
    expect(dto.federal.programado.total).toBe(1769511);
    expect(dto.federal.programado.transferenciaEspecial).toBe(0);
    expect(dto.estadual.programado.total).toBe(50);
    expect(dto.empenhadoCadastro).toBe(10);
    expect(dto.temEmendas).toBe(true);
  });

  it("sem emenda em nenhum estágio o bloco não aparece", () => {
    const dto = montarEmendasReceitas({ ...base, federais: federais([]) });
    expect(dto.temEmendas).toBe(false);
  });
});
