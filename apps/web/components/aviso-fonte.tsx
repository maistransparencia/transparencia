import { AlertBox, type CardRodapeProps } from "@transparencia/ui";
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

/** Aviso de verificação da fonte, uma vez no topo da página, com o caminho para "Como atualizamos". */
export function AvisoFonte({ selo }: AvisoFonteProps) {
  if (!selo?.aviso) return null;
  return (
    <AlertBox type="info" title={`Fonte: ${selo.descricao}`}>
      {selo.aviso}{" "}
      <Link
        href={selo.href}
        className="text-brand-text underline underline-offset-2"
      >
        Como atualizamos
      </Link>
    </AlertBox>
  );
}
