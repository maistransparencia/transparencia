import type { FonteOficial } from "@/lib/constants/fontes-oficiais";

/** Fontes oficiais como links para o site de origem, separadas por " e "; área de toque estendida sem aumentar a linha. */
export function FontesLinks({ fontes }: { fontes: FonteOficial[] }) {
  return fontes.map((fonte, indice) => (
    <span key={fonte.url}>
      {indice > 0 && " e "}
      <a
        href={fonte.url}
        target="_blank"
        rel="noopener noreferrer"
        className="text-brand-text relative underline underline-offset-2 after:absolute after:inset-x-0 after:-inset-y-4 after:content-['']"
      >
        {fonte.nome}
      </a>
    </span>
  ));
}
