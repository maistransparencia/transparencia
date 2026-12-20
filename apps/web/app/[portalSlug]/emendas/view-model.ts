import type {
  EmendaFederalDTO,
  EmendasFederaisDTO,
  EmendasFederaisFavorecidosDTO,
  EnteMunicipalEmendaDTO,
  FavorecidoEmendaDTO,
  InstrumentoEmendaDTO,
} from "@transparencia/db";
import { getPartialYearPeriod, toTitleCase } from "@transparencia/ui";
import type { FonteDaPaginaViewModel } from "@/lib/frescor-fontes";
import {
  nomeExibicaoFavorecido,
  rotuloCategoriaFavorecido,
  rotuloTipoEmendaFederal,
} from "@/lib/rotulos-emendas-federais";
import type { RespostaEmendas } from "@/lib/situacao-cidade";
import type { RawEmendasFederaisData } from "./loader";

export interface FornecedorEmendaLinha extends FavorecidoEmendaDTO {
  nomeExibicao: string;
  categoriaRotulo: string;
}

export interface EnteMunicipalLinha extends EnteMunicipalEmendaDTO {
  nomeExibicao: string;
}

/** Convênio ou parceria da emenda com os textos como a tela mostra. */
export interface InstrumentoEmendaLinha extends InstrumentoEmendaDTO {
  tipoRotulo: string;
  objetoExibicao: string | null;
  /** Período em que o instrumento vale: publicação do convênio, ou início e fim da execução da parceria. */
  dataInicio: string | null;
}

/** Linha da lista de emendas: só rótulos e agrupamentos de exibição; nenhuma conta nova. */
export interface EmendaFederalLinha extends EmendaFederalDTO {
  instrumentos: InstrumentoEmendaLinha[];
  tipoRotulo: string;
  /** Autor da emenda como a tela mostra; nulo quando a fonte não informa (a tela explica a ausência conforme o tipo da emenda). */
  autorExibicao: string | null;
  /** Finalidade que a União registra (ação, programa e subfunção), em texto legível; nulo quando a fonte não traz. */
  finalidadeExibicao: string | null;
  programaExibicao: string | null;
  subfuncaoExibicao: string | null;
  fornecedores: FornecedorEmendaLinha[];
}

export interface EmendasFederaisViewModel {
  portalSlug: string;
  selectedYear?: number;
  emendas: EmendasFederaisDTO;
  linhas: EmendaFederalLinha[];
  entesMunicipais: EnteMunicipalLinha[];
  favorecidos: EmendasFederaisFavorecidosDTO | null;
  /** Nenhum valor recebido por ente municipal: a tela mostra "—" com a causa, nunca "R$ 0". */
  semRecebido: boolean;
  semEmendas: boolean;
  /** Resposta do topo, já calculada no servidor; nula sem ano escolhido. */
  resposta: RespostaEmendas | null;
  seloFonte: FonteDaPaginaViewModel | null;
  isCurrentYear: boolean;
  /** "jan–nov" do arquivo da União no ano em andamento; vazio fora dele. */
  partialPeriod: string;
  /** As cinco emendas que mais pesaram no que chegou à Prefeitura (ordenação de exibição). */
  maiores: EmendaFederalLinha[];
  /** Quantidade de emendas da lista, por extenso ("1 emenda", "32 emendas"). */
  quantidadeEmendasTexto: string;
  /** "M delas com dinheiro recebido em {ano}"; nulo quando todas as emendas da lista receberam (nada a explicar). */
  quantidadeRecebidaTexto: string | null;
}

const QUANTIDADE_DE_MAIORES = 5;

/** Nome de parlamentar em maiúsculas e minúsculas (cada autor, se houver mais de um); bancada e comissão aparecem como a fonte traz. */
const autorDaEmenda = (nome: string | null): string | null => {
  if (!nome) return null;
  return nome
    .split("; ")
    .map((parte) =>
      /^(bancada|comiss)/i.test(parte) ? parte : toTitleCase(parte),
    )
    .join("; ");
};

