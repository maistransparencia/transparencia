import { fmtCompact, fmtNumber } from "@transparencia/ui";

export const MESES_ABREV = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
];

export function getMesNome(mes: number | null | undefined): string {
  if (!mes || mes < 1 || mes > 12) {
    return "";
  }
  return MESES_ABREV[mes - 1] ?? "";
}

export const DIMENSAO_NOMES: Record<string, string> = {
  // Funções de Governo STN (Portaria 42/1999)
  legislativa: "Legislativa",
  judiciaria: "Judiciária",
  essencial_a_justica: "Essencial à Justiça",
  administracao: "Administração",
  defesa_nacional: "Defesa Nacional",
  seguranca_publica: "Segurança Pública",
  relacoes_exteriores: "Relações Exteriores",
  assistencia_social: "Assistência Social",
  previdencia_social: "Previdência Social",
  saude: "Saúde",
  trabalho: "Trabalho",
  educacao: "Educação",
  cultura: "Cultura",
  direitos_da_cidadania: "Direitos da Cidadania",
  urbanismo: "Urbanismo",
  habitacao: "Habitação",
  saneamento: "Saneamento",
  gestao_ambiental: "Gestão Ambiental",
  ciencia_e_tecnologia: "Ciência e Tecnologia",
  agricultura: "Agricultura",
  organizacao_agraria: "Organização Agrária",
  industria: "Indústria",
  comercio_e_servicos: "Comércio e Serviços",
  comunicacoes: "Comunicações",
  energia: "Energia",
  transporte: "Transporte",
  desporto_e_lazer: "Desporto e Lazer",
  encargos_especiais: "Encargos Especiais",
  sem_funcao: "Sem Função Específica",

  // Dimensões do Radar Cívico
  comissionados: "Cargos Comissionados",
  recursos_livres: "Recursos Livres",
  caixa: "Disponibilidade em Caixa",
  dispensas: "Compras sem Licitação",
  gastos_genericos: "Despesas em itens genéricos",
  aporte_atuarial: "Aporte ao instituto de previdência",
  contribuicao_patronal: "Contribuição patronal ao instituto de previdência",
  quadro_pessoal: "Quadro de Pessoal",
  receita_propria: "Receita Própria",
  patrimonio_previdenciario: "Patrimônio do instituto de previdência",
  patrimonio_liquido: "Patrimônio do instituto de previdência",
  limite_maximo_executivo: "Limite da LRF para o Poder Executivo",
};

export const FUNCOES_INVESTIMENTO_SOCIAL = new Set([
  "saude",
  "educacao",
  "assistencia_social",
  "habitacao",
  "saneamento",
  "gestao_ambiental",
  "cultura",
  "desporto_e_lazer",
  "direitos_da_cidadania",
]);

export function isInvestimentoSocial(dimensao?: string | null): boolean {
  if (!dimensao) return false;
  return FUNCOES_INVESTIMENTO_SOCIAL.has(dimensao.toLowerCase().trim());
}

