import type { ResumoObrasDTO } from "@transparencia/db";
import {
  estadoDoMinimoLegal,
  pessoalAcimaDoPrudencial,
  TEXTO_FARMACIA_FORA_DA_BASE,
} from "@transparencia/db";
import type {
  BarraSegmento,
  CardRodapeProps,
  TomVereditoUi,
} from "@transparencia/ui";
import { fmtCompact, fmtDate, fmtNumber, fmtPercent } from "@transparencia/ui";
import type { EducacaoResumoCardData } from "@/components/educacao-resumo-card";
import {
  FONTES_OFICIAIS,
  type FonteOficial,
} from "@/lib/constants/fontes-oficiais";
import {
  TEXTOS_DADO_A_CONFERIR,
  TEXTOS_PERIODO_OCULTO,
} from "@/lib/dado-a-conferir";
import {
  type LrfDividaEntrada,
  montarSecaoDivida,
  TEXTOS_DIVIDA,
} from "@/lib/divida-lrf";
import { temEducacaoDestaque } from "@/lib/educacao-destaque";
import { pickTense } from "@/lib/escopo-bloco";
import type { LicitacoesHomeModel } from "@/lib/licitacoes-home";
import type { ResumoCidadeLinha } from "@/lib/resumo-cidade";

export type AreaSituacao =
  | "saude"
  | "obras"
  | "educacao"
  | "lrf"
  | "divida"
  | "emendas"
  | "licitacoes";
export type StatusFarmaciaCard =
  | "conforme"
  | "apagao"
  | "indisponivel"
  | "sem_unidade_municipal";
/** Selo de veredito do card: o mesmo tom e texto da linha do resumo, vindos de `calcularVereditosCidade`. */
export interface SeloCard {
  tom: TomVereditoUi;
  texto: string;
}

export type EstadoApoioMinimo = "normal" | "parcial" | "abaixo" | "incompleto";
export type SentidoVariacao = "subiu" | "caiu";

export interface MinimoLegalEntrada {
  limite: number | null;
  percentualAplicado: number | null;
  baseLegal: string | null;
  urlBaseLegal: string | null;
  /** Resultado do mínimo calculado no `@transparencia/db`; o card só escolhe o que mostrar. */
  resultado?: string | null;
}

/** Linha de apoio com a régua legal (mínimo exigido) que sustenta a manchete. */
export interface ApoioMinimoModel {
  pergunta: string;
  estado: EstadoApoioMinimo;
  texto: string;
  /** Percentuais já formatados, para o par "Aplicado / Exigido por lei" acima da barra. */
  aplicadoTexto: string;
  limiteTexto: string;
  /** Largura da barra aplicada, em escala de 0 a 100%. */
  barraPercentual: number;
  /** Posição do traço do mínimo, em escala de 0 a 100%. */
  tracoMinimoPercentual: number;
  baseLegal: string | null;
  urlBaseLegal: string | null;
}

/** Emendas federais da cidade no ano do pagamento, como o `@transparencia/db` entrega; o card só escolhe o que mostrar. */
export interface EmendasResumoEntrada {
  ano: number;
  recebidoFavorecido: number;
  pagoEmenda: number;
  quantidadeEmendas: number;
  quantidadeChegou: number;
  /** Data (aaaa-mm-dd) do Portal da Transparência da União de onde vêm os valores; nulo se a fonte não informa. */
  dataArquivo?: string | null;
}

/** Último RGF de despesa com pessoal do ano, como o `@transparencia/db` entrega; o card só escolhe o que mostrar. */
export interface LrfPessoalEntrada {
  periodo: number;
  periodicidade: "quadrimestral" | "semestral";
  ano: number;
  percentualDespesaPessoal: number;
  /** Despesa com pessoal dos 12 meses até o fim do período, em reais, como no RGF. */
  despesaPessoal12Meses: number;
  /** Receita corrente líquida ajustada do RGF, em reais. */
  receitaCorrenteLiquidaAjustada: number;
  statusLrf: "normal" | "alerta" | "prudencial" | "excedido" | null;
  limites: { maximo: number; prudencial: number; alerta: number } | null;
  /** A receita do período foge dos vizinhos ou é implausível diante do gasto com pessoal (indício de erro do ente na fonte): sem barra e sem veredito. */
  dadoAConferir?: boolean;
  /** Período marcado de ano anterior ao recente: o card não mostra número nem valores e explica o motivo. */
  ocultoPorAnoAnterior?: boolean;
}

/** Trecho de texto corrido; `destaque` marca os valores-chave (a tela os desenha com `strong`). */
export interface SegmentoTexto {
  texto: string;
  destaque?: boolean;
}

/** Texto sem destaque, para quem só precisa da frase inteira (ex.: linha de card que não destaca valores). */
export const juntarSegmentos = (segmentos: SegmentoTexto[]): string =>
  segmentos.map((segmento) => segmento.texto).join("");

/** Barra do limite máximo (ex.: gasto com pessoal): o par "Aplicado / Limite legal" e os valores em reais que a sustentam. */
export interface MedidorLimiteModel {
  pergunta: string;
  texto: string;
  aplicadoTexto: string;
  limiteTexto: string;
  barraPercentual: number;
  tracoLimitePercentual: number;
  /** Acima do limite legal, ou perto dele no caso da dívida, a barra muda de tom; abaixo, segue neutra. */
  emAlerta: boolean;
  /** Pergunta do indicador em `eyebrow`, acima da régua, como nos mínimos de saúde e educação; `null` = sem. */
  eyebrow: string | null;
  /** Linha de status da régua (ex.: "Em andamento: …"), em `text-sm`; `null` = sem. */
  linhaStatus: string | null;
  /** O par "Aplicado / Limite legal" acima da barra; fora quando a linha de status já diz os dois números. */
  exibirPar: boolean;
  /** Rótulo do valor à esquerda da barra; `null` = "Aplicado". */
  rotuloAplicado: string | null;
  /** Rótulo do valor à direita da barra; `null` = "Limite legal". */
  rotuloLimite: string | null;
  /** Valores em reais do mesmo RGF, em uma frase em partes (os valores vêm com `destaque`); `null` quando não há. */
  valoresSegmentos: SegmentoTexto[] | null;
  baseLegal: string;
  /** `null` quando o seed não traz o link da base legal; a tela mostra só o nome. */
  urlBaseLegal: string | null;
}

export interface SituacaoCidadeCardModel {
  area: AreaSituacao;
  eyebrow: string;
  pergunta: string;
  /** Resposta curta em `stat-value`; `null` quando o card só tem a linha de apoio. */
  manchete: string | null;
  /** Complemento da manchete (ex.: "era 5,4"); `null` quando não há. */
  complemento: string | null;
  /** Sentido da variação, desenhado como seta ao lado do complemento. */
  sentidoComplemento: SentidoVariacao | null;
  fontes: FonteOficial[];
  /** Observação depois das fontes (ex.: a meta do Ideb); `null` quando não há. */
  notaOrigem: string | null;
  /** Linha de texto simples logo abaixo da manchete (ex.: posição no estado); `null` quando não há. */
  linhaComplementar: string | null;
  /** Aviso de que a manchete não é do ano escolhido; `null` quando é. */
  notaPeriodo: string | null;
  apoio: ApoioMinimoModel | null;
  /** Barra do limite legal máximo à direita do card; `null` quando não há. */
  medidorLimite: MedidorLimiteModel | null;
  /** Selo de veredito do tema; `null` onde o card não tem selo. */
  selo: SeloCard | null;
  /** Selo do bloco do mínimo legal (Educação tem dois blocos no mesmo card); `null` = sem. */
  seloApoio: SeloCard | null;
  /** Barra com as duas marcas do gasto com pessoal; `null` quando não há. */
  medidorPessoal: MedidorPessoalModel | null;
  detailUrl: string;
  /** Rótulo do link do rodapé; Obras e Caixa usam outros. */
  rotuloDetalhe?: string;
  /** Âncora do card na página (`#id`); `null` quando não há. */
  ancora: string | null;
  /** Conteúdo do card de licitações (lista e régua); só na área `licitacoes`. */
  licitacoes?: LicitacoesHomeModel;
  /** Linha de fonte do portal da Prefeitura, no lugar das fontes oficiais; só na área `licitacoes`. */
  fonteLinha?: Pick<
    CardRodapeProps,
    "source" | "dataUntil" | "verifiedOn"
  > | null;
}

