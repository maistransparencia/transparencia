import type { EtapaEnsino } from "@transparencia/db";
import { SectionHeader } from "@transparencia/ui";
import type { EducacaoViewModel } from "@/app/[portalSlug]/educacao/view-model";
import { perguntaDaSerie } from "@/lib/escopo-bloco";
import { DestaqueIdeb } from "./educacao-destaques";
import { EducacaoHistoricoSection } from "./educacao-historico-section";

export interface EducacaoAprendizadoSectionProps {
  aprendizado: EducacaoViewModel["aprendizado"];
  historico: EducacaoViewModel["historico"];
  initialEtapa: EtapaEnsino;
}

export function EducacaoAprendizadoSection({
  aprendizado,
  historico,
  initialEtapa,
}: EducacaoAprendizadoSectionProps) {
  return (
    <section
      id="aprendizado"
      aria-label="Aprendizado dos alunos"
      className="space-y-6"
    >
      <SectionHeader
        title={perguntaDaSerie(
          "As crianças da rede municipal estão aprendendo",
          [
            ...historico.anosIniciais.pontos,
            ...historico.anosFinais.pontos,
          ].map((ponto) => ponto.ano),
        )}
        description="Nota do IDEB, de 0 a 10, medida a cada dois anos. Junta o que os alunos aprendem nas provas com quantos são aprovados."
      />
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <DestaqueIdeb etapa={aprendizado.anosIniciais} />
        <DestaqueIdeb etapa={aprendizado.anosFinais} />
      </div>
      <EducacaoHistoricoSection
        historico={historico}
        aprendizado={aprendizado}
        initialEtapa={initialEtapa}
      />
    </section>
  );
}
