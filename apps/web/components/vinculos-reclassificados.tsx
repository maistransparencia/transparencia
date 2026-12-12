"use client";

import type { ServidorDivergenciaCadastralDTO } from "@transparencia/db";
import {
  AlertBox,
  Badge,
  type Column,
  DenseTable,
  fmtCurrency,
  fmtNumber,
} from "@transparencia/ui";
import { ExternalLink } from "lucide-react";
import { useMemo } from "react";
import { urlLegislacao } from "@/lib/constants/legislacao";
import { CATEGORIA_REGIME_LABELS } from "@/lib/constants/pessoal";
import { getRegimeStyle } from "./pessoal-regime-section";

export interface VinculosReclassificadosProps {
  ano: number;
  totalDivergencias: number;
  servidoresDivergentes: ServidorDivergenciaCadastralDTO[];
}

/** Servidores com o vínculo cadastrado diferente da função: aviso e tabela nominal, com busca e planilha. */
export function VinculosReclassificados({
  ano,
  totalDivergencias,
  servidoresDivergentes,
}: VinculosReclassificadosProps) {
  const divergenciasColumns: Column<ServidorDivergenciaCadastralDTO>[] =
    useMemo(
      () => [
        {
          header: "Matrícula",
          accessorKey: "matricula",
          sortable: true,
          className: "whitespace-nowrap text-xs text-mute2",
          renderCell: (row) => row.matricula || "—",
        },
        {
          header: "Cargo / Função",
          accessorKey: "cargo",
          sortable: true,
          className: "min-w-[160px] font-semibold text-ink",
          renderCell: (row) => row.cargo || "—",
        },
        {
          header: "Órgão",
          accessorKey: "orgaoNome",
          sortable: true,
          className: "min-w-[140px] text-mute",
          renderCell: (row) => row.orgaoNome || "—",
        },
        {
          header: "Vínculo Declarado",
          accessorKey: "vinculo",
          sortable: true,
          className: "whitespace-nowrap",
          renderCell: (row) => (
            <Badge>
              {row.vinculo || row.categoriaFuncional || "Não especificado"}
            </Badge>
          ),
        },
        {
          header: "Regime nesta tela",
          accessorKey: "categoriaRegime",
          sortable: true,
          className: "whitespace-nowrap",
          renderCell: (row) => {
            const style = getRegimeStyle(row.categoriaRegime);
            const rotulo =
              CATEGORIA_REGIME_LABELS[
                row.categoriaRegime as keyof typeof CATEGORIA_REGIME_LABELS
              ] ?? row.categoriaRegime;
            return <Badge variant={style.badgeVariant}>{rotulo}</Badge>;
          },
        },
        {
          header: "Proventos",
          accessorKey: "proventos",
          sortable: true,
          align: "right",
          isSerifNumeric: true,
          renderCell: (row) => (
            <span className="numeric text-ink">
              {fmtCurrency(row.proventos)}
            </span>
          ),
        },
      ],
      [],
    );

  const renderDivergenciaMobileRow = (row: ServidorDivergenciaCadastralDTO) => {
    const style = getRegimeStyle(row.categoriaRegime);
    const rotulo =
      CATEGORIA_REGIME_LABELS[
        row.categoriaRegime as keyof typeof CATEGORIA_REGIME_LABELS
      ] ?? row.categoriaRegime;
    return {
      resumo: (
        <div className="space-y-1">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-ink min-w-0 text-sm font-semibold">
              {row.cargo || "Cargo não informado"}
            </span>
            <span className="numeric text-ink shrink-0 text-sm">
              {fmtCurrency(row.proventos)}
            </span>
          </div>
          <div className="text-mute2 flex items-center justify-between gap-3 text-xs">
            <span className="min-w-0">
              {row.orgaoNome || "Órgão não informado"}
            </span>
            <Badge variant={style.badgeVariant} className="shrink-0">
              {rotulo}
            </Badge>
          </div>
        </div>
      ),
      detalhes: (
        <dl className="text-mute2 space-y-1">
          {row.matricula ? (
            <div className="flex justify-between gap-3">
              <dt>Matrícula</dt>
              <dd className="numeric text-ink">{row.matricula}</dd>
            </div>
          ) : null}
          <div className="flex justify-between gap-3">
            <dt>Vínculo na origem</dt>
            <dd className="text-ink text-right">
              {row.vinculo || row.categoriaFuncional || "Não especificado"}
            </dd>
          </div>
        </dl>
      ),
    };
  };

  return (
    <div className="space-y-4">
      <AlertBox type="info" title="Vínculos reclassificados">
        <p className="text-xs leading-relaxed">
          Em {ano},{" "}
          <strong className="text-ink font-semibold">
            {fmtNumber(totalDivergencias)}{" "}
            {totalDivergencias === 1
              ? "servidor aparece"
              : "servidores aparecem"}
          </strong>{" "}
          no portal da prefeitura com o vínculo registrado de forma diferente da
          função que exercem (por exemplo, cargo em comissão cadastrado em outra
          categoria). É um problema de cadastro, não indica irregularidade.
          Aqui, cada vínculo foi classificado pela forma real de ingresso,
          conforme o{" "}
          <a
            href={urlLegislacao("constituicao", "art37")}
            target="_blank"
            rel="noopener noreferrer"
            className="text-brand-text inline-flex items-center gap-0.5 font-medium underline underline-offset-2"
          >
            <span>Art. 37 da Constituição Federal</span>
            <ExternalLink className="h-3 w-3 shrink-0" />
          </a>
          .
        </p>
      </AlertBox>
      <DenseTable
        data={servidoresDivergentes}
        columns={divergenciasColumns}
        renderMobileRow={renderDivergenciaMobileRow}
        searchPlaceholder="Buscar por matrícula, cargo ou órgão..."
        searchableKeys={[
          "matricula",
          "cargo",
          "orgaoNome",
          "vinculo",
          "categoriaFuncional",
          "categoriaRegime",
        ]}
        pageSize={10}
        sortable={true}
        defaultSortKey="proventos"
        defaultSortDir="desc"
        enableExportCsv={true}
        exportFilename={`divergencias_cadastrais_pessoal_${ano}.csv`}
        recordLabel="servidores"
        rowKey="matricula"
      />
    </div>
  );
}