/** Gasto com pessoal: valor medido e as duas marcas legais (prudencial em warn, máximo em ink). */
export interface MedidorPessoalModel {
  percentual: number;
  limitePrudencial: number;
  limiteMaximo: number;
  prudencialTexto: string;
  maximoTexto: string;
  aplicadoTexto: string;
  emAlerta: boolean;
}

export interface BuildSituacaoCidadeParams {
  /** Linhas do resumo (veredito e valor por tema): o card e o resumo nunca discordam. */
  vereditos: ResumoCidadeLinha[];
  ano: number;
  isCurrentYear: boolean;
  minimoSaude: MinimoLegalEntrada | null;
  resumoObras: ResumoObrasDTO | null;
  educacaoResumo: EducacaoResumoCardData | null;
  minimoEducacao: MinimoLegalEntrada | null;
  saudeDetailUrl: string;
  obrasDetailUrl: string;
  educacaoDetailUrl: string;
  /** Sem RGF no ano, o card da LRF não existe. */
  lrfPessoal?: LrfPessoalEntrada | null;
  /** Sem dívida publicada no ano, o bloco da dívida não aparece (nunca "dentro do limite" sem dado). */
  lrfDivida?: LrfDividaEntrada | null;
  /** Destino do "Ver detalhes" do card da dívida (`/orcamento#divida`). */
  orcamentoDividaUrl?: string;
  lrfDetailUrl?: string;
  /** Sem emendas federais para a cidade (ou consulta que falhou), o card não existe. */
  emendasResumo?: EmendasResumoEntrada | null;
  emendasDetailUrl?: string;
  /** Sem licitação e sem compras no ano (ou sem provedor municipal), o card não existe. */
  licitacoesHome?: LicitacoesHomeModel | null;
  licitacoesDetailUrl?: string;
  licitacoesFonteLinha?: Pick<
    CardRodapeProps,
    "source" | "dataUntil" | "verifiedOn"
  > | null;
}

const montarApoioIncompleto = (
  pergunta: string,
  ano: number,
  tema: string,
): ApoioMinimoModel => ({
  pergunta,
  estado: "incompleto",
  texto: `Em andamento: ainda não há dados completos de ${tema} de ${ano}; o percentual aparece quando forem publicados.`,
  aplicadoTexto: "",
  limiteTexto: "",
  barraPercentual: 0,
  tracoMinimoPercentual: 0,
  baseLegal: null,
  urlBaseLegal: null,
});

/** Mesma regra do veredito, vinda do db: abaixo do mínimo só é "Ainda não" com o ano encerrado. */
const estadoDoMinimo = (
  minimo: MinimoLegalEntrada | null,
  anoFechado: boolean,
): EstadoApoioMinimo | null =>
  estadoDoMinimoLegal(minimo?.resultado, anoFechado);

const montarApoioMinimo = ({
  pergunta,
  tema,
  minimo,
  ano,
  anoFechado,
}: {
  pergunta: string;
  /** Área do mínimo, dita na frase de dado incompleto ("saúde", "educação"). */
  tema: string;
  minimo: MinimoLegalEntrada | null;
  ano: number;
  anoFechado: boolean;
}): ApoioMinimoModel | null => {
  const estado = estadoDoMinimo(minimo, anoFechado);
  if (estado === null) return null;
  if (estado === "incompleto")
    return montarApoioIncompleto(pergunta, ano, tema);
  const aplicado = minimo?.percentualAplicado;
  const limite = minimo?.limite;
  if (!minimo || aplicado == null || limite == null) return null;
  const aplicadoTexto = fmtPercent(aplicado, 1);
  const limiteTexto = fmtPercent(limite, 1);
  const textos: Record<"normal" | "parcial" | "abaixo", string> = {
    normal: `Sim: ${aplicadoTexto} aplicados (mínimo de ${limiteTexto}).`,
    parcial: `Em andamento: ${aplicadoTexto} aplicados até agora (mínimo de ${limiteTexto} no ano).`,
    abaixo: `Ainda não: ${aplicadoTexto} aplicados (mínimo de ${limiteTexto}).`,
  };
  return {
    pergunta,
    estado,
    texto: textos[estado],
    aplicadoTexto,
    limiteTexto,
    barraPercentual: Math.min(Math.max(aplicado, 0), 100),
    tracoMinimoPercentual: Math.min(Math.max(limite, 0), 100),
    baseLegal: minimo.baseLegal,
    urlBaseLegal: minimo.urlBaseLegal,
  };
};

/** Selo do tema vindo do resumo: o mesmo veredito e texto da linha da página. */
const seloDoTema = (
  vereditos: ResumoCidadeLinha[],
  tema: ResumoCidadeLinha["tema"],
): SeloCard | null => {
  const linha = vereditos.find((item) => item.tema === tema);
  return linha ? { tom: linha.tom, texto: linha.veredito } : null;
};

const FONTES_SAUDE: FonteOficial[] = [
  FONTES_OFICIAIS.bnafar,
  FONTES_OFICIAIS.siops,
];
const FONTES_LRF: FonteOficial[] = [FONTES_OFICIAIS.siconfi];
const FONTES_EMENDAS: FonteOficial[] = [FONTES_OFICIAIS.cguEmendas];
const FONTES_OBRAS: FonteOficial[] = [FONTES_OFICIAIS.obrasgov];
const FONTES_EDUCACAO: FonteOficial[] = [
  FONTES_OFICIAIS.ideb,
  FONTES_OFICIAIS.siope,
];

export const PERGUNTA_REMEDIOS = "Tem remédio no posto de saúde?";
const PERGUNTA_MINIMO_SAUDE = "A Prefeitura aplica o mínimo exigido em saúde?";
const PERGUNTA_OBRAS = "As obras da cidade estão andando?";
const PERGUNTA_EDUCACAO = "A educação da cidade está melhorando?";
const PERGUNTA_LRF = "A Prefeitura respeita o limite de gasto com pessoal?";
const PERGUNTA_EMENDAS = "Quanto dinheiro de emendas federais chegou à cidade?";

const mancheteRemedios = (
  status: StatusFarmaciaCard,
  dataPosicao: string | null,
): string | null => {
  if (status === "conforme" && dataPosicao)
    return `Estoque atualizado em ${fmtDate(dataPosicao)}`;
  if (status === "conforme") return "Estoque divulgado em dia";
  if (status === "apagao") return "Sem informação de estoque";
  return null;
};

/** Card de ferramenta: sem selo e sem valor; só existe em cidade com farmácia SUS (conforme ou sem estoque divulgado). */
export interface RemediosCardModel {
  status: "conforme" | "apagao";
  pergunta: string;
  /** Data do estoque ou aviso de que não há estoque divulgado. */
  legenda: string | null;
  /** Em ano encerrado o estoque continua sendo o de hoje: o card avisa. */
  notaPeriodo: string | null;
  fontes: FonteOficial[];
  detailUrl: string;
}

export interface RemediosCardParams {
  ano: number;
  isCurrentYear: boolean;
  farmaciaStatus: StatusFarmaciaCard;
  /** Data (ISO) da posição de estoque mais recente divulgada. */
  farmaciaDataPosicao: string | null;
  farmaciaDetailUrl: string;
}

export const montarCardRemedios = (
  params: RemediosCardParams,
): RemediosCardModel | null => {
  const { farmaciaStatus, farmaciaDataPosicao } = params;
  if (farmaciaStatus !== "conforme" && farmaciaStatus !== "apagao") return null;
  return {
    status: farmaciaStatus,
    pergunta: PERGUNTA_REMEDIOS,
    legenda: mancheteRemedios(farmaciaStatus, farmaciaDataPosicao),
    notaPeriodo: params.isCurrentYear
      ? null
      : `Situação atual, não de ${params.ano}.`,
    fontes: FONTES_SAUDE,
    detailUrl: params.farmaciaDetailUrl,
  };
};

