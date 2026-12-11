import type { ResumoObrasDTO } from "@transparencia/db";
import {
  Badge,
  BarraSegmentada,
  fmtCurrency,
  ShareMeter,
  ThresholdMeter,
  VereditoBadge,
} from "@transparencia/ui";
import { ArrowDown, ArrowUp, MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { SITUACAO_BADGE_VARIANT } from "@/lib/licitacao-situacao-badge";
import {
  type LicitacoesHomeModel,
  TEXTOS_SEM_LICITACAO_PROPRIA,
} from "@/lib/licitacoes-home";
import {
  type ApoioMinimoModel,
  type BuildSituacaoCidadeParams,
  buildSituacaoCidadeCards,
  type MedidorPessoalModel,
  ROTULO_SENTIDO,
  type SentidoVariacao,
  type SituacaoCidadeCardModel,
} from "@/lib/situacao-cidade";
import {
  offsetFromCenterPx,
  TILE_SIZE_PX,
  tilesAroundCenter,
} from "@/lib/tile-calc";
import { MedidorLimite } from "./medidor-limite";
import type { ObraMiniMapMarker } from "./obras-resumo-card";
import { TemaCard } from "./tema-card";

export interface SituacaoCidadeSectionProps extends BuildSituacaoCidadeParams {
  /** Título da seção, lido só por leitor de tela; acompanha o ano escolhido. */
  title: string;
  obrasMarkers?: ObraMiniMapMarker[];
  obrasCenter?: [number, number];
}

/** Barra do mínimo legal: a marca é o mínimo exigido, dito na legenda. */
function BarraMinimo({ apoio }: { apoio: ApoioMinimoModel }) {
  if (apoio.estado === "incompleto") {
    return <p className="caption">{apoio.texto}</p>;
  }
  return (
    <div className="space-y-2">
      <ThresholdMeter
        value={apoio.barraPercentual}
        threshold={apoio.tracoMinimoPercentual}
        label={apoio.pergunta}
        valueText={apoio.texto}
        tone={apoio.estado === "abaixo" ? "warn" : "brand"}
      />
      <p className="caption">
        A marca é o mínimo exigido: {apoio.limiteTexto}.
      </p>
    </div>
  );
}

/** Gasto com pessoal: duas marcas, o limite prudencial (warn) e o máximo legal (ink). */
function BarraPessoal({ medidor }: { medidor: MedidorPessoalModel }) {
  return (
    <div className="space-y-2">
      <ThresholdMeter
        value={medidor.percentual}
        threshold={medidor.limiteMaximo}
        secondaryThreshold={medidor.limitePrudencial}
        label="Gasto com pessoal em relação aos limites da lei"
        valueText={`${medidor.aplicadoTexto} da receita; limite prudencial de ${medidor.prudencialTexto} e máximo de ${medidor.maximoTexto}`}
        tone={medidor.emAlerta ? "warn" : "brand"}
      />
      <ul className="caption space-y-0.5">
        <li>
          A marca de alerta é o limite prudencial: {medidor.prudencialTexto}.
        </li>
        <li>A marca escura é o limite máximo da lei: {medidor.maximoTexto}.</li>
      </ul>
    </div>
  );
}

// Zoom 13 tem ~18 m por pixel: ~9 km na largura do card e ~2,6 km na altura (h-36 = 144px).
const ZOOM_MINI_MAPA = 13;
// Cobre cards de até 800px de largura sem deixar faixa sem tile.
const AREA_MINI_MAPA_PX = { halfWidthPx: 400, halfHeightPx: 72 };

function MiniMapaObras({
  markers,
  center,
  detailUrl,
}: {
  markers: ObraMiniMapMarker[];
  center: [number, number];
  detailUrl: string;
}) {
  const tiles = tilesAroundCenter(center, ZOOM_MINI_MAPA, AREA_MINI_MAPA_PX);
  // Ponto fora do recorte fica escondido pelo overflow: preso na borda ele mentiria o lugar.
  const pontos = markers
    .filter(
      (marker) =>
        Number.isFinite(marker.latitude) &&
        Number.isFinite(marker.longitude) &&
        marker.latitude !== 0 &&
        marker.longitude !== 0,
    )
    .map((marker) => ({
      ...marker,
      ...offsetFromCenterPx(
        [marker.latitude, marker.longitude],
        center,
        ZOOM_MINI_MAPA,
      ),
    }));
  return (
    // Quem toca no mini mapa espera ver o mapa, não o topo da página
    <Link
      href={`${detailUrl}#secao-mapa-obras`}
      aria-label="Ver no mapa interativo de obras públicas"
      className="group bg-track relative block h-36 w-full overflow-hidden"
    >
      {tiles.map((tile, index) => (
        <Image
          key={tile.url}
          src={tile.url}
          alt={index === 0 ? "Visão geral cartográfica das obras públicas" : ""}
          width={TILE_SIZE_PX}
          height={TILE_SIZE_PX}
          style={{
            left: `calc(50% + ${tile.dx}px)`,
            top: `calc(50% + ${tile.dy}px)`,
          }}
          className="mapa-tema-imagem absolute max-w-none"
          unoptimized
        />
      ))}
      <div className="pointer-events-none absolute inset-0">
        {pontos.map((ponto) => (
          <span
            key={ponto.id}
            style={{
              left: `calc(50% + ${ponto.dx}px)`,
              top: `calc(50% + ${ponto.dy}px)`,
            }}
            className={`ring-page absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ${CLASSE_COR_SITUACAO_OBRA[ponto.situacao] ?? "bg-faint"}`}
          />
        ))}
      </div>
      <span className="bg-page/95 text-ink absolute right-2 bottom-2 inline-flex items-center gap-1 px-2 py-1 text-xs font-medium">
        <MapPin className="h-3 w-3" aria-hidden="true" />
        Ver no mapa
      </span>
    </Link>
  );
}

// Mesmas cores da barra de situação, para o ponto no mapa e a legenda dizerem a mesma coisa.
const CLASSE_COR_SITUACAO_OBRA: Record<string, string> = {
  concluida: "bg-ok-fill",
  em_execucao: "bg-brand-fill",
  paralisada: "bg-warn-fill",
  cadastrada: "bg-faint",
  cancelada: "bg-mute3",
};

function BarraSituacaoObras({ resumo }: { resumo: ResumoObrasDTO }) {
  // Ordem do ciclo da obra: pronta, andando, parada, sem começar.
  const segmentos = [
    { rotulo: "Concluídas", quantidade: resumo.concluidas, tom: "ok" as const },
    {
      rotulo: "Em andamento",
      quantidade: resumo.emExecucao,
      tom: "brand" as const,
    },
    { rotulo: "Paradas", quantidade: resumo.paralisadas, tom: "warn" as const },
    {
      rotulo: "Não iniciadas",
      quantidade: resumo.cadastradas,
      tom: "faint" as const,
    },
    // Só aparece quando existe: obra cancelada é exceção, não etapa do ciclo.
    ...(resumo.canceladas > 0
      ? [
          {
            rotulo: "Canceladas",
            quantidade: resumo.canceladas,
            tom: "mute" as const,
          },
        ]
      : []),
  ];
  return <BarraSegmentada label="Obras por situação" segmentos={segmentos} />;
}

const ICONE_SENTIDO: Record<SentidoVariacao, typeof ArrowUp> = {
  subiu: ArrowUp,
  caiu: ArrowDown,
};

// Com `!`, como nas outras páginas: o papel `caption` também define a cor.
const CLASSE_COR_SENTIDO: Record<SentidoVariacao, string> = {
  subiu: "text-ok-text!",
  caiu: "text-warn-text!",
};

function Complemento({
  texto,
  sentido,
}: {
  texto: string;
  sentido: SentidoVariacao | null;
}) {
  const Icone = sentido ? ICONE_SENTIDO[sentido] : null;
  // A cor do sentido vale para a seta e para o texto que a acompanha.
  const classeCor = sentido ? CLASSE_COR_SENTIDO[sentido] : "";
  return (
    <span
      className={`caption ml-2 inline-flex items-center gap-0.5 font-sans font-normal whitespace-nowrap ${classeCor}`}
    >
      {Icone && sentido && (
        <>
          <Icone className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="sr-only">{ROTULO_SENTIDO[sentido]}, </span>
        </>
      )}
      {texto}
    </span>
  );
}

function BlocoMinimoEducacao({ card }: { card: SituacaoCidadeCardModel }) {
  const { apoio } = card;
  if (!apoio) return null;
  return (
    <div className="border-line space-y-3 border-t pt-4">
      <h4>{apoio.pergunta}</h4>
      {card.seloApoio ? (
        <VereditoBadge tom={card.seloApoio.tom}>
          {card.seloApoio.texto}
        </VereditoBadge>
      ) : null}
      {apoio.estado === "incompleto" ? null : (
        <p className="stat-value">
          {apoio.aplicadoTexto}
          <span className="caption ml-2 font-sans font-normal">
            aplicados em educação
          </span>
        </p>
      )}
      <BarraMinimo apoio={apoio} />
    </div>
  );
}

/** Lista das maiores licitações e, abaixo, a régua de compras sem licitação própria. */
function BlocoLicitacoes({ licitacoes }: { licitacoes: LicitacoesHomeModel }) {
  return (
    <div className="space-y-4">
      {licitacoes.linhas.length > 0 ? (
        <ul
          className="divide-line2 border-line2 divide-y border-t"
          data-testid="licitacoes-home-lista"
        >
          {licitacoes.linhas.map((linha) => (
            <li
              key={linha.chave}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-1 py-3"
              data-testid="licitacoes-home-linha"
            >
              <p
                className="text-ink col-span-2 line-clamp-2 sm:col-span-1"
                title={linha.objeto}
              >
                {linha.objeto || "—"}
              </p>
              <p className="caption">
                <Badge variant={SITUACAO_BADGE_VARIANT[linha.situacaoCodigo]}>
                  {linha.situacaoTexto}
                </Badge>
              </p>
              <p className="text-right sm:col-start-2 sm:row-span-2 sm:row-start-1">
                {linha.valor !== null ? (
                  <span className="numeric text-ink block font-bold">
                    {fmtCurrency(linha.valor)}
                  </span>
                ) : (
                  <span className="caption">Não divulgado</span>
                )}
              </p>
            </li>
          ))}
        </ul>
      ) : null}
      {licitacoes.taxaTexto !== null &&
      licitacoes.taxaSemLicitacaoPropria !== null ? (
        <ShareMeter
          label={TEXTOS_SEM_LICITACAO_PROPRIA.label}
          value={licitacoes.taxaTexto}
          share={licitacoes.taxaSemLicitacaoPropria}
          note={
            licitacoes.taxaEhEstimativa
              ? TEXTOS_SEM_LICITACAO_PROPRIA.notaEstimativa
              : TEXTOS_SEM_LICITACAO_PROPRIA.nota
          }
        />
      ) : null}
    </div>
  );
}

function SituacaoCard({
  card,
  props,
}: {
  card: SituacaoCidadeCardModel;
  props: SituacaoCidadeSectionProps;
}) {
  return (
    <TemaCard
      id={card.ancora ?? undefined}
      eyebrow={card.eyebrow}
      pergunta={card.pergunta}
      selo={card.selo}
      fontes={card.fontes}
      fonteLinha={card.fonteLinha}
      href={card.detailUrl}
      rotuloDetalhe={card.rotuloDetalhe}
    >
      {card.manchete && (
        <p className="stat-value">
          {card.manchete}
          {card.complemento && (
            <Complemento
              texto={card.complemento}
              sentido={card.sentidoComplemento}
            />
          )}
        </p>
      )}
      {card.area === "saude" && card.apoio ? (
        <BarraMinimo apoio={card.apoio} />
      ) : null}
      {card.medidorPessoal ? (
        <BarraPessoal medidor={card.medidorPessoal} />
      ) : null}
      {card.medidorLimite ? (
        <MedidorLimite medidor={card.medidorLimite} />
      ) : null}
      {card.area === "obras" && props.resumoObras ? (
        <>
          <BarraSituacaoObras resumo={props.resumoObras} />
          {props.obrasCenter && (
            <MiniMapaObras
              markers={props.obrasMarkers ?? []}
              center={props.obrasCenter}
              detailUrl={card.detailUrl}
            />
          )}
        </>
      ) : null}
      {card.linhaComplementar && <p>{card.linhaComplementar}</p>}
      {card.notaPeriodo && <p className="caption">{card.notaPeriodo}</p>}
      {card.notaOrigem && <p className="caption">{card.notaOrigem}</p>}
      {card.area === "educacao" ? <BlocoMinimoEducacao card={card} /> : null}
      {card.licitacoes ? (
        <BlocoLicitacoes licitacoes={card.licitacoes} />
      ) : null}
    </TemaCard>
  );
}

export function SituacaoCidadeSection(props: SituacaoCidadeSectionProps) {
  const cards = buildSituacaoCidadeCards(props);
  if (cards.length === 0) return null;
  return (
    // O subtítulo da abertura já faz a pergunta; o título fica só para leitor de tela.
    <section id="situacao-cidade" aria-labelledby="situacao-cidade-titulo">
      <h2 id="situacao-cidade-titulo" className="sr-only">
        {props.title}
      </h2>
      <div className="space-y-8">
        {cards.map((card) => (
          <SituacaoCard key={card.area} card={card} props={props} />
        ))}
      </div>
    </section>
  );
}
