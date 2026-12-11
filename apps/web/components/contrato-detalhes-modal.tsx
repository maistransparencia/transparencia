"use client";

import { BProgress } from "@bprogress/core";
import type { ContratoServicoVigente } from "@transparencia/db";
import {
  Badge,
  fmtCpfCnpj,
  fmtCurrency,
  fmtDate,
  fmtPercent,
  ModalDialog,
} from "@transparencia/ui";
import { AlertCircle, ExternalLink } from "lucide-react";
import Link from "next/link";
import type React from "react";
import { urlLegislacao } from "@/lib/constants/legislacao";

/** O contrato começou antes do primeiro ano com dados (o portal guarda só alguns exercícios). */
function dadosComecamDepois(contrato: ContratoDetalhesData): boolean {
  if (!contrato.dataInicio || contrato.anoInicioDados === undefined) {
    return false;
  }
  return Number(contrato.dataInicio.slice(0, 4)) < contrato.anoInicioDados;
}

/** Leitura de "entregue e não pago": conta normal, sem tom de atraso. */
export const NOTA_ENTREGUE_NAO_PAGO =
  "Serviço já conferido, à espera do pagamento, que costuma vir depois.";

/**
 * Contrato do portal municipal ou de fonte oficial: os campos de execução (saldo, percentual e
 * status) só existem no municipal e aparecem como "—" quando ausentes.
 */
export type ContratoDetalhesData = Omit<
  ContratoServicoVigente,
  | "saldoPendente"
  | "percentualPago"
  | "statusExecucao"
  | "totalLiquidadoBaseEmpenhado"
  | "totalPagoBaseEmpenhado"
  | "entregueNaoPago"
  | "origemReservado"
  | "vinculoReservado"
> &
  Partial<
    Pick<
      ContratoServicoVigente,
      | "saldoPendente"
      | "percentualPago"
      | "statusExecucao"
      | "totalLiquidadoBaseEmpenhado"
      | "totalPagoBaseEmpenhado"
      | "entregueNaoPago"
      | "origemReservado"
      | "vinculoReservado"
    >
  > & {
    /** Pago muito acima do valor do contrato: selo "Valor em conferência". */
    valorEmConferencia?: boolean;
    /** Pessoa física: nome e documento não são exibidos. */
    fornecedorOculto?: boolean;
  };

export interface ContratoDetalhesModalProps {
  contrato: ContratoDetalhesData | null;
  isOpen: boolean;
  onClose: () => void;
  onBack?: () => void;
  backLabel?: string;
  openedFromSearch?: boolean;
  ano?: number;
  portalSlug?: string;
  categoriaBadge?: React.ReactNode;
}