/** Card de saúde: só o mínimo exigido (a farmácia tem card próprio); sem mínimo, o card some. */
const montarCardSaude = (
  params: BuildSituacaoCidadeParams,
): SituacaoCidadeCardModel | null => {
  const { vereditos, minimoSaude, saudeDetailUrl } = params;
  const apoio = montarApoioMinimo({
    pergunta: PERGUNTA_MINIMO_SAUDE,
    tema: "saúde",
    minimo: minimoSaude,
    ano: params.ano,
    anoFechado: !params.isCurrentYear,
  });
  if (!apoio) return null;
  const incompleto = apoio.estado === "incompleto";
  return {
    area: "saude",
    eyebrow: "Saúde",
    pergunta: PERGUNTA_MINIMO_SAUDE,
    manchete: incompleto ? null : apoio.aplicadoTexto,
    complemento: incompleto ? null : "aplicados em saúde",
    sentidoComplemento: null,
    fontes: [FONTES_OFICIAIS.siops],
    notaOrigem: null,
    linhaComplementar: null,
    notaPeriodo: incompleto ? apoio.texto : null,
    apoio: incompleto ? null : apoio,
    medidorLimite: null,
    selo: seloDoTema(vereditos, "saude"),
    seloApoio: null,
    medidorPessoal: null,
    detailUrl: saudeDetailUrl,
    ancora: "saude",
  };
};

const contagemObras = (
  quantidade: number,
  singular: string,
  plural: string,
): string =>
  quantidade === 1 ? `1 ${singular}` : `${fmtNumber(quantidade)} ${plural}`;

/**
 * Manchete do card de obras. Com obra andando ou parada, a manchete é o que está
 * em andamento; sem nenhuma das duas, mostra as não iniciadas (ou as concluídas)
 * em vez de um "0 em andamento" vazio.
 */
const mancheteObras = (
  resumo: ResumoObrasDTO,
  temEtiqueta: boolean,
): { manchete: string; complemento: string | null } => {
  const { emExecucao, paralisadas, cadastradas, concluidas } = resumo;
  if (emExecucao > 0 || paralisadas > 0) {
    const paradas =
      paralisadas === 0
        ? "nenhuma parada"
        : contagemObras(paralisadas, "parada", "paradas");
    return {
      manchete: `${fmtNumber(emExecucao)} em andamento`,
      // Com a etiqueta, o motivo já diz quantas estão paradas; não repetir.
      complemento: temEtiqueta ? null : paradas,
    };
  }
  const concluidasTexto =
    concluidas > 0
      ? contagemObras(concluidas, "concluída", "concluídas")
      : null;
  if (cadastradas > 0) {
    return {
      manchete: contagemObras(cadastradas, "não iniciada", "não iniciadas"),
      complemento: concluidasTexto,
    };
  }
  return {
    manchete: concluidasTexto ?? "Nenhuma obra em andamento",
    complemento: null,
  };
};

export interface ObrasRespostaEntrada {
  resumoObras: ResumoObrasDTO;
  /** Selo do tema "obras": a home lê dos vereditos; a página usa `seloDeObras`. */
  selo: SeloCard | null;
}

export interface RespostaObras {
  pergunta: string;
  manchete: string;
  complemento: string | null;
  selo: SeloCard | null;
  /** Obras por situação, em quantidade: a mesma barra na home e em `/obras`. */
  segmentos: BarraSegmento[];
}

/** Resposta de "As obras da cidade estão andando?", igual na home e em `/obras`. */
export const respostaObras = (entrada: ObrasRespostaEntrada): RespostaObras => {
  const { resumoObras, selo } = entrada;
  const { manchete, complemento } = mancheteObras(resumoObras, selo !== null);
  return {
    pergunta: PERGUNTA_OBRAS,
    manchete,
    complemento,
    selo,
    // Ordem do ciclo da obra: pronta, andando, parada, sem começar.
    segmentos: [
      { rotulo: "Concluídas", quantidade: resumoObras.concluidas, tom: "ok" },
      {
        rotulo: "Em andamento",
        quantidade: resumoObras.emExecucao,
        tom: "brand",
      },
      { rotulo: "Paradas", quantidade: resumoObras.paralisadas, tom: "warn" },
      {
        rotulo: "Não iniciadas",
        quantidade: resumoObras.cadastradas,
        tom: "faint",
      },
      // Só aparece quando existe: obra cancelada é exceção, não etapa do ciclo.
      ...(resumoObras.canceladas > 0
        ? [
            {
              rotulo: "Canceladas",
              quantidade: resumoObras.canceladas,
              tom: "mute" as const,
            },
          ]
        : []),
    ],
  };
};

const montarCardObras = (
  params: BuildSituacaoCidadeParams,
): SituacaoCidadeCardModel | null => {
  const { vereditos, resumoObras, obrasDetailUrl } = params;
  if (!resumoObras || resumoObras.totalObras <= 0) return null;
  const resposta = respostaObras({
    resumoObras,
    selo: seloDoTema(vereditos, "obras"),
  });
  return {
    area: "obras",
    eyebrow: "Obras",
    pergunta: resposta.pergunta,
    manchete: resposta.manchete,
    complemento: resposta.complemento,
    sentidoComplemento: null,
    fontes: FONTES_OBRAS,
    notaOrigem: null,
    linhaComplementar: null,
    notaPeriodo: null,
    apoio: null,
    medidorLimite: null,
    selo: resposta.selo,
    seloApoio: null,
    medidorPessoal: null,
    detailUrl: obrasDetailUrl,
    rotuloDetalhe: "Ver detalhes",
    ancora: "obras",
  };
};

/** Legenda do valor do Ideb: diz o que a nota é e, havendo ciclo anterior, de quanto ela partiu. */
const complementoIdeb = (resumo: EducacaoResumoCardData): string => {
  const anterior = resumo.notaAnteriorValorTexto;
  return anterior ? `Ideb, era ${anterior}` : "Ideb";
};

const sentidoIdeb = (
  resumo: EducacaoResumoCardData,
): SentidoVariacao | null => {
  if (!resumo.notaAnteriorValorTexto) return null;
  if (resumo.evolucaoTom === "atencao") return "caiu";
  if (resumo.evolucaoTom === "destaque") return "subiu";
  return null;
};

export const ROTULO_SENTIDO: Record<SentidoVariacao, string> = {
  subiu: "subiu",
  caiu: "caiu",
};

const cicloAnteriorIdeb = (resumo: EducacaoResumoCardData): string => {
  const anterior = resumo.notaAnteriorValorTexto;
  if (!anterior || !resumo.evolucaoTexto)
    return "Sem ciclo anterior para comparar: o Ideb é medido a cada dois anos.";
  const sentido = sentidoIdeb(resumo);
  if (!sentido) return `Igual ao ciclo anterior (${anterior}).`;
  return `${ROTULO_SENTIDO[sentido][0].toUpperCase()}${ROTULO_SENTIDO[sentido].slice(1)} ${resumo.evolucaoTexto} desde o ciclo anterior (${anterior}).`;
};

export interface EducacaoRespostaEntrada {
  educacaoResumo: EducacaoResumoCardData | null;
  minimoEducacao: MinimoLegalEntrada | null;
  ano: number;
  isCurrentYear: boolean;
}

export interface RespostaEducacao {
  pergunta: string;
  temNota: boolean;
  /** Nota do Ideb dos anos iniciais (a mesma do card da home); "—" sem nota. */
  manchete: string;
  complemento: string | null;
  sentidoComplemento: SentidoVariacao | null;
  /** Variação por extenso, com sinal e palavra; sem ciclo anterior, diz a causa. */
  cicloAnteriorTexto: string | null;
  /** Meta do Ideb dita por extenso, com ponto final; nula quando o MEC não definiu. */
  metaTexto: string | null;
  rankingFrase: string | null;
  apoio: ApoioMinimoModel | null;
  /** Por que não há nota, quando não há. */
  semNotaCausa: string | null;
}

