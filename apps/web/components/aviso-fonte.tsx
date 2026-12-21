import { AlertBox, type CardRodapeProps } from "@transparencia/ui";
import { Info } from "lucide-react";
import Link from "next/link";
import type { FonteDaPaginaViewModel } from "@/lib/frescor-fontes";

/** Fonte, período e data de verificação para a linha de fonte no fim de cada bloco. */
export function sourceLineProps(
  selo: FonteDaPaginaViewModel | null,
): Pick<CardRodapeProps, "source" | "dataUntil" | "verifiedOn"> {
  if (!selo) return {};
  return {
    source: selo.descricao,
    dataUntil: selo.dadosAte,
    verifiedOn: selo.dataVerificacao,
  };
}

export interface AvisoFonteProps {
  selo: FonteDaPaginaViewModel | null;
}

/** Aviso de verificação da fonte, uma vez no topo da página, com o caminho para "Como atualizamos": linha leve com ícone, ou faixa quando o atraso é grave. */
export function AvisoFonte({ selo }: AvisoFonteProps) {
  if (!selo?.aviso) return null;
  const comoAtualizamos = (
    <Link
      href={selo.href}
      className="text-brand-text underline underline-offset-2"
    >
      Como atualizamos
    </Link>
  );
  if (selo.gravidadeAviso === "grave") {
    return (
      <AlertBox type="info" title="Dados possivelmente desatualizados">
        {selo.aviso} Fonte: {selo.descricao}. {comoAtualizamos}
      </AlertBox>
    );
  }
  return (
    <p
      data-testid="aviso-fonte-leve"
      className="flex items-start gap-2 text-sm"
    >
      <Info
        aria-hidden="true"
        size={16}
        className="text-brand-text mt-0.5 shrink-0"
      />
      <span>
        {selo.aviso} {comoAtualizamos}
      </span>
    </p>
  );
}