export function ContratoDetalhesModal({
  contrato,
  isOpen,
  onClose,
  onBack,
  backLabel = "Voltar aos resultados da busca",
  openedFromSearch = false,
  ano,
  portalSlug,
  categoriaBadge,
}: ContratoDetalhesModalProps) {
  if (!contrato || !isOpen) return null;

  // Aditivo negativo (supressão) também muda o valor contratado.
  const temAditivo = (contrato.valorAditado ?? 0) !== 0;

  const handleLicitacaoClick = () => {
    const licNum = contrato.licitacaoNumero;
    if (!licNum) return;
    const contratoNum = contrato.contratoNumero;
    const contratoAno = contrato.ano;
    const targetLicAno = contrato.licitacaoAno || contratoAno;
    // O número do processo se repete entre entidades no mesmo ano; a do contrato desfaz a dúvida.
    const entidade = contrato.empresaId;

    if (typeof window !== "undefined") {
      const isLicitacoesPage = window.location.pathname.endsWith("/licitacoes");

      if (!isLicitacoesPage) {
        const targetUrl = `/${portalSlug || "portal"}/licitacoes?numero=${encodeURIComponent(licNum)}${targetLicAno ? `&ano=${targetLicAno}` : ""}${entidade ? `&entidade=${encodeURIComponent(entidade)}` : ""}#licitacoes-em-andamento`;
        BProgress.start();
        onClose();
        window.location.href = targetUrl;
        return;
      }

      const url = new URL(window.location.href);
      url.searchParams.delete("contratoNumero");
      url.searchParams.delete("contratoId");
      url.searchParams.set("numero", licNum);
      if (targetLicAno) {
        url.searchParams.set("ano", String(targetLicAno));
      }
      if (entidade) {
        url.searchParams.set("entidade", entidade);
      } else {
        url.searchParams.delete("entidade");
      }
      url.hash = "licitacoes-em-andamento";
      window.history.pushState({}, "", url.pathname + url.search + url.hash);
      BProgress.start();
    }

    onClose();
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("licitacao:selected", {
          detail: {
            numero: licNum,
            portalSlug,
            ano: targetLicAno,
            empresaId: entidade,
            fromContrato: {
              contratoNumero: contratoNum,
              ano: contratoAno,
              portalSlug,
            },
          },
        }),
      );
    }
  };

  const statusBadge = (() => {
    const status = contrato.statusExecucao;
    if (status === undefined) return null;
    if (status === "concluido") {
      return <Badge variant="success">Concluído</Badge>;
    }
    if (status === "inexecutado") {
      return <Badge variant="danger">Não Executado</Badge>;
    }
    return <Badge variant="accent">Em Execução</Badge>;
  })();

  const vigenciaText = (() => {
    if (contrato.dataInicio && contrato.vencimentoAtual) {
      return `${fmtDate(contrato.dataInicio)} até ${fmtDate(contrato.vencimentoAtual)}`;
    }
    if (contrato.vencimentoAtual) {
      return `Até ${fmtDate(contrato.vencimentoAtual)}`;
    }
    if (contrato.dataInicio) {
      return `A partir de ${fmtDate(contrato.dataInicio)}`;
    }
    return "Vigência não informada";
  })();

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      onBack={openedFromSearch ? (onBack ?? onClose) : undefined}
      backLabel={backLabel}
      zIndex={openedFromSearch ? "z-[60]" : undefined}
      title={`Contrato nº ${contrato.contratoNumero || "S/N"}`}
      subtitle={contrato.fornecedorNome}
      badge={
        <div className="flex flex-wrap items-center gap-1.5">
          {categoriaBadge}
          {statusBadge}
          {contrato.valorEmConferencia && <Badge>Valor em conferência</Badge>}
        </div>
      }
      maxWidth="4xl"
      footer={
        <div className="flex w-full justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="border-line bg-page text-ink hover:bg-line2 rounded-md border px-4 py-2 text-xs font-medium transition-colors"
          >
            Fechar
          </button>
        </div>
      }
    >
      <div className="space-y-6 py-2" data-testid="contrato-detalhes-modal">
        {contrato.ano && ano && contrato.ano !== ano && (
          <div className="border-warn-text/30 bg-warn-fill/10 text-warn-text flex flex-wrap items-center justify-between gap-3 rounded-md border px-4 py-3 text-xs">
            <div className="flex items-center gap-2">
              <AlertCircle className="text-warn-text h-4 w-4 shrink-0" />
              <span>
                Este contrato pertence ao exercício de{" "}
                <strong className="font-semibold">{contrato.ano}</strong> (você
                está navegando no painel de{" "}
                <strong className="font-semibold">{ano}</strong>).
              </span>
            </div>
            <Link
              href={`/${portalSlug || "portal"}/licitacoes?ano=${contrato.ano}&contratoNumero=${encodeURIComponent(contrato.contratoNumero || contrato.contratoServicoId || "")}#contratos-servicos-vigentes`}
              className="text-warn-text decoration-warn-text/40 hover:text-ink inline-flex items-center gap-1 font-semibold underline underline-offset-2 transition-colors"
            >
              <span>Mudar painel para {contrato.ano}</span>
            </Link>
          </div>
        )}

        {/* Bloco 1: Fornecedor, Órgão, Vigência, Licitação de Origem e Ano */}
        <div className="border-line bg-line2 grid grid-cols-1 gap-4 rounded-md border p-4 sm:grid-cols-2 sm:gap-6">
          <div>
            <span className="text-mute2 text-xs font-semibold tracking-wider uppercase">
              Fornecedor
            </span>
            <p className="text-ink mt-0.5 text-sm font-semibold">
              {contrato.fornecedorNome}
            </p>
            {!contrato.fornecedorOculto && (
              <p className="text-mute2 text-xs">
                CNPJ/CPF:{" "}
                <span className="text-ink">
                  {fmtCpfCnpj(contrato.fornecedorCnpj) || "Não informado"}
                </span>
              </p>
            )}
            {contrato.orgaoNome && (
              <p className="text-mute2 mt-1 text-xs">
                Órgão Responsável:{" "}
                <span className="text-ink font-semibold">
                  {contrato.orgaoNome}
                </span>
              </p>
            )}
          </div>

          <div>
            <span className="text-mute2 text-xs font-semibold tracking-wider uppercase">
              Vigência Contratual
            </span>
            <p className="text-ink mt-0.5 text-sm font-medium">
              {vigenciaText}
            </p>
            {contrato.ano && (
              <p className="text-mute2 text-xs">
                Exercício de referência:{" "}
                <span className="text-ink font-semibold">{contrato.ano}</span>
              </p>
            )}
            {contrato.licitacaoNumero && (
              <div className="text-mute2 mt-1 flex items-center gap-1.5 text-xs">
                <span>Processo Licitatório:</span>
                <button
                  type="button"
                  onClick={handleLicitacaoClick}
                  className="text-brand decoration-brand/40 hover:text-ink hover:decoration-ink/40 inline-flex cursor-pointer items-center gap-1 font-semibold underline"
                  title="Ver detalhes do processo licitatório vinculado"
                >
                  <span>{contrato.licitacaoNumero}</span>
                  <ExternalLink className="h-3 w-3 shrink-0" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Bloco de Rastreabilidade Orçamentária e Fonte de Recursos */}
        {(contrato.fontePrincipal ||
          contrato.fontesRecursos ||
          contrato.programaNome ||
          contrato.projetoAtividadeNome) && (
          <div className="border-brand/30 bg-brand/10 rounded-md border p-4">
            <div className="flex items-center justify-between">
              <span className="text-brand text-xs font-semibold tracking-wider uppercase">
                Fonte de Recursos &amp; Destinação Orçamentária
              </span>
              <a
                href={urlLegislacao("lei14133Ato20212024", "art92")}
                target="_blank"
                rel="noopener noreferrer"
                className="text-brand inline-flex items-center gap-1 text-xs font-medium hover:underline"
                title="Art. 92, VIII da Lei 14.133/2021"
              >
                <span>Art. 92 da Lei 14.133/21</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>

            {/* Origem dos Recursos */}
            {(contrato.fontePrincipal || contrato.fontesRecursos) && (
              <div className="mt-2.5 space-y-1.5">
                <span className="text-mute2 text-xs font-medium">
                  Origem dos Recursos:
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {contrato.fontePrincipal && (
                    <span className="border-brand/30 bg-page text-brand inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold">
                      <span className="bg-brand-fill inline-block h-1.5 w-1.5 rounded-full" />
                      {contrato.fontePrincipal}
                      <span className="bg-brand/10 text-brand rounded px-1 py-0.5 text-[10px] font-normal">
                        Principal
                      </span>
                    </span>
                  )}
                  {(() => {
                    const raw = contrato.fontesRecursos ?? "";
                    const allFontes = raw
                      .split(";")
                      .map((f) => f.trim())
                      .filter(
                        (f) => f.length > 0 && f !== contrato.fontePrincipal,
                      );
                    if (allFontes.length === 0) return null;
                    return allFontes.map((fonte) => (
                      <span
                        key={fonte}
                        className="border-line bg-page/80 text-ink inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-normal"
                      >
                        {fonte}
                      </span>
                    ));
                  })()}
                </div>
              </div>
            )}

            {/* Destinação Orçamentária / Programática */}
            {(contrato.programaNome || contrato.projetoAtividadeNome) && (
              <div className="border-brand/30 mt-3.5 grid grid-cols-1 gap-2.5 border-t pt-3 text-xs sm:grid-cols-2">
                {contrato.programaNome && (
                  <div>
                    <span className="text-mute2 text-[10px] font-medium tracking-wider uppercase">
                      Programa Orçamentário
                    </span>
                    <p className="text-ink mt-0.5 leading-snug font-medium">
                      {contrato.programaNome}
                    </p>
                  </div>
                )}
                {contrato.projetoAtividadeNome && (
                  <div>
                    <span className="text-mute2 text-[10px] font-medium tracking-wider uppercase">
                      Ação / Projeto-Atividade
                    </span>
                    <p className="text-ink mt-0.5 leading-snug font-medium">
                      {contrato.projetoAtividadeNome}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Bloco 2: Objeto Integral */}
        <div className="min-w-0">
          <span className="text-mute2 text-xs font-semibold tracking-wider uppercase">
            Objeto Integral do Contrato
          </span>
          <div className="border-line bg-page text-ink mt-1.5 rounded-md border p-3.5 text-sm leading-relaxed [overflow-wrap:anywhere] break-words [word-break:break-word] whitespace-pre-wrap sm:p-4">
            {contrato.objetoDescricao || "Objeto não informado."}
          </div>
        </div>

        {/* Bloco 3: execução financeira em duas faixas, a vida do contrato e o ano */}
        <div className="space-y-4">
          <h3>Execução Financeira e Orçamentária</h3>

          {contrato.valorContrato !== undefined &&
            contrato.valorContrato > 0 && (
              <div
                className="border-brand/30 bg-brand/10 rounded-md border p-4"
                data-testid="contrato-valor-contratado"
              >
                <p className="eyebrow">
                  {temAditivo
                    ? "Valor contratado com aditivos"
                    : "Valor contratado"}
                </p>
                <p className="numeric text-brand mt-1 text-left text-lg font-bold tabular-nums">
                  {fmtCurrency(
                    contrato.valorContratadoComAditivos ??
                      contrato.valorContrato + (contrato.valorAditado ?? 0),
                  )}
                </p>
                {temAditivo && (
                  <>
                    <p className="caption mt-1">
                      Original {fmtCurrency(contrato.valorContrato)} · aditivos{" "}
                      {fmtCurrency(contrato.valorAditado ?? 0)}
                    </p>
                    <p className="caption mt-1">
                      Soma do valor original com os aditivos informados pela
                      Prefeitura.
                    </p>
                  </>
                )}
              </div>
            )}

          {contrato.totalEmpenhadoDesdeInicio !== undefined &&
            contrato.anoInicioDados !== undefined && (
              <section
                aria-label={`Desde o início do contrato até ${contrato.ano}`}
                className="border-line rounded-md border p-4"
                data-testid="contrato-desde-inicio"
              >
                <h4>Desde o início do contrato até {contrato.ano}</h4>
                <dl className="mt-3 grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
                  <div>
                    <dt className="eyebrow">Reservado</dt>
                    <dd className="numeric text-ink mt-1 text-left text-base font-semibold tabular-nums">
                      {fmtCurrency(contrato.totalEmpenhadoDesdeInicio)}
                    </dd>
                  </div>
                  <div>
                    <dt className="eyebrow">Pago</dt>
                    <dd className="numeric text-ok-text mt-1 text-left text-base font-semibold tabular-nums">
                      {fmtCurrency(contrato.totalPagoDesdeInicio ?? 0)}
                    </dd>
                  </div>
                </dl>
                {contrato.percentualPagoDoContratado !== undefined && (
                  <div className="mt-3 space-y-1.5">
                    <div
                      className="bg-line h-2.5 w-full overflow-hidden rounded-full"
                      role="progressbar"
                      aria-label="Pago sobre o valor contratado com aditivos"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.min(
                        100,
                        Math.max(0, contrato.percentualPagoDoContratado),
                      )}
                    >
                      <div
                        className="bg-ok-fill h-full rounded-full"
                        style={{
                          width: `${Math.min(100, Math.max(0, contrato.percentualPagoDoContratado))}%`,
                        }}
                      />
                    </div>
                    <p className="caption">
                      {fmtPercent(contrato.percentualPagoDoContratado)} do valor
                      contratado{temAditivo ? " com aditivos" : ""} já foi pago.
                    </p>
                    {contrato.percentualPagoDoContratado > 100 && (
                      <p className="caption">
                        O pago passa do valor contratado. Pode faltar algum
                        aditivo nos dados; vale consultar o contrato.
                      </p>
                    )}
                  </div>
                )}
                <div className="mt-3 space-y-1">
                  {dadosComecamDepois(contrato) && (
                    <p className="caption">
                      Os dados começam em {contrato.anoInicioDados}.
                    </p>
                  )}
                  {contrato.desdeInicioEstimado && (
                    <p className="caption">
                      Inclui valores ligados ao contrato pelo fornecedor quando
                      o empenho não traz o número do processo; nesses casos, o
                      valor é uma estimativa.
                      {contrato.totalEmpenhadoDesdeInicioPeloProcesso !==
                        undefined &&
                        ` Só pelo número do processo, o reservado é ${fmtCurrency(contrato.totalEmpenhadoDesdeInicioPeloProcesso)}.`}
                    </p>
                  )}
                  {contrato.pagoIncluiRestosSemProcesso && (
                    <p className="caption">
                      A tabela do processo soma só o que traz o número do
                      processo. Aqui entram também as contas de anos anteriores
                      (restos a pagar), que chegam sem esse número.
                    </p>
                  )}
                  <p className="caption">
                    O valor entregue aparece só ano a ano: nos restos a pagar,
                    os dados não separam o que já tinha sido entregue antes.
                  </p>
                </div>
              </section>
            )}

          <section
            aria-label={`Só em ${contrato.ano}`}
            className="border-line rounded-md border p-4"
            data-testid="contrato-so-no-ano"
          >
            <h4>Só em {contrato.ano}</h4>
            <div className="mt-3 grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 sm:gap-4">
              <div className="border-line bg-page min-w-0 rounded-md border p-3.5">
                <span className="text-mute2 text-xs font-medium">
                  {contrato.origemReservado === "restos_a_pagar"
                    ? "Reservado em anos anteriores"
                    : "Reservado"}
                </span>
                <p className="numeric text-ink mt-1 text-left text-base font-semibold tabular-nums">
                  {fmtCurrency(contrato.totalEmpenhado)}
                </p>
                {contrato.origemReservado === "restos_a_pagar" && (
                  <p className="caption mt-1">
                    Sem reserva nova em {contrato.ano}: são contas de anos
                    anteriores (restos a pagar).
                  </p>
                )}
              </div>

              <div className="border-line bg-page min-w-0 rounded-md border p-3.5">
                <span className="text-mute2 text-xs font-medium">Entregue</span>
                <p className="numeric text-ink mt-1 text-left text-base font-semibold tabular-nums">
                  {fmtCurrency(
                    contrato.totalLiquidadoBaseEmpenhado ??
                      contrato.totalLiquidado,
                  )}
                </p>
              </div>

              <div className="border-line bg-page min-w-0 rounded-md border p-3.5">
                <span className="text-mute2 text-xs font-medium">Pago</span>
                <p className="numeric text-ok-text mt-1 text-left text-base font-semibold tabular-nums">
                  {fmtCurrency(
                    contrato.totalPagoBaseEmpenhado ?? contrato.totalPago,
                  )}
                </p>
              </div>

              {contrato.entregueNaoPago !== undefined ? (
                <div className="border-line bg-page min-w-0 rounded-md border p-3.5">
                  <span className="text-mute2 text-xs font-medium">
                    Entregue e não pago
                  </span>
                  <p className="numeric text-ink mt-1 text-left text-base font-semibold tabular-nums">
                    {fmtCurrency(contrato.entregueNaoPago)}
                  </p>
                  <p className="caption mt-1">{NOTA_ENTREGUE_NAO_PAGO}</p>
                </div>
              ) : (
                <div className="border-line bg-page min-w-0 rounded-md border p-3.5">
                  <span className="text-mute2 text-xs font-medium">
                    Saldo Pendente
                  </span>
                  <p className="numeric text-warn-text mt-1 text-left text-base font-semibold tabular-nums">
                    {contrato.saldoPendente === undefined
                      ? "—"
                      : fmtCurrency(contrato.saldoPendente)}
                  </p>
                </div>
              )}
            </div>

            <div className="border-line bg-line2 mt-4 rounded-md border p-4">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="text-ink font-semibold">
                  Pago sobre o reservado em {contrato.ano}
                </span>
                <span className="numeric text-ink text-left text-sm font-semibold tabular-nums">
                  {contrato.percentualPago === undefined
                    ? "—"
                    : fmtPercent(contrato.percentualPago)}
                </span>
              </div>
              {contrato.percentualPago !== undefined && (
                <div className="bg-line h-2.5 w-full overflow-hidden rounded-full">
                  <div
                    className="bg-ok-fill h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, Math.max(0, contrato.percentualPago || 0))}%`,
                    }}
                  />
                </div>
              )}
            </div>
            <p className="caption mt-3">Valores de {contrato.ano}.</p>
            {contrato.vinculoReservado === "fornecedor" && (
              <p className="caption mt-1">
                Valor estimado: este fornecedor tem empenhos sem o número do
                processo, repartidos entre os contratos dele.
              </p>
            )}
          </section>
        </div>
      </div>
    </ModalDialog>
  );
}