/** Resposta de "A educação da cidade está melhorando?", igual na home e em `/educacao`: anos iniciais, nota por ciclo. */
export const respostaEducacao = (
  entrada: EducacaoRespostaEntrada,
): RespostaEducacao => {
  const { educacaoResumo, minimoEducacao, ano, isCurrentYear } = entrada;
  const apoio = montarApoioMinimo({
    pergunta: "E a Prefeitura aplica o mínimo exigido?",
    tema: "educação",
    minimo: minimoEducacao,
    ano,
    anoFechado: !isCurrentYear,
  });
  if (!temEducacaoDestaque(educacaoResumo)) {
    return {
      pergunta: PERGUNTA_EDUCACAO,
      temNota: false,
      manchete: "—",
      complemento: null,
      sentidoComplemento: null,
      cicloAnteriorTexto: null,
      metaTexto: null,
      rankingFrase: null,
      apoio,
      semNotaCausa:
        "A nota do Ideb do 1º ao 5º ano ainda não foi publicada para esta cidade.",
    };
  }
  return {
    pergunta: PERGUNTA_EDUCACAO,
    temNota: true,
    manchete: educacaoResumo.notaIdebTexto,
    complemento: complementoIdeb(educacaoResumo),
    sentidoComplemento: sentidoIdeb(educacaoResumo),
    cicloAnteriorTexto: cicloAnteriorIdeb(educacaoResumo),
    metaTexto: educacaoResumo.metaTexto ? `${educacaoResumo.metaTexto}.` : null,
    rankingFrase: educacaoResumo.rankingFraseEstado ?? null,
    apoio,
    semNotaCausa: null,
  };
};

const montarCardEducacao = (
  params: BuildSituacaoCidadeParams,
): SituacaoCidadeCardModel | null => {
  const { vereditos, educacaoResumo, minimoEducacao, educacaoDetailUrl } =
    params;
  if (!temEducacaoDestaque(educacaoResumo)) return null;
  const resposta = respostaEducacao({
    educacaoResumo,
    minimoEducacao,
    ano: params.ano,
    isCurrentYear: params.isCurrentYear,
  });
  return {
    area: "educacao",
    eyebrow: "Educação",
    pergunta: resposta.pergunta,
    manchete: resposta.manchete,
    complemento: resposta.complemento,
    sentidoComplemento: resposta.sentidoComplemento,
    fontes: FONTES_EDUCACAO,
    notaOrigem: resposta.metaTexto,
    linhaComplementar: resposta.rankingFrase,
    notaPeriodo: null,
    apoio: resposta.apoio,
    medidorLimite: null,
    selo: seloDoTema(vereditos, "ideb"),
    seloApoio: seloDoTema(vereditos, "minimo_educacao"),
    medidorPessoal: null,
    detailUrl: educacaoDetailUrl,
    ancora: "educacao",
  };
};

const textoSituacaoLrf = (lrf: LrfPessoalEntrada): string | null => {
  const { limites, statusLrf } = lrf;
  if (lrf.ocultoPorAnoAnterior) return null;
  if (lrf.dadoAConferir)
    return TEXTOS_DADO_A_CONFERIR.valoresEnviados(
      fmtCompact(lrf.despesaPessoal12Meses),
      fmtCompact(lrf.receitaCorrenteLiquidaAjustada),
      periodoLrf(lrf),
    );
  if (!limites) return null;
  const maximo = fmtPercent(limites.maximo);
  if (statusLrf === "excedido") return `Acima do limite legal de ${maximo}.`;
  if (statusLrf === "prudencial")
    return `Acima do limite prudencial (${fmtPercent(limites.prudencial)}); o limite legal é ${maximo}.`;
  if (statusLrf === "alerta")
    return `Acima do limite de alerta (${fmtPercent(limites.alerta)}); o limite legal é ${maximo}.`;
  if (statusLrf === "normal") return `Dentro do limite legal de ${maximo}.`;
  return null;
};

export interface ArrecadacaoEntrada {
  totalArrecadado: number;
  totalPrevisto: number;
  isCurrentYear: boolean;
  selectedYear: number;
  partialPeriod?: string | null;
}

export interface RespostaArrecadacao {
  pergunta: string;
  periodo: string;
  totalTexto: string;
  temPrevisao: boolean;
  percentual: number;
  percentualTexto: string;
  larguraBarra: number;
  acimaDoPrevisto: boolean;
  previstoTexto: string;
  contexto: string;
}

/** Resposta de "Quanto dinheiro entrou?", igual na home e em `/receitas`: 1 casa no percentual, por não ser limite legal. */
export const respostaArrecadacao = (
  entrada: ArrecadacaoEntrada,
): RespostaArrecadacao => {
  const { totalArrecadado, totalPrevisto, isCurrentYear, selectedYear } =
    entrada;
  const temPrevisao = totalPrevisto > 0;
  const percentual = temPrevisao ? (totalArrecadado / totalPrevisto) * 100 : 0;
  const percentualTexto = fmtPercent(percentual, 1);
  const previstoTexto = fmtCompact(totalPrevisto);
  // Mesmo arredondamento do texto: "100,0%" nunca vem junto de "acima dos".
  const acimaDoPrevisto = temPrevisao && Math.round(percentual * 10) / 10 > 100;
  const contexto = (() => {
    if (!temPrevisao) return "Previsão do ano não informada.";
    if (acimaDoPrevisto)
      return `${fmtCompact(totalArrecadado)} arrecadados, acima dos ${previstoTexto} previstos na Lei Orçamentária Anual (LOA) de ${selectedYear}.`;
    return `${percentualTexto} da receita prevista de ${previstoTexto} para o exercício.`;
  })();
  return {
    pergunta: pickTense(
      isCurrentYear,
      "Quanto dinheiro entrou?",
      `Quanto dinheiro entrou em ${selectedYear}?`,
    ),
    periodo: isCurrentYear
      ? `arrecadado no período (${entrada.partialPeriod || "até agora"})`
      : `exercício ${selectedYear}`,
    totalTexto: fmtCompact(totalArrecadado),
    temPrevisao,
    percentual,
    percentualTexto,
    larguraBarra: Math.min(100, Math.max(0, percentual)),
    acimaDoPrevisto,
    previstoTexto,
    contexto,
  };
};

export interface ExecucaoOrcamentoEntrada {
  totalPago: number;
  totalDotacao: number;
  isCurrentYear: boolean;
  selectedYear: number;
  partialPeriod?: string | null;
  /** Percentual pago do ano anterior (0 a 100+), nulo quando não há ano anterior. */
  percentualPagoAnoAnterior: number | null;
}

export interface RespostaExecucaoOrcamento {
  pergunta: string;
  temOrcamento: boolean;
  totalPagoTexto: string;
  totalDotacaoTexto: string;
  rotuloPago: string;
  percentual: number;
  percentualTexto: string;
  larguraBarra: number;
  contexto: string;
  comparacaoAnoAnterior: string | null;
}

