import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { RadarCivicoAlertaDTO } from "@transparencia/db";
import { describe, expect, it } from "vitest";
import {
  buildRadarCivicoCards,
  buildWhatsAppShareUrl,
} from "@/app/[portalSlug]/view-model";
import {
  DIMENSAO_NOMES,
  formatFactualNarrative,
} from "../radar-civico-narrative";
import { TIPOS_ANOMALIA_MONITORADOS } from "../radar-url";
import { respostaRadar } from "../situacao-cidade";

/**
 * Vocabulário vedado nos textos do Radar (tela, WhatsApp, newsletter, social e OG):
 * o Radar dá indício a conferir, nunca acusa nem conclui. `alerta` e `tipoAnomalia`
 * continuam como nomes técnicos no código, mas não chegam ao texto do cidadão.
 * "opacidade" é vedada só nos textos do Radar: fora dele, o termo do produto é "itens genéricos"
 * (a página de Despesas já diz "Outros"), e o componente `termometro-opacidade-fiscal.tsx`
 * guarda o nome técnico antigo, sem texto de tela com a palavra.
 */
const VOCABULARIO_VEDADO =
  /fraude|irregular|desvio|rombo|explos[aã]o|queima|desidrata|inadimpl|reten[cç][aã]o|extrapola|descumpr|plena conformidade|conformidade|audit|exigid|deveria|anomalia|alerta|calote|sonega|inconsisten|opacidade/i;

const RAIZ_WEB = join(__dirname, "..", "..");

const alertaDeTipo = (
  tipoAnomalia: RadarCivicoAlertaDTO["tipoAnomalia"],
  mudancas: Partial<RadarCivicoAlertaDTO> = {},
): RadarCivicoAlertaDTO => ({
  anomaliaId: `a-${tipoAnomalia}`,
  portalSlug: "cidade",
  ano: 2024,
  tipoAnomalia,
  dimensaoReferencia: "saude",
  grauSeveridade: "critico",
  desvioPercentual: 25,
  valorObservado: 40,
  valorEsperado: 30,
  mesInicial: 1,
  mesFinal: 12,
  licitacaoNumero: null,
  numeroControlePncp: null,
  metodoDeteccao: "iqr_estoque",
  ...mudancas,
});

/** Cada ramo que muda o texto de um aviso, para a varredura não passar só pelo caminho feliz. */
const VARIANTES: { nome: string; alerta: RadarCivicoAlertaDTO }[] = [
  ...TIPOS_ANOMALIA_MONITORADOS.map((tipo) => ({
    nome: `${tipo} (base)`,
    alerta: alertaDeTipo(tipo),
  })),
  {
    nome: "aporte em andamento (mês final < 12)",
    alerta: alertaDeTipo("inadimplencia_aporte_rpps", { mesFinal: 6 }),
  },
  {
    nome: "caixa negativo",
    alerta: alertaDeTipo("rombo_caixa", {
      valorObservado: -500000,
      desvioPercentual: -150,
    }),
  },
  {
    nome: "comissionados com desvio negativo",
    alerta: alertaDeTipo("explosao_comissionados", { desvioPercentual: -40 }),
  },
  {
    nome: "despesa em investimento social",
    alerta: alertaDeTipo("pico_despesa_homologa", {
      dimensaoReferencia: "saude",
      desvioPercentual: -30,
    }),
  },
  {
    nome: "despesa fora de investimento social",
    alerta: alertaDeTipo("pico_despesa_homologa", {
      dimensaoReferencia: "administracao",
    }),
  },
  {
    nome: "tipo desconhecido",
    alerta: alertaDeTipo("tipo_que_nao_existe"),
  },
];

const textosDe = (card: ReturnType<typeof buildRadarCivicoCards>[number]) => [
  card.titulo,
  card.textoFactual,
  card.metodologiaBadge,
  card.esperadoLabel ?? "",
  card.ctaLabel,
  card.desvioPercentualFormatted ?? "",
  decodeURIComponent(card.whatsappShareUrl),
  card.badgeSeveridade?.label ?? "",
];

