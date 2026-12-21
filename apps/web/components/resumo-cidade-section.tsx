import { ResumoLinha } from "@transparencia/ui";
import Link from "next/link";
import type { ResumoCidadeGrupo } from "@/lib/resumo-cidade";

export interface ResumoCidadeSectionProps {
  grupos: ResumoCidadeGrupo[];
}

/** Resumo da cidade para o celular: está tudo bem? Some a partir de `md`; grupo vazio não aparece. */
export function ResumoCidadeSection({ grupos }: ResumoCidadeSectionProps) {
  if (grupos.length === 0) return null;
  return (
    <section
      id="resumo-cidade"
      aria-labelledby="resumo-cidade-titulo"
      className="bg-line2 -mx-4 space-y-4 px-4 py-4 sm:-mx-6 sm:px-6 md:hidden"
    >
      <h2 id="resumo-cidade-titulo">Resumo da cidade</h2>
      {grupos.map((grupo) => (
        <div
          key={grupo.grupo}
          data-testid={`resumo-grupo-${grupo.grupo}`}
          // Sem filete embaixo da última linha da lista: depois dela não vem mais nada.
          className="[&:last-child_li:last-child_a]:border-b-0"
        >
          <h3 className="eyebrow">{grupo.titulo}</h3>
          <ul>
            {grupo.linhas.map((linha) => (
              <li key={linha.tema}>
                <ResumoLinha
                  href={linha.href}
                  tema={linha.titulo}
                  tom={linha.tom}
                  veredito={linha.veredito}
                  valor={linha.valor}
                  linkComponent={Link}
                />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