export function formatarDimensao(dimensao?: string | null): string {
  const clean = dimensao?.toLowerCase().trim();
  if (!clean) return "Geral";
  if (DIMENSAO_NOMES[clean]) return DIMENSAO_NOMES[clean];
  if (clean.startsWith("licitacao_")) {
    return clean.replace(/^licitacao_/, "Licitação ").replace(/_/g, "/");
  }
  return clean
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function formatDesvioPercentual(val: number): string {
  const absVal = Math.abs(val);
  if (Number.isInteger(absVal)) {
    return String(absVal);
  }
  return Number(absVal.toFixed(1)).toString();
}

export function formatPercentNumber(val: number): string {
  if (Number.isInteger(val)) {
    return String(val);
  }
  return Number(val.toFixed(1)).toString();
}

/**
 * Constrói a narrativa descritiva, neutra e factual de cada aviso do Radar:
 * diz o que o dado mostra e que é um indício a conferir, nunca uma conclusão.
 */
export interface FactualNarrativeInput {
  tipoAnomalia: string;
  ano?: number;
  valorObservado?: number | null;
  valorEsperado?: number | null;
  desvioPercentual?: number | null;
  mesFinal?: number | null;
  dimensaoReferencia?: string | null;
}

export function formatFactualNarrative(
  alerta: FactualNarrativeInput,
  anoContexto: number,
): string {
  if (alerta.tipoAnomalia === "explosao_comissionados") {
    const ano = alerta.ano || anoContexto;
    const obs = fmtNumber(Math.round(alerta.valorObservado ?? 0));
    const esp = fmtNumber(Math.round(alerta.valorEsperado ?? 0));
    const desvioVal = alerta.desvioPercentual ?? 0;
    const desvio = formatDesvioPercentual(desvioVal);
    const comparacao = (() => {
      if (desvioVal < 0)
        return `${desvio}% abaixo da média histórica observada (${esp} cargos).`;
      return `${desvio}% acima da média histórica observada (${esp} cargos).`;
    })();
    return `Em ${ano}, o quadro de pessoal registrou ${obs} cargos comissionados ativos, número ${comparacao}`;
  }

  if (alerta.tipoAnomalia === "rombo_caixa") {
    const ano = alerta.ano || anoContexto;
    const observado = alerta.valorObservado ?? 0;
    const obs = fmtCompact(Math.abs(observado));
    const esp = fmtCompact(alerta.valorEsperado ?? 0);
    const desvio = formatDesvioPercentual(alerta.desvioPercentual ?? 0);
    const caixa =
      "o dinheiro livre em caixa (depois de descontar o que a Prefeitura já deve pagar)";
    if (observado < 0) {
      return `Em ${ano}, ${caixa} ficou negativo em ${obs}. O valor típico dos anos anteriores é ${esp}.`;
    }
    return `Em ${ano}, ${caixa} encerrou o período em ${obs}, ${desvio}% abaixo do valor típico dos anos anteriores (${esp}).`;
  }

  if (alerta.tipoAnomalia === "pico_despesa_homologa") {
    const mesFinalNome = getMesNome(alerta.mesFinal);
    const periodoStr = (() => {
      if (mesFinalNome && alerta.mesFinal) {
        if (alerta.mesFinal === 1) return " (Jan)";
        if (alerta.mesFinal < 12) return ` (Jan a ${mesFinalNome})`;
      }
      return "";
    })();
    const nomeFuncao = formatarDimensao(alerta.dimensaoReferencia);
    const obs = fmtCompact(alerta.valorObservado ?? 0);
    const esp = fmtCompact(alerta.valorEsperado ?? 0);
    const desvioVal = alerta.desvioPercentual ?? 0;
    const desvio = formatDesvioPercentual(desvioVal);
    const sinal = (() => {
      if (desvioVal > 0) return "+";
      if (desvioVal < 0) return "-";
      return "";
    })();

    if (isInvestimentoSocial(alerta.dimensaoReferencia)) {
      const comparacao = (() => {
        if (desvioVal < 0)
          return `valor ${desvio}% inferior à média histórica do período (${esp}).`;
        return `valor ${desvio}% superior à média histórica do período (${esp}).`;
      })();
      return `No período analisado${periodoStr}, os recursos aplicados na área de ${nomeFuncao} totalizaram ${obs} — ${comparacao}`;
    }

    return `No período analisado${periodoStr}, as despesas empenhadas na função ${nomeFuncao} somaram ${obs}, com variação de ${sinal}${desvio}% em relação à média histórica (${esp}).`;
  }

  if (alerta.tipoAnomalia === "concentracao_dispensa") {
    const ano = alerta.ano || anoContexto;
    const obs = formatPercentNumber(alerta.valorObservado ?? 0);
    const esp = formatPercentNumber(alerta.valorEsperado ?? 0);
    return `Em ${ano}, no período analisado, ${obs}% dos processos de contratação foram realizados por dispensa ou inexigibilidade de licitação, frente à média histórica de ${esp}%.`;
  }

  if (alerta.tipoAnomalia === "opacidade_gastos_genericos") {
    const ano = alerta.ano || anoContexto;
    const obs = formatPercentNumber(alerta.valorObservado ?? 0);
    const criterio =
      alerta.valorEsperado == null
        ? "O Radar usa um critério próprio para avisar: não é da lei."
        : `O Radar avisa quando passa de ${formatPercentNumber(alerta.valorEsperado)}%: é um critério do próprio Radar, não da lei.`;
    return `Em ${ano}, ${obs}% das despesas pagas ficaram em itens genéricos (subitem .99). ${criterio}`;
  }

  if (alerta.tipoAnomalia === "inadimplencia_aporte_rpps") {
    const ano = alerta.ano || anoContexto;
    const obs = fmtCompact(alerta.valorObservado ?? 0);
    const esp = fmtCompact(alerta.valorEsperado ?? 0);
    const desvio = formatDesvioPercentual(alerta.desvioPercentual ?? 0);
    const emAndamento = (alerta.mesFinal ?? 12) < 12;
    const reservado = `Tinha reservado ${esp} no orçamento (valor empenhado, não a dotação) para o aporte atuarial`;
    if (emAndamento) {
      return `Em ${ano}, até agora, a Prefeitura repassou ${obs} ao instituto de previdência. ${reservado}, e o repasse está ${desvio}% abaixo do reservado. É um indício a acompanhar: o pagamento pode ocorrer depois.`;
    }
    return `Em ${ano}, a Prefeitura repassou ${obs} ao instituto de previdência. ${reservado}, e o repasse ficou ${desvio}% abaixo do reservado. É um indício a conferir: o pagamento pode ocorrer depois.`;
  }

  if (alerta.tipoAnomalia === "retencao_patronal_rpps") {
    const ano = alerta.ano || anoContexto;
    const obs = fmtCompact(alerta.valorObservado ?? 0);
    return `Em ${ano}, ${obs} em contribuições patronais (a parte que a Prefeitura paga ao instituto de previdência) estão liquidadas (reconhecidas como devidas) e ainda não aparecem como pagas. É um indício a conferir: o pagamento pode ocorrer depois.`;
  }

  if (alerta.tipoAnomalia === "inconsistencia_vinculo_pessoal") {
    const ano = alerta.ano || anoContexto;
    const obs = fmtNumber(Math.round(alerta.valorObservado ?? 0));
    const plural =
      alerta.valorObservado === 1
        ? "profissional aparece"
        : "profissionais aparecem";
    return `Em ${ano}, ${obs} ${plural} no portal de origem com categoria funcional fora do usual. É um indício a conferir no cadastro.`;
  }

  if (alerta.tipoAnomalia === "dependencia_transferencias") {
    const ano = alerta.ano || anoContexto;
    const obs = formatPercentNumber(alerta.valorObservado ?? 0);
    const criterio =
      alerta.valorEsperado == null
        ? "O Radar usa um critério próprio para avisar: não é da lei."
        : `O Radar avisa quando fica abaixo de ${formatPercentNumber(alerta.valorEsperado)}%: é um critério do próprio Radar, não da lei.`;
    return `Em ${ano}, a receita própria (a que a Prefeitura arrecada sozinha) foi de apenas ${obs}% do total arrecadado; o resto veio de repasses da União e do Estado. ${criterio}`;
  }

  if (alerta.tipoAnomalia === "desidratacao_patrimonio_rpps") {
    const ano = alerta.ano || anoContexto;
    const obs = fmtCompact(alerta.valorObservado ?? 0);
    const esp = fmtCompact(alerta.valorEsperado ?? 0);
    const desvio = formatDesvioPercentual(alerta.desvioPercentual ?? 0);
    return `Em ${ano}, o patrimônio do instituto de previdência encerrou em ${obs}, ${desvio}% menos que os ${esp} de alguns anos antes. A queda pode vir do resultado dos investimentos e do pagamento de aposentadorias; vale conferir no relatório do instituto.`;
  }

  if (alerta.tipoAnomalia === "despesa_pessoal_limite_lrf") {
    const ano = alerta.ano || anoContexto || "Exercício recente";
    const obs = formatPercentNumber(alerta.valorObservado ?? 0);
    const gasto = `o gasto com pessoal ficou em ${obs}% da receita corrente do ano (uma estimativa da receita corrente líquida, que é a base da lei)`;
    const conferencia =
      "É um indício: vale conferir no Relatório de Gestão Fiscal (RGF), que a Prefeitura publica sobre o gasto com pessoal.";
    if (alerta.valorEsperado == null) {
      return `Em ${ano}, ${gasto}. Pode estar acima do limite da Lei de Responsabilidade Fiscal (LRF). ${conferencia}`;
    }
    const esp = formatPercentNumber(alerta.valorEsperado);
    return `Em ${ano}, ${gasto}. Pelo cálculo do Radar, isso passa do limite de ${esp}% da Lei de Responsabilidade Fiscal (LRF). ${conferencia}`;
  }

  const desvioVal = alerta.desvioPercentual ?? 0;
  const desvio = formatDesvioPercentual(desvioVal);
  const sinal = (() => {
    if (desvioVal > 0) return "+";
    if (desvioVal < 0) return "-";
    return "";
  })();
  return `Registrada variação de ${sinal}${desvio}% no indicador em relação ao padrão histórico observado.`;
}