describe("Radar: linguagem não acusatória", () => {
  const cards = VARIANTES.map(({ nome, alerta }) => ({
    nome,
    card: buildRadarCivicoCards([alerta], "cidade", {
      portalName: "Cidade",
      anoContexto: 2024,
    })[0],
  }));

  it("o teste cobre todos os temas monitorados", () => {
    const tipos = new Set(VARIANTES.map(({ alerta }) => alerta.tipoAnomalia));
    TIPOS_ANOMALIA_MONITORADOS.forEach((tipo) => {
      expect(tipos.has(tipo)).toBe(true);
    });
  });

  it.each(cards.map(({ nome }, indice) => ({ nome, indice })))(
    "$nome: título, narrativa, selos, ação e WhatsApp sem vocabulário vedado",
    ({ indice }) => {
      textosDe(cards[indice].card).forEach((texto) => {
        expect(texto).not.toMatch(VOCABULARIO_VEDADO);
      });
    },
  );

  it.each([
    "despesa_pessoal_limite_lrf",
    "opacidade_gastos_genericos",
    "dependencia_transferencias",
  ])(
    "%s: narrativa sem o critério no dado, sem vocabulário vedado nem número inventado",
    (tipo) => {
      const texto = formatFactualNarrative(
        {
          tipoAnomalia: tipo,
          ano: 2024,
          valorObservado: 40,
          valorEsperado: null,
          desvioPercentual: 10,
          mesFinal: 12,
          dimensaoReferencia: "x",
        },
        2024,
      );
      expect(texto).not.toMatch(VOCABULARIO_VEDADO);
      expect(texto).not.toMatch(/\b(30|10|54)%/);
    },
  );

  it("nomes de dimensão sem vocabulário vedado", () => {
    Object.values(DIMENSAO_NOMES).forEach((nome) => {
      expect(nome).not.toMatch(VOCABULARIO_VEDADO);
    });
  });

  it("a mensagem de WhatsApp não manda auditar as contas", () => {
    const { whatsappShareText } = buildWhatsAppShareUrl({
      textoFactual: "Em 2024, algo a conferir.",
      ctaUrl: "/cidade/pessoal",
      portalName: "Cidade",
    });
    expect(whatsappShareText).not.toMatch(VOCABULARIO_VEDADO);
  });

  it("Resposta em todos os estados, sem vocabulário vedado", () => {
    const resumo = {
      total: 3,
      atencaoEspecial: 1,
      atencao: 1,
      acompanhamento: 1,
    };
    const vazio = { ...resumo, total: 0 };
    const base = {
      ano: 2024,
      anoCorrente: 2024,
      semProvedorMunicipal: false,
      resumo,
      resumoAnoAnterior: resumo,
      totalTemasMonitorados: TIPOS_ANOMALIA_MONITORADOS.length,
    };
    [
      base,
      { ...base, resumo: vazio },
      { ...base, resumoAnoAnterior: null },
      { ...base, semProvedorMunicipal: true },
      { ...base, ano: 2025 },
      { ...base, ano: 2020, anoInicial: 2021, resumo: vazio },
    ]
      .map((entrada) => JSON.stringify(respostaRadar(entrada)))
      .forEach((texto) => {
        expect(texto).not.toMatch(VOCABULARIO_VEDADO);
      });
  });

  /** Textos com espaço entre aspas: ignora códigos (`tipo_anomalia`) e nomes técnicos. Com `de` e `ate`, só o trecho do arquivo entre os dois marcadores. */
  const literaisDeTexto = (arquivo: string, de?: string, ate?: string) => {
    const fonte = readFileSync(join(RAIZ_WEB, arquivo), "utf8");
    const inicio = de ? fonte.indexOf(de) : 0;
    expect(inicio, `${de} não está em ${arquivo}`).toBeGreaterThanOrEqual(0);
    const fim = ate ? fonte.indexOf(ate, inicio) : fonte.length;
    expect(fim, `${ate} não está em ${arquivo}`).toBeGreaterThan(inicio);
    return (
      fonte.slice(inicio, fim).match(/(["'`])(?:\\.|(?!\1)[^\\\n])*\1/g) ?? []
    )
      .map((literal) => literal.slice(1, -1).replace(/\$\{[^}]*\}/g, ""))
      .filter((texto) => /\s/.test(texto));
  };

  const ARQUIVOS_DO_RADAR = [
    "app/[portalSlug]/radar/page.tsx",
    "app/[portalSlug]/radar/view-model.ts",
    "app/[portalSlug]/radar/opengraph-image.tsx",
    "app/api/ingestion/webhook/route.ts",
    "components/radar-civico-feed.tsx",
    "components/radar-linha.tsx",
    "components/radar-resposta.tsx",
    "components/radar-avisos-lista.tsx",
    "components/radar-anomalia-card.tsx",
    "lib/radar-digest.ts",
    "components/emails/radar-digest.tsx",
    "lib/social-publisher.ts",
  ].map((arquivo) => ({ nome: arquivo, arquivo }));
  const TRECHOS = [
    {
      nome: "lib/situacao-cidade.ts (resumoRadar)",
      arquivo: "lib/situacao-cidade.ts",
      de: "export interface RadarAvisoEntrada",
      ate: "export const respostaRadar",
    },
    {
      nome: "lib/situacao-cidade.ts (respostaRadar)",
      arquivo: "lib/situacao-cidade.ts",
      de: "export const respostaRadar",
      ate: undefined as string | undefined,
    },
    {
      nome: "app/[portalSlug]/view-model.tsx (texto da home do Radar)",
      arquivo: "app/[portalSlug]/view-model.tsx",
      de: "const radarCivicoFeed: RadarCivicoFeedViewModel",
      ate: "\n  };" as string | undefined,
    },
  ];

  it.each(ARQUIVOS_DO_RADAR)(
    "textos literais de $nome sem vocabulário vedado",
    ({ arquivo }) => {
      const achados = literaisDeTexto(arquivo).filter((literal) =>
        VOCABULARIO_VEDADO.test(literal),
      );
      expect(achados).toEqual([]);
    },
  );

  it.each(TRECHOS)(
    "textos literais de $nome sem vocabulário vedado",
    ({ arquivo, de, ate }) => {
      const achados = literaisDeTexto(arquivo, de, ate).filter((literal) =>
        VOCABULARIO_VEDADO.test(literal),
      );
      expect(achados).toEqual([]);
    },
  );
});
