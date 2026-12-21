"use client";

import {
  Badge,
  CardRodape,
  type CardRodapeProps,
  type Column,
  DenseTable,
  fmtCurrency,
  fmtNumber,
} from "@transparencia/ui";
import { ExternalLink } from "lucide-react";
import { parseAsString, useQueryState } from "nuqs";
import { useEffect, useState } from "react";
import type { CompraPncpLinha } from "@/app/[portalSlug]/licitacoes/view-model-tce";
import {
  CompraPncpModal,
  currency,
  NO_VALUE,
  PNCP_SEARCH_URL,
  purchaseDate,
} from "../compra-pncp-modal";

export interface ComprasPncpListaProps {
  compras: CompraPncpLinha[];
  /** Compra do deep link `?compra=` que pode não estar na lista. */
  compraEmDestaque: CompraPncpLinha | null;
  /** `?compra=` sem compra correspondente: avisa e limpa o parâmetro da URL. */
  compraNaoEncontrada: boolean;
  /** `lista`: as maiores compras em linhas; `tabela`: a `DenseTable` completa. */
  view?: "lista" | "tabela";
  /** Só a instância do corpo observa `?compra=`; a da tabela abre o modal por estado local (evita dois modais). */
  observarUrl?: boolean;
  /** Âncora da tabela completa, para o link no fim da lista. */
  fullTableHref?: string;
  /** Quantas compras a tabela completa tem, para o rótulo do link. */
  totalNaTabela?: number;
  /** Linha de Fonte no fim da lista, ao lado do link para a tabela. */
  sourceLine?: Pick<CardRodapeProps, "source" | "dataUntil" | "verifiedOn">;
}

const SEM_VALOR_DIVULGADO = "Não divulgado";

/** Com uma compra só, "todas as 1" não soa bem. */
const rotuloVerTodas = (total: number): string =>
  total === 1 ? "Ver na tabela completa" : `Ver todas as ${total} compras`;