/** Resposta de "Quanto do orçamento a Prefeitura já pagou?", igual na home e em `/orcamento`: 1 casa no percentual, por não ser limite legal. */
export const respostaExecucaoOrcamento = (
  entrada: ExecucaoOrcamentoEntrada,
): RespostaExecucaoOrcamento => {
  const {
    totalPago,
    totalDotacao,
    isCurrentYear,
    selectedYear,
    partialPeriod,
    percentualPagoAnoAnterior,
  } = entrada;
  const temOrcamento = totalDotacao > 0;
  const percentual = temOrcamento ? (totalPago / totalDotacao) * 100 : 0;
  const percentualTexto = fmtPercent(percentual, 1);
  const contexto = (() => {
    if (!temOrcamento)
      return `Ainda não há orçamento autorizado registrado para ${selectedYear}.`;
    const base = `${percentualTexto} dos ${fmtCompact(totalDotacao)} que a Prefeitura pode gastar em ${selectedYear}.`;
    return isCurrentYear
      ? `${base} Os pagamentos se acumulam até dezembro.`
      : base;
  })();
  return {
    pergunta: pickTense(
      isCurrentYear,
      "Quanto do orçamento a Prefeitura já pagou?",
      `Quanto do orçamento a Prefeitura já pagou em ${selectedYear}?`,
    ),
    temOrcamento,
    totalPagoTexto: temOrcamento ? fmtCompact(totalPago) : "—",
    totalDotacaoTexto: fmtCompact(totalDotacao),
    rotuloPago: (() => {
      if (!isCurrentYear) return "pago no exercício";
      return partialPeriod
        ? `pago no ano até agora (${partialPeriod})`
        : "pago no ano até agora";
    })(),
    percentual,
    percentualTexto,
    larguraBarra: Math.min(100, Math.max(0, percentual)),
    contexto,
    comparacaoAnoAnterior:
      temOrcamento && percentualPagoAnoAnterior !== null
        ? `Em ${selectedYear - 1}, o ano inteiro terminou com ${fmtPercent(percentualPagoAnoAnterior, 1)} pago.`
        : null,
  };
};

const periodoLrf = (lrf: {
  periodo: number;
  periodicidade: "quadrimestral" | "semestral";
  ano: number;
}): string =>
  `${lrf.periodo}º ${lrf.periodicidade === "semestral" ? "semestre" : "quadrimestre"} de ${lrf.ano}`;

/** Aviso quando o dado do período é a conferir (receita fora dos vizinhos ou implausível pelo gasto com pessoal): valor oficial, sem barra e sem veredito. */
export const NOTA_DADO_A_CONFERIR = TEXTOS_DADO_A_CONFERIR.nota;

/** Manchete do gasto com pessoal, igual na home e em `/pessoal`: 2 casas, por ser o número que se compara com o limite legal. */
export const mancheteLrfPessoal = (
  lrf: Pick<
    LrfPessoalEntrada,
    "percentualDespesaPessoal" | "dadoAConferir" | "ocultoPorAnoAnterior"
  >,
): string => {
  if (lrf.ocultoPorAnoAnterior) return TEXTOS_PERIODO_OCULTO.manchete;
  if (lrf.dadoAConferir) return TEXTOS_DADO_A_CONFERIR.manchete;
  return fmtPercent(lrf.percentualDespesaPessoal, 2);
};

/** Barra com as duas marcas legais; sem limite do ano cadastrado, não há régua e a barra some. */
const montarMedidorPessoal = (
  lrf: LrfPessoalEntrada,
): MedidorPessoalModel | null => {
  const { limites, percentualDespesaPessoal } = lrf;
  if (!limites || lrf.dadoAConferir || lrf.ocultoPorAnoAnterior) return null;
  return {
    percentual: Math.min(Math.max(percentualDespesaPessoal, 0), 100),
    limitePrudencial: Math.min(Math.max(limites.prudencial, 0), 100),
    limiteMaximo: Math.min(Math.max(limites.maximo, 0), 100),
    prudencialTexto: fmtPercent(limites.prudencial, 2),
    maximoTexto: fmtPercent(limites.maximo, 2),
    aplicadoTexto: fmtPercent(percentualDespesaPessoal, 2),
    emAlerta: pessoalAcimaDoPrudencial(
      percentualDespesaPessoal,
      limites.prudencial,
    ),
  };
};

/** Gasto em R$ e receita corrente líquida dos 12 meses: o contexto que o percentual sozinho não dá. */
const contextoPessoal = (lrf: LrfPessoalEntrada): string | null => {
  if (lrf.dadoAConferir) return textoSituacaoLrf(lrf);
  if (lrf.ocultoPorAnoAnterior) return null;
  return `${fmtCompact(lrf.despesaPessoal12Meses)} em gasto com pessoal, para uma receita corrente líquida de ${fmtCompact(lrf.receitaCorrenteLiquidaAjustada)}, nos 12 meses até o fim do ${periodoLrf(lrf)}.`;
};

/** Card da LRF: o percentual oficial do RGF (Siconfi) de pessoal, nunca recalculado aqui. */
const montarCardLrf = (
  params: BuildSituacaoCidadeParams,
): SituacaoCidadeCardModel | null => {
  const { lrfPessoal, lrfDetailUrl } = params;
  if (!lrfPessoal || !lrfDetailUrl) return null;
  const periodo = periodoLrf(lrfPessoal);
  return {
    area: "lrf",
    eyebrow: "Gasto com pessoal",
    pergunta: PERGUNTA_LRF,
    // Período a conferir: o percentual não é a manchete (a receita informada é suspeita); só os valores enviados.
    manchete: mancheteLrfPessoal(lrfPessoal),
    complemento:
      lrfPessoal.dadoAConferir || lrfPessoal.ocultoPorAnoAnterior
        ? null
        : "da receita",
    sentidoComplemento: null,
    fontes: FONTES_LRF,
    notaOrigem: lrfPessoal.ocultoPorAnoAnterior
      ? null
      : `Número oficial do RGF (${periodo}), enviado pela Prefeitura ao Tesouro; não é calculado por nós.`,
    linhaComplementar: contextoPessoal(lrfPessoal),
    // Período a conferir: a nota (caption) fica separada da linha dos valores.
    notaPeriodo: (() => {
      if (lrfPessoal.ocultoPorAnoAnterior) return TEXTOS_PERIODO_OCULTO.motivo;
      return lrfPessoal.dadoAConferir ? NOTA_DADO_A_CONFERIR : null;
    })(),
    apoio: null,
    medidorLimite: null,
    selo: seloDoTema(params.vereditos, "pessoal"),
    seloApoio: null,
    medidorPessoal: montarMedidorPessoal(lrfPessoal),
    detailUrl: lrfDetailUrl,
    ancora: "limite-pessoal",
  };
};

/** Card da dívida na home: só em alerta (perto ou acima do limite); em situação normal a dívida fica em `/orcamento`. */
const montarCardDividaHome = (
  params: BuildSituacaoCidadeParams,
): SituacaoCidadeCardModel | null => {
  const { lrfDivida, orcamentoDividaUrl } = params;
  const secao = montarSecaoDivida(lrfDivida);
  if (!secao?.emAlerta || !orcamentoDividaUrl) return null;
  return {
    area: "divida",
    eyebrow: TEXTOS_DIVIDA.eyebrow,
    pergunta: TEXTOS_DIVIDA.pergunta,
    manchete: secao.manchete,
    complemento: null,
    sentidoComplemento: null,
    fontes: FONTES_LRF,
    notaOrigem: secao.notaPercentual,
    linhaComplementar: secao.linhaReais && juntarSegmentos(secao.linhaReais),
    notaPeriodo: null,
    apoio: null,
    medidorLimite: secao.medidor,
    selo: null,
    seloApoio: null,
    medidorPessoal: null,
    detailUrl: orcamentoDividaUrl,
    ancora: "divida",
  };
};

export interface EmendasRespostaEntrada {
  resumo: EmendasResumoEntrada;
  /** Ano anterior ao do resumo; nulo quando a consulta falhou ou não há dado. */
  anoAnterior?: Pick<
    EmendasResumoEntrada,
    "ano" | "recebidoFavorecido" | "quantidadeChegou"
  > | null;
  isCurrentYear?: boolean;
}

export type EstadoRespostaEmendas =
  | "com_recebido"
  | "sem_recebido"
  | "sem_pagamento_no_ano";

export interface RespostaEmendas {
  pergunta: string;
  estado: EstadoRespostaEmendas;
  /** Texto do card da home: o valor ou a frase curta do estado vazio. */
  manchete: string;
  /** Número da Resposta da página: "—" quando não há valor recebido. */
  valor: string;
  /** Legenda do card ("em N emendas"); nula nos estados vazios. */
  complemento: string | null;
  /** O que o número mede, na página. */
  medida: string;
  /** Ano anterior como régua; nula sem dado de comparação. */
  regua: string | null;
}

