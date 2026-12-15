import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { RadarCivicoAlertaDTO } from "@transparencia/db";
import { describe, expect, it } from "vitest";
import {
  buildRadarCivicoCards,
  buildWhatsAppShareUrl,
} from "@/app/[portalSlug]/view-model";
import { DIMENSAO_NOMES } from "../radar-civico-narrative";
import { TIPOS_ANOMALIA_MONITORADOS } from "../radar-url";
import { respostaRadar } from "../situacao-cidade";

/**
 * Vocabulário vedado nos textos do Radar (tela, WhatsApp, newsletter, social e OG):
 * o Radar dá indício a conferir, nunca acusa nem conclui. `alerta` e `tipoAnomalia`
 * continuam como nomes técnicos no código, mas não chegam ao texto do cidadão.
 */
const VOCABULARIO_VEDADO =
  /fraude|irregular|desvio|rombo|explos[aã]o|queima|desidrata|inadimpl|reten[cç][aã]o|extrapola|descumpr|plena conformidade|conformidade|audit|exigid|deveria|anomalia|alerta|calote|sonega/i;

const RAIZ_WEB = join(__dirname, "..", "..");

const alertaDeTipo = (
  tipoAnomalia: RadarCivicoAlertaDTO["tipoAnomalia"],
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
});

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
  const cards = TIPOS_ANOMALIA_MONITORADOS.flatMap((tipo) =>
    buildRadarCivicoCards([alertaDeTipo(tipo)], "cidade", {
      portalName: "Cidade",
      anoContexto: 2024,
    }),
  );

  it("o teste cobre todos os temas monitorados", () => {
    expect(cards).toHaveLength(TIPOS_ANOMALIA_MONITORADOS.length);
  });

  it.each(TIPOS_ANOMALIA_MONITORADOS.map((tipo, indice) => ({ tipo, indice })))(
    "$tipo: título, narrativa, selos, ação e WhatsApp sem vocabulário vedado",
    ({ indice }) => {
      textosDe(cards[indice]).forEach((texto) => {
        expect(texto).not.toMatch(VOCABULARIO_VEDADO);
      });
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
    ]
      .map((entrada) => JSON.stringify(respostaRadar(entrada)))
      .forEach((texto) => {
        expect(texto).not.toMatch(VOCABULARIO_VEDADO);
      });
  });

  /** Textos com espaço entre aspas: ignora códigos (`tipo_anomalia`) e nomes técnicos. */
  const literaisDeTexto = (arquivo: string): string[] =>
    (
      readFileSync(join(RAIZ_WEB, arquivo), "utf8").match(
        /(["'`])(?:\\.|(?!\1)[^\\\n])*\1/g,
      ) ?? []
    )
      .map((literal) => literal.slice(1, -1).replace(/\$\{[^}]*\}/g, ""))
      .filter((texto) => /\s/.test(texto));

  it.each([
    "app/[portalSlug]/radar/page.tsx",
    "app/[portalSlug]/radar/opengraph-image.tsx",
    "components/radar-civico-feed.tsx",
    "components/radar-linha.tsx",
    "components/radar-resposta.tsx",
    "components/radar-avisos-lista.tsx",
    "components/radar-anomalia-card.tsx",
    "lib/radar-digest.ts",
    "components/emails/radar-digest.tsx",
    "lib/social-publisher.ts",
  ])("textos literais de %s sem vocabulário vedado", (arquivo) => {
    const achados = literaisDeTexto(arquivo).filter((literal) =>
      VOCABULARIO_VEDADO.test(literal),
    );
    expect(achados).toEqual([]);
  });
});