/** Conteúdo do accordion da linha: objeto completo, dados principais e links; o resto fica em "Ver detalhes". */
function CompraExpandida({
  compra,
  onOpenDetails,
}: {
  compra: CompraPncpLinha;
  onOpenDetails: () => void;
}) {
  const organName = compra.orgao.unidade ?? compra.orgao.razaoSocial;
  return (
    <div className="space-y-4">
      <p className="text-ink">{compra.objeto ?? NO_VALUE}</p>
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div>
          <dt className="eyebrow">Modalidade</dt>
          <dd className="text-ink mt-1">{compra.modalidadeRotulo}</dd>
        </div>
        <div>
          <dt className="eyebrow">{compra.dataRotulo || "Publicado em"}</dt>
          <dd className="numeric text-ink mt-1 text-left tabular-nums">
            {purchaseDate(compra)}
          </dd>
        </div>
        <div>
          <dt className="eyebrow">Situação</dt>
          <dd className="mt-1">
            <Badge variant="default">{compra.situacaoRotulo}</Badge>
          </dd>
        </div>
        <div>
          <dt className="eyebrow">Homologação</dt>
          <dd className="numeric text-ink mt-1 text-left tabular-nums">
            {currency(compra.valorHomologado)}
            {compra.economia && (
              <span className="caption ml-2">
                −{fmtNumber(compra.economia.percentual)}%
              </span>
            )}
          </dd>
        </div>
      </dl>
      {compra.fornecedores.length > 0 && (
        <p className="text-ink">
          <span className="eyebrow">Fornecedores</span>
          <br />
          {compra.fornecedoresTexto}
        </p>
      )}
      {organName && <p className="caption uppercase">{organName}</p>}
      <div className="flex flex-wrap items-center gap-x-4">
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={onOpenDetails}
          className="text-brand-text inline-flex min-h-11 cursor-pointer items-center underline underline-offset-2"
        >
          Ver detalhes
        </button>
        {compra.linkSistemaOrigem && (
          <a
            href={compra.linkSistemaOrigem}
            target="_blank"
            rel="noopener noreferrer"
            className="text-brand-text inline-flex min-h-11 items-center gap-1 underline underline-offset-2"
          >
            Sala de Disputa
            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </a>
        )}
        <a
          href={compra.linkPncp ?? PNCP_SEARCH_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="text-brand-text inline-flex min-h-11 items-center gap-1 underline underline-offset-2"
        >
          Ver no PNCP
          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}

/** Lista única de compras do PNCP na `DenseTable`: busca, ordem, páginas e CSV no navegador; a compra aberta vive na URL (`?compra=`). */
export function ComprasPncpLista({
  compras,
  compraEmDestaque,
  compraNaoEncontrada,
  view = "tabela",
  observarUrl = true,
  fullTableHref,
  totalNaTabela = compras.length,
  sourceLine,
}: ComprasPncpListaProps) {
  const [urlPurchaseId, setUrlPurchase] = useQueryState(
    "compra",
    parseAsString.withOptions({ shallow: true, history: "push" }),
  );
  const [localPurchaseId, setLocalPurchase] = useState<string | null>(null);
  const openPurchaseId = observarUrl ? urlPurchaseId : localPurchaseId;
  const setOpenPurchase = (
    id: string | null,
    options?: { history: "replace" },
  ) =>
    observarUrl
      ? setUrlPurchase(id, options)
      : Promise.resolve(setLocalPurchase(id));

  const openPurchase =
    openPurchaseId === null
      ? null
      : (compras.find(
          (compra) => compra.numeroControlePncp === openPurchaseId,
        ) ??
        (compraEmDestaque?.numeroControlePncp === openPurchaseId
          ? compraEmDestaque
          : null));

  // Limpa só um `?compra=` que não corresponde a nenhuma compra conhecida; uma compra válida aberta depois do aviso fica.
  useEffect(() => {
    if (
      observarUrl &&
      compraNaoEncontrada &&
      openPurchaseId !== null &&
      openPurchase === null
    ) {
      setUrlPurchase(null, { history: "replace" });
    }
  }, [
    observarUrl,
    compraNaoEncontrada,
    openPurchaseId,
    openPurchase,
    setUrlPurchase,
  ]);

  const columns: Column<CompraPncpLinha>[] = [
    {
      header: "Processo",
      accessorKey: "numeroExibicao",
      sortable: true,
      className: "whitespace-nowrap font-bold numeric text-left text-ink",
      renderCell: (compra) => (
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => setOpenPurchase(compra.numeroControlePncp)}
          className="numeric text-ink hover:text-brand cursor-pointer text-left font-bold hover:underline"
          title="Ver detalhes da licitação"
        >
          {compra.numeroExibicao}
        </button>
      ),
    },
    {
      header: "Objeto",
      accessorKey: "objeto",
      sortable: true,
      className: "min-w-[160px] max-w-[240px] text-ink",
      renderCell: (compra) => (
        <p
          className="text-ink line-clamp-2 text-xs leading-relaxed"
          title={compra.objeto ?? undefined}
        >
          {compra.objeto ?? NO_VALUE}
        </p>
      ),
    },
    {
      header: "Modalidade",
      accessorKey: "modalidadeRotulo",
      sortable: true,
      className: "min-w-[7rem] max-w-[9rem] text-mute2",
    },
    {
      header: "Data",
      accessorKey: "dataExibicao",
      sortable: true,
      className: "whitespace-nowrap numeric text-left text-mute2 tabular-nums",
      renderCell: purchaseDate,
    },
    {
      header: "Valor Est.",
      accessorKey: "valorEstimado",
      sortable: true,
      align: "right",
      className: "whitespace-nowrap",
      renderCell: (compra) => (
        <span className="numeric text-ink text-left font-bold tabular-nums">
          {compra.valorEstimado && compra.valorEstimado > 0
            ? fmtCurrency(compra.valorEstimado)
            : NO_VALUE}
        </span>
      ),
      exportValue: (compra) => compra.valorEstimado ?? "",
    },
  ];

  const modal = openPurchase && (
    <CompraPncpModal
      compra={openPurchase}
      onClose={() => setOpenPurchase(null, { history: "replace" })}
    />
  );

  if (view === "lista") {
    return (
      <div className="space-y-2">
        {observarUrl && compraNaoEncontrada && openPurchase === null && (
          <p role="status" className="caption">
            Compra não encontrada. O link pode estar desatualizado.
          </p>
        )}
        <ul
          className="divide-line2 border-line2 divide-y border-t"
          data-testid="compras-lista"
        >
          {compras.map((compra) => (
            // No celular o valor desce para o lado da situação, e o objeto usa a largura toda.
            <li
              key={compra.numeroControlePncp}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-1 py-3"
              data-testid="compra-linha"
            >
              <p
                className="text-ink col-span-2 line-clamp-2 sm:col-span-1"
                title={compra.objeto ?? undefined}
              >
                {compra.objeto ?? NO_VALUE}
              </p>
              <p className="caption flex min-w-0 flex-wrap items-center gap-1.5">
                <Badge variant="default">{compra.situacaoRotulo}</Badge>
                <span>{compra.modalidadeRotulo}</span>
              </p>
              <p className="text-right sm:col-start-2 sm:row-span-3 sm:row-start-1">
                {compra.valorEstimado && compra.valorEstimado > 0 ? (
                  <span className="numeric text-ink block font-bold">
                    {fmtCurrency(compra.valorEstimado)}
                  </span>
                ) : (
                  <span className="caption">{SEM_VALOR_DIVULGADO}</span>
                )}
              </p>
              <div className="col-span-2 sm:col-span-1">
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => setOpenPurchase(compra.numeroControlePncp)}
                  className="text-brand-text inline-flex min-h-11 cursor-pointer items-center underline underline-offset-2"
                  aria-label={`Ver detalhes da compra ${compra.numeroExibicao}`}
                >
                  Ver detalhes
                </button>
              </div>
            </li>
          ))}
        </ul>
        {fullTableHref && compras.length > 0 && (
          <CardRodape
            {...sourceLine}
            href={fullTableHref}
            actionLabel={rotuloVerTodas(totalNaTabela)}
          />
        )}
        {modal}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {observarUrl && compraNaoEncontrada && openPurchase === null && (
        <p role="status" className="caption">
          Compra não encontrada. O link pode estar desatualizado.
        </p>
      )}
      <DenseTable
        data={compras}
        columns={columns}
        rowKey="numeroControlePncp"
        // No celular cada compra vira um resumo (objeto, valor, data); o resto abre na linha expandida.
        renderMobileRow={(compra) => ({
          resumo: (
            <div className="space-y-1">
              <p className="text-ink line-clamp-2">
                {compra.objeto ?? NO_VALUE}
              </p>
              <p className="flex items-baseline justify-between gap-3">
                <span className="numeric text-ink font-bold">
                  {compra.valorEstimado && compra.valorEstimado > 0
                    ? fmtCurrency(compra.valorEstimado)
                    : SEM_VALOR_DIVULGADO}
                </span>
                <span className="caption numeric shrink-0">
                  {purchaseDate(compra)}
                </span>
              </p>
              <p className="caption">
                {compra.numeroExibicao} · {compra.modalidadeRotulo}
              </p>
            </div>
          ),
          detalhes: null,
        })}
        renderExpandedRow={(compra) => (
          <CompraExpandida
            compra={compra}
            onOpenDetails={() => setOpenPurchase(compra.numeroControlePncp)}
          />
        )}
        hideCsvOnMobile
        searchPlaceholder="Buscar por objeto, processo, modalidade ou fornecedor..."
        searchableKeys={[
          "objeto",
          "numeroExibicao",
          "modalidadeRotulo",
          "fornecedoresTexto",
        ]}
        pageSize={10}
        sortable
        defaultSortKey="valorEstimado"
        defaultSortDir="desc"
        enableExportCsv
        exportFilename="compras_pncp.csv"
        recordLabel="licitações"
      />
      {modal}
    </div>
  );
}