const contagemEmendas = (quantidade: number): string =>
  `${fmtNumber(quantidade)} ${quantidade === 1 ? "emenda" : "emendas"}`;

const reguaEmendas = (entrada: EmendasRespostaEntrada): string | null => {
  const { anoAnterior, isCurrentYear } = entrada;
  if (!anoAnterior || anoAnterior.quantidadeChegou <= 0) return null;
  const valor = fmtCompact(anoAnterior.recebidoFavorecido);
  return isCurrentYear
    ? `Em ${anoAnterior.ano}, o ano inteiro, chegaram ${valor}. O ano atual ainda está em andamento.`
    : `Em ${anoAnterior.ano} chegaram ${valor}.`;
};

/** Resposta de "Quanto dinheiro de emendas federais chegou à cidade?", igual na home e em `/emendas`: o recebido pela Prefeitura e pelos fundos; o pago da União nunca se soma. */
export const respostaEmendas = (
  entrada: EmendasRespostaEntrada,
): RespostaEmendas => {
  const { ano, recebidoFavorecido, quantidadeEmendas, quantidadeChegou } =
    entrada.resumo;
  if (quantidadeEmendas === 0) {
    return {
      pergunta: PERGUNTA_EMENDAS,
      estado: "sem_pagamento_no_ano",
      manchete: `Nenhuma emenda paga em ${ano}`,
      valor: "—",
      complemento: null,
      medida: `Nenhuma emenda federal foi paga à cidade em ${ano}. Escolha outro ano para ver os demais pagamentos.`,
      regua: null,
    };
  }
  if (quantidadeChegou === 0) {
    return {
      pergunta: PERGUNTA_EMENDAS,
      estado: "sem_recebido",
      manchete: "Nenhum valor recebido ainda",
      valor: "—",
      complemento: null,
      medida:
        "Nenhuma emenda aparece como recebida pela Prefeitura ou por um fundo municipal.",
      regua: null,
    };
  }
  const valor = fmtCompact(recebidoFavorecido);
  return {
    pergunta: PERGUNTA_EMENDAS,
    estado: "com_recebido",
    manchete: valor,
    valor,
    complemento: `em ${contagemEmendas(quantidadeChegou)}`,
    medida: `recebidos pela Prefeitura e pelos fundos municipais, em ${contagemEmendas(quantidadeChegou)} pagas em ${ano}. Receber o dinheiro não é o mesmo que gastá-lo.`,
    regua: reguaEmendas(entrada),
  };
};

/** Manchete e linhas do card de emendas: recebido pela Prefeitura e pelos fundos em destaque; o pago da União nunca se soma. */
const montarCardEmendas = (
  params: BuildSituacaoCidadeParams,
): SituacaoCidadeCardModel | null => {
  const { emendasResumo, emendasDetailUrl } = params;
  if (!emendasResumo || !emendasDetailUrl) return null;
  const resposta = respostaEmendas({ resumo: emendasResumo });
  return {
    area: "emendas",
    eyebrow: "Emendas federais",
    pergunta: resposta.pergunta,
    manchete: resposta.manchete,
    complemento: resposta.complemento,
    sentidoComplemento: null,
    fontes: FONTES_EMENDAS,
    notaOrigem: emendasResumo.dataArquivo
      ? `Dados de ${fmtDate(emendasResumo.dataArquivo)}.`
      : null,
    // O critério diferente da União (o "pago" dela) fica na página de emendas.
    linhaComplementar: null,
    notaPeriodo: null,
    apoio: null,
    medidorLimite: null,
    selo: null,
    seloApoio: null,
    medidorPessoal: null,
    detailUrl: emendasDetailUrl,
    ancora: "emendas-federais",
  };
};

/** Card de licitações e contratos: neutro (sem selo), a lista e a régua vêm do mesmo cálculo de /licitacoes. */
const montarCardLicitacoes = (
  params: BuildSituacaoCidadeParams,
): SituacaoCidadeCardModel | null => {
  const { licitacoesHome, licitacoesDetailUrl } = params;
  if (!licitacoesHome || !licitacoesDetailUrl) return null;
  return {
    area: "licitacoes",
    eyebrow: "Licitações e contratos",
    pergunta: licitacoesHome.pergunta,
    manchete: licitacoesHome.manchete,
    complemento: null,
    sentidoComplemento: null,
    fontes: [],
    notaOrigem: null,
    linhaComplementar: null,
    notaPeriodo: null,
    apoio: null,
    medidorLimite: null,
    selo: null,
    seloApoio: null,
    medidorPessoal: null,
    detailUrl: licitacoesDetailUrl,
    rotuloDetalhe: "Ver licitações e contratos",
    ancora: "licitacoes",
    licitacoes: licitacoesHome,
    fonteLinha: params.licitacoesFonteLinha ?? null,
  };
};

/** Cards na ordem fixa Saúde, Obras, Educação, LRF, Emendas, Licitações; área sem dado não gera card. */
export function buildSituacaoCidadeCards(
  params: BuildSituacaoCidadeParams,
): SituacaoCidadeCardModel[] {
  return [
    montarCardSaude(params),
    montarCardObras(params),
    montarCardEducacao(params),
    montarCardLrf(params),
    montarCardDividaHome(params),
    montarCardEmendas(params),
    montarCardLicitacoes(params),
  ].filter((card): card is SituacaoCidadeCardModel => card !== null);
}

export type EstadoRespostaPrevidencia =
  | "aporte"
  | "repasse_total"
  | "sem_repasse"
  | "caixa";

export type PrevidenciaRespostaEntrada =
  | {
      escopo: "aporte";
      selectedYear: number;
      isCurrentYear: boolean;
      siglaInstituto: string;
      totalAporteExigido: number;
      totalAporteQuitado: number;
      totalPago: number;
      /** Pago com previdência no ano anterior inteiro; nulo quando o portal não tem o ano. */
      totalPagoAnoAnterior: number | null;
    }
  | {
      escopo: "caixa";
      selectedYear: number;
      isCurrentYear: boolean;
      saldoCaixa: number;
    };

export interface RespostaPrevidencia {
  estado: EstadoRespostaPrevidencia;
  pergunta: string;
  /** Número do `AnswerBlock`: percentual repassado, total pago, saldo ou "—". */
  manchete: string;
  /** O que o número mede. */
  unidade: string;
  /** Régua ou valor em reais, em texto; nulo quando não há. */
  achado: string | null;
  /** Selo "Estimativa": o percentual deriva do valor reservado no orçamento, não do cálculo do instituto. */
  estimativa: boolean;
  /** Aporte reservado x repassado; vazia fora do estado "aporte" com repasse. */
  segmentos: BarraSegmento[];
  /** Notas de leitura (caption), em sequência. */
  notas: string[];
}

/** A partir daqui a barra parece "em dia"; a nota lembra o que ela mede. */
const PERCENTUAL_REPASSE_QUASE_TOTAL = 95;

const NOTA_REPASSE_QUASE_TOTAL =
  "Isso mostra que o valor reservado foi repassado. Se o reservado for menor que o necessário, a barra não mostra.";

const NOTA_APORTE_ANO_EM_ANDAMENTO =
  "O ano ainda não terminou. O percentual compara o que já foi repassado com o valor reservado para o ano inteiro; por isso pode subir nos próximos meses.";

const NOTA_APORTE_ESTIMADO =
  "O valor reservado é o ponto de partida: não substitui o cálculo atuarial do instituto, que diz quanto o aporte deveria ser.";

/** Percentual do aporte já repassado: abaixo de 100 nunca arredonda para "100%". */
export const percentualRepassadoTexto = (percentual: number): string =>
  percentual >= 99.5
    ? fmtPercent(Math.floor(percentual * 10) / 10, 1)
    : fmtPercent(percentual, 0);