/** A fonte traz a finalidade em MAIÚSCULAS: vira frase (primeira letra maiúscula); texto que já vem misto fica como está. */
const textoLegivel = (texto: string | null): string | null => {
  if (!texto) return null;
  if (texto !== texto.toUpperCase()) return texto;
  // Siglas entre parênteses, como "(SUS)", ficam em maiúsculas.
  const minusculo = texto.replace(/\([^)]*\)|[^(]+/g, (parte) =>
    parte.startsWith("(") ? parte : parte.toLowerCase(),
  );
  return minusculo.charAt(0).toUpperCase() + minusculo.slice(1);
};

const ROTULO_INSTRUMENTO: Record<InstrumentoEmendaDTO["tipo"], string> = {
  convenio: "Convênio",
  parceria: "Parceria",
};

const linhaFornecedor = (
  fornecedor: FavorecidoEmendaDTO,
): FornecedorEmendaLinha => ({
  ...fornecedor,
  nomeExibicao: nomeExibicaoFavorecido(
    fornecedor.nomeFavorecido,
    fornecedor.categoria,
  ),
  categoriaRotulo: rotuloCategoriaFavorecido(fornecedor.categoria),
});

export function buildEmendasFederaisViewModel({
  portalSlug,
  selectedYear,
  emendas,
  favorecidos,
  isCurrentYear = false,
  resposta = null,
  seloFonte = null,
}: Pick<RawEmendasFederaisData, "portalSlug" | "selectedYear" | "favorecidos"> &
  Partial<
    Pick<RawEmendasFederaisData, "isCurrentYear" | "resposta" | "seloFonte">
  > & {
    emendas: EmendasFederaisDTO;
  }): EmendasFederaisViewModel {
  const fornecedoresPorEmenda = (favorecidos?.fornecedores ?? []).reduce(
    (grupos, fornecedor) =>
      grupos.set(fornecedor.codigoEmenda, [
        ...(grupos.get(fornecedor.codigoEmenda) ?? []),
        linhaFornecedor(fornecedor),
      ]),
    new Map<string, FornecedorEmendaLinha[]>(),
  );
  const linhas = emendas.emendas.map(
    (emenda): EmendaFederalLinha => ({
      ...emenda,
      tipoRotulo: rotuloTipoEmendaFederal(emenda.tipoEmenda),
      autorExibicao: autorDaEmenda(emenda.nomeAutorEmenda),
      finalidadeExibicao: textoLegivel(emenda.nomeAcao),
      programaExibicao: textoLegivel(emenda.nomePrograma),
      subfuncaoExibicao: textoLegivel(emenda.nomeSubfuncao),
      instrumentos: emenda.instrumentos.map((instrumento) => ({
        ...instrumento,
        tipoRotulo: ROTULO_INSTRUMENTO[instrumento.tipo],
        objetoExibicao: textoLegivel(instrumento.objeto),
      })),
      fornecedores: fornecedoresPorEmenda.get(emenda.codigoEmenda) ?? [],
    }),
  );
  const quantidade = emendas.totais.quantidadeEmendas;
  return {
    portalSlug,
    selectedYear,
    emendas,
    favorecidos,
    linhas,
    maiores: linhas
      .filter((linha) => (linha.recebidoFavorecido ?? 0) > 0)
      .toSorted(
        (a, b) => (b.recebidoFavorecido ?? 0) - (a.recebidoFavorecido ?? 0),
      )
      .slice(0, QUANTIDADE_DE_MAIORES),
    entesMunicipais: (favorecidos?.entesMunicipais ?? []).map((ente) => ({
      ...ente,
      nomeExibicao: nomeExibicaoFavorecido(
        ente.nomeFavorecido,
        "ente_municipal",
      ),
    })),
    resposta,
    seloFonte,
    isCurrentYear,
    partialPeriod: isCurrentYear
      ? getPartialYearPeriod(emendas.dataArquivo)
      : "",
    quantidadeEmendasTexto: `${quantidade} ${quantidade === 1 ? "emenda" : "emendas"}`,
    quantidadeRecebidaTexto:
      emendas.totais.quantidadeChegou === quantidade
        ? null
        : `${emendas.totais.quantidadeChegou} delas com dinheiro recebido${selectedYear === undefined ? "" : ` em ${selectedYear}`}`,
    semRecebido: emendas.totais.quantidadeChegou === 0,
    semEmendas: emendas.totais.quantidadeEmendas === 0,
  };
}