const respostaCaixaPrevidencia = (
  entrada: Extract<PrevidenciaRespostaEntrada, { escopo: "caixa" }>,
): RespostaPrevidencia => ({
  estado: "caixa",
  pergunta: pickTense(
    entrada.isCurrentYear,
    "Quanto dinheiro o instituto de aposentadoria tem em caixa?",
    `Quanto dinheiro o instituto de aposentadoria tinha em caixa em ${entrada.selectedYear}?`,
  ),
  manchete: fmtCompact(entrada.saldoCaixa),
  unidade:
    "em caixa e aplicações, segundo o que a Prefeitura enviou ao Tesouro Nacional (Siconfi)",
  achado: null,
  estimativa: false,
  segmentos: [],
  notas: [
    "Os dados atuariais do instituto vêm do portal da cidade e ainda não estão aqui.",
  ],
});

const respostaAporte = (
  entrada: Extract<PrevidenciaRespostaEntrada, { escopo: "aporte" }>,
): RespostaPrevidencia => {
  const {
    selectedYear,
    isCurrentYear,
    totalAporteExigido: reservado,
  } = entrada;
  const repassadoTotal = Math.max(0, entrada.totalAporteQuitado);
  const repassado = Math.min(repassadoTotal, reservado);
  const percentual = (repassadoTotal / reservado) * 100;
  const pergunta = pickTense(
    isCurrentYear,
    "A Prefeitura está repassando o aporte que reservou no orçamento?",
    `A Prefeitura repassou o aporte que reservou no orçamento em ${selectedYear}?`,
  );
  const segmentos: BarraSegmento[] = [
    {
      rotulo: "Repassado",
      quantidade: repassado,
      quantidadeTexto: fmtCompact(repassado),
      tom: "ok",
    },
    {
      rotulo: "Falta repassar",
      quantidade: reservado - repassado,
      quantidadeTexto: fmtCompact(reservado - repassado),
      tom: "warn",
    },
  ];
  if (repassadoTotal <= 0) {
    return {
      estado: "aporte",
      pergunta,
      manchete: "—",
      unidade: "o portal não registra repasse de aporte no ano",
      achado: `A Prefeitura reservou ${fmtCompact(reservado)} no orçamento para o aporte atuarial em ${selectedYear}.`,
      estimativa: false,
      segmentos: [],
      notas: [NOTA_APORTE_ESTIMADO],
    };
  }
  const quaseTotal = percentual >= PERCENTUAL_REPASSE_QUASE_TOTAL;
  const achado = (() => {
    if (repassadoTotal > reservado) {
      return `Repassado ${fmtCompact(repassadoTotal)}, mais do que os ${fmtCompact(reservado)} reservados.`;
    }
    if (repassadoTotal === reservado) {
      return `Repassado ${fmtCompact(repassadoTotal)}, o total reservado.`;
    }
    return `Repassado ${fmtCompact(repassadoTotal)} de ${fmtCompact(reservado)} reservados. Faltam ${fmtCompact(reservado - repassadoTotal)}.`;
  })();
  return {
    estado: "aporte",
    pergunta,
    manchete:
      repassadoTotal >= reservado
        ? "100%"
        : percentualRepassadoTexto(percentual),
    unidade: "do aporte reservado no orçamento foi repassado",
    achado,
    estimativa: true,
    segmentos,
    notas: [
      NOTA_APORTE_ESTIMADO,
      ...(quaseTotal ? [NOTA_REPASSE_QUASE_TOTAL] : []),
      ...(isCurrentYear ? [NOTA_APORTE_ANO_EM_ANDAMENTO] : []),
    ],
  };
};

/** Resposta de `/previdencia`: aporte atuarial reservado x repassado, ou o caixa quando a cidade não tem portal municipal. Não há card na home. */
export const respostaPrevidencia = (
  entrada: PrevidenciaRespostaEntrada,
): RespostaPrevidencia => {
  if (entrada.escopo === "caixa") return respostaCaixaPrevidencia(entrada);
  if (entrada.totalAporteExigido > 0) return respostaAporte(entrada);
  const { selectedYear, isCurrentYear, siglaInstituto, totalPago } = entrada;
  const pergunta = `Quanto a Prefeitura pagou com previdência em ${selectedYear}?`;
  if (totalPago > 0) {
    const reguaAnoAnterior =
      entrada.totalPagoAnoAnterior !== null
        ? `No ano anterior foram ${fmtCompact(entrada.totalPagoAnoAnterior)}.`
        : null;
    return {
      estado: "repasse_total",
      pergunta,
      manchete: fmtCompact(totalPago),
      unidade: "pagos com previdência e encargos",
      achado: reguaAnoAnterior,
      estimativa: false,
      segmentos: [],
      notas: [
        "O portal não registra aporte atuarial a cobrar no ano.",
        ...(reguaAnoAnterior && isCurrentYear
          ? [
              "A comparação é com o ano anterior inteiro; este ano ainda está em andamento.",
            ]
          : []),
      ],
    };
  }
  return {
    estado: "sem_repasse",
    pergunta,
    manchete: "—",
    unidade: `o portal não tem pagamentos com previdência para o ${siglaInstituto} em ${selectedYear}`,
    achado: null,
    estimativa: false,
    segmentos: [],
    notas: [],
  };
};

export interface FarmaciaRespostaEntrada {
  status: StatusFarmaciaCard;
  /** Só vale com `status: "indisponivel"`: a cidade não está na base nacional de estoque. */
  foraDaBaseNacional: boolean;
  /** Data (ISO) da lista de estoque mais recente. */
  dataAtualizacao: string | null;
  /** Termo buscado (já sem espaços nas pontas). */
  busca: string;
  buscaMinimoCaracteres: number;
  /** Unidades que informaram a lista de estoque mais recente. */
  totalUnidadesAtivas: number;
  /** Unidades em que o termo aparece na lista; só vale com busca de 2+ letras. */
  totalUnidadesComBusca: number;
}

export interface RespostaFarmacia {
  pergunta: string;
  /** "Lista de estoque de {data}"; nulo quando não há lista em dia. */
  eyebrow: string | null;
  valor: string;
  /** "Nenhuma" fica em tinta: é resultado da busca, não veredito. */
  tomValor: "brand" | "ink";
  medida: string;
  notas: string[];
  /** Só os estados com lista em dia têm o que buscar. */
  mostrarBusca: boolean;
  /** Busca de 1 letra: o aviso fica dentro do bloco. */
  avisoBuscaCurta: boolean;
  /** Busca de 2+ letras sem nenhuma unidade: a tela sugere o princípio ativo e o índice A–Z. */
  semResultadoNaBusca: boolean;
}

const NOTA_CONFIRME_NA_UNIDADE =
  "Confirme com a unidade antes de ir: a lista pode não refletir o que há na prateleira hoje.";

const respostaSemLista = (
  medida: string,
  notas: string[] = [],
): RespostaFarmacia => ({
  pergunta: PERGUNTA_REMEDIOS,
  eyebrow: null,
  valor: "—",
  tomValor: "brand",
  medida,
  notas,
  mostrarBusca: false,
  avisoBuscaCurta: false,
  semResultadoNaBusca: false,
});

const respostaSemBusca = (totalUnidadesAtivas: number) =>
  totalUnidadesAtivas > 0
    ? {
        valor: fmtNumber(totalUnidadesAtivas),
        medida:
          totalUnidadesAtivas === 1
            ? "unidade informou a lista de estoque mais recente"
            : "unidades informaram a lista de estoque mais recente",
        notas: [NOTA_CONFIRME_NA_UNIDADE],
      }
    : {
        valor: "—",
        medida: "A lista de estoque mais recente não traz unidades",
        notas: [],
      };

/** Resposta de "Tem remédio no posto de saúde?" em `/farmacia`: só diz o que a lista mostra, nunca que o remédio está na prateleira. */
export const respostaFarmacia = (
  entrada: FarmaciaRespostaEntrada,
): RespostaFarmacia => {
  const { status, busca, totalUnidadesAtivas, totalUnidadesComBusca } = entrada;
  const dataTexto = entrada.dataAtualizacao
    ? fmtDate(entrada.dataAtualizacao)
    : null;
  if (status === "apagao") {
    return respostaSemLista(
      dataTexto
        ? `A lista de estoque desta cidade não foi atualizada desde ${dataTexto}`
        : "Não há lista de estoque recente desta cidade",
    );
  }
  if (status === "indisponivel") {
    return respostaSemLista(
      entrada.foraDaBaseNacional
        ? TEXTO_FARMACIA_FORA_DA_BASE
        : "As informações sobre o estoque não estão disponíveis no momento",
      entrada.foraDaBaseNacional
        ? [
            "Esta página usa a base nacional de estoque do Ministério da Saúde, que mostra só o que a cidade envia a ela. Isso não diz se há ou não remédio nas unidades de saúde. Para saber, procure a unidade de saúde ou a Secretaria de Saúde.",
          ]
        : [],
    );
  }
  if (status === "sem_unidade_municipal") {
    return respostaSemLista(
      "A Prefeitura não informa o estoque das unidades por esta fonte",
      [
        "O único estoque que aparece na base nacional vem do Governo do Estado, e não das unidades da Prefeitura. Isso não diz se há ou não remédio nos postos. Para saber, procure a unidade de saúde ou a Secretaria de Saúde.",
      ],
    );
  }
  const base = {
    pergunta: PERGUNTA_REMEDIOS,
    eyebrow: dataTexto ? `Lista de estoque de ${dataTexto}` : null,
    mostrarBusca: true,
  };
  if (busca.length < entrada.buscaMinimoCaracteres) {
    return {
      ...base,
      ...respostaSemBusca(totalUnidadesAtivas),
      tomValor: "brand",
      avisoBuscaCurta: busca.length > 0,
      semResultadoNaBusca: false,
    };
  }
  if (totalUnidadesComBusca === 0) {
    return {
      ...base,
      valor: "Nenhuma",
      tomValor: "ink",
      medida: `unidade trouxe “${busca}” na lista de estoque. Isso não prova que falta: a unidade pode não ter informado`,
      notas: [],
      avisoBuscaCurta: false,
      semResultadoNaBusca: true,
    };
  }
  return {
    ...base,
    valor:
      totalUnidadesAtivas > 0
        ? `${fmtNumber(totalUnidadesComBusca)} de ${fmtNumber(totalUnidadesAtivas)}`
        : fmtNumber(totalUnidadesComBusca),
    tomValor: "brand",
    medida: `unidades com “${busca}” na lista de estoque`,
    notas: [NOTA_CONFIRME_NA_UNIDADE],
    avisoBuscaCurta: false,
    semResultadoNaBusca: false,
  };
};

export interface RadarAvisoEntrada {
  ano: number;
  grauSeveridade: string;
}

/** Avisos de um exercício, por gravidade. A Resposta de `/radar` e o feed da home contam a mesma coisa. */
export interface ResumoRadar {
  total: number;
  atencaoEspecial: number;
  atencao: number;
  acompanhamento: number;
}

export const resumoRadar = (
  avisos: RadarAvisoEntrada[],
  ano: number,
): ResumoRadar => {
  const doAno = avisos.filter((aviso) => aviso.ano === ano);
  const contar = (grau: string) =>
    doAno.filter((aviso) => aviso.grauSeveridade === grau).length;
  const atencaoEspecial = contar("critico");
  const atencao = contar("alto");
  return {
    total: doAno.length,
    atencaoEspecial,
    atencao,
    acompanhamento: doAno.length - atencaoEspecial - atencao,
  };
};

export interface RadarRespostaEntrada {
  ano: number;
  /** Exercício corrente: só o ano em andamento tem "parcial" no eyebrow, e o ano seguinte ainda não foi analisado. */
  anoCorrente: number;
  /** Cidade sem portal municipal: o Radar não tem dado para comparar. */
  semProvedorMunicipal: boolean;
  resumo: ResumoRadar;
  /** Resumo do ano anterior; nulo quando a série não tem esse ano. */
  resumoAnoAnterior: ResumoRadar | null;
  /** Quantos temas o Radar compara com o histórico da cidade. */
  totalTemasMonitorados: number;
  /** Primeiro ano com dados da cidade; antes dele o Radar não analisou. Nulo quando não se sabe. */
  anoInicial?: number | null;
}

export interface RespostaRadar {
  pergunta: string;
  valor: string;
  medida: string;
  /** Barra por gravidade; vazia sem avisos. */
  segmentos: BarraSegmento[];
  /** "Em {ano}, foram {n}"; nulo sem ano anterior ou sem análise. */
  regua: string | null;
  notas: string[];
  /** Cidade sem portal municipal: a página mostra o aviso de causa no lugar do bloco. */
  semProvedorMunicipal: boolean;
}

const MEDIDA_AVISOS =
  "sobre valores que fugiram do padrão da própria cidade ao longo dos anos";

const NOTA_MAIS_AVISOS_NAO_E_PIOR =
  "Mais avisos não quer dizer gestão pior: o Radar compara a cidade com o próprio histórico.";

const textoAvisos = (total: number): string =>
  `${fmtNumber(total)} ${total === 1 ? "aviso" : "avisos"}`;

const reguaAnoAnterior = (ano: number, total: number): string => {
  if (total === 0) return `Em ${ano}, não houve aviso`;
  if (total === 1) return `Em ${ano}, foi 1 aviso`;
  return `Em ${ano}, foram ${fmtNumber(total)} avisos`;
};

/** Resposta de `/radar`: quantos avisos o exercício tem, sem selo e sem veredito. */
export const respostaRadar = (entrada: RadarRespostaEntrada): RespostaRadar => {
  const { ano, resumo } = entrada;
  const pergunta = `O que merece um olhar mais atento nas contas da Prefeitura em ${ano}?`;
  if (entrada.semProvedorMunicipal) {
    return {
      pergunta,
      valor: "—",
      medida:
        "O Radar usa dados da própria Prefeitura, que ainda não estão neste site",
      segmentos: [],
      regua: null,
      notas: [],
      semProvedorMunicipal: true,
    };
  }
  if (entrada.anoInicial != null && ano < entrada.anoInicial) {
    return {
      pergunta,
      valor: "—",
      medida: `O Radar não analisou ${ano}: os dados desta cidade começam em ${entrada.anoInicial}`,
      segmentos: [],
      regua: null,
      notas: [],
      semProvedorMunicipal: false,
    };
  }
  if (ano > entrada.anoCorrente) {
    return {
      pergunta,
      valor: "—",
      medida: `O Radar ainda não analisou ${ano}`,
      segmentos: [],
      regua: null,
      notas: [],
      semProvedorMunicipal: false,
    };
  }
  const regua = entrada.resumoAnoAnterior
    ? reguaAnoAnterior(ano - 1, entrada.resumoAnoAnterior.total)
    : null;
  if (resumo.total === 0) {
    return {
      pergunta,
      valor: "Nenhum aviso",
      medida: `O Radar não encontrou valor fora do padrão da cidade em ${ano}`,
      segmentos: [],
      regua,
      notas: [
        `Isso não garante que as contas estão corretas: o Radar só compara com o histórico em ${fmtNumber(entrada.totalTemasMonitorados)} temas.`,
      ],
      semProvedorMunicipal: false,
    };
  }
  return {
    pergunta,
    valor: textoAvisos(resumo.total),
    medida: MEDIDA_AVISOS,
    segmentos: [
      {
        rotulo: "Atenção especial",
        quantidade: resumo.atencaoEspecial,
        tom: "danger" as const,
      },
      { rotulo: "Atenção", quantidade: resumo.atencao, tom: "warn" as const },
      {
        rotulo: "Acompanhamento",
        quantidade: resumo.acompanhamento,
        tom: "mute" as const,
      },
    ].filter((segmento) => segmento.quantidade > 0),
    regua,
    notas: [NOTA_MAIS_AVISOS_NAO_E_PIOR],
    semProvedorMunicipal: false,
  };
};
