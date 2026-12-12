import { cn, fmtCompact } from "@transparencia/ui";
import { DetalhesRecolhiveis } from "./detalhes-recolhiveis";

export interface EmendasCardProps {
  totalEmendas: number;
  pctDoArrecadado: number;
  emendasPix: number;
  emendasIndividuais: number;
  emendasTotalEmpenhado: number;
  className?: string;
}

interface LinhaEmendaProps {
  rotulo: string;
  valor: number;
  percentual: number;
  corBarra: string;
}

function LinhaEmenda({
  rotulo,
  valor,
  percentual,
  corBarra,
}: LinhaEmendaProps) {
  return (
    <div className="space-y-1.5">
      <p className="text-ink text-sm font-medium">{rotulo}</p>
      <div className="bg-track h-2 w-full overflow-hidden">
        <div
          className={cn(
            "h-full transition-all duration-500 ease-out",
            corBarra,
          )}
          style={{ width: `${Math.min(100, Math.max(0, percentual))}%` }}
        />
      </div>
      <p className="caption">
        <span className="numeric text-ink font-semibold">
          {fmtCompact(valor)}
        </span>{" "}
        · {percentual.toFixed(1).replace(".", ",")}% do total de emendas
      </p>
    </div>
  );
}

export function EmendasCard({
  totalEmendas,
  emendasPix,
  emendasIndividuais,
  emendasTotalEmpenhado,
  className,
}: EmendasCardProps) {
  const percentualPix =
    totalEmendas > 0 ? (emendasPix / totalEmendas) * 100 : 0;
  const percentualIndividuais =
    totalEmendas > 0 ? (emendasIndividuais / totalEmendas) * 100 : 0;

  return (
    <section
      className={cn(
        "panel panel-brand grid grid-cols-1 items-start gap-6 rounded-md! border! p-6! lg:grid-cols-12 lg:gap-0",
        className,
      )}
    >
      <div className="space-y-3 lg:col-span-6 lg:pr-6">
        <p className="eyebrow">
          Emendas parlamentares cadastradas pela Prefeitura
        </p>

        <div className="space-y-1">
          <p className="stat-value">{fmtCompact(totalEmendas)}</p>
          <p className="caption">
            Valor previsto no cadastro da Prefeitura, não o que já entrou no
            caixa.
          </p>
          <p className="caption">
            Já reservado (empenhado):{" "}
            <span className="numeric text-ink font-semibold">
              {fmtCompact(emendasTotalEmpenhado)}
            </span>
          </p>
        </div>

        <DetalhesRecolhiveis rotulo="Ver como calculamos">
          <p className="caption">
            Somamos as emendas federais e estaduais que a Prefeitura cadastrou.
          </p>
          <p className="caption">
            Não entram o FPM e o ICMS, repasses que chegam todo mês por lei.
          </p>
          <p className="caption">
            Separamos Pix e individuais pelo texto do cadastro. É uma
            estimativa.
          </p>
          <p className="caption">
            A transferência especial estadual é parecida com a Emenda Pix
            federal.
          </p>
          <p className="caption">
            Nem tudo que o cadastro chama de "especial" é Pix. "Atenção
            especializada", por exemplo, é saúde.
          </p>
        </DetalhesRecolhiveis>
      </div>

      <div className="lg:border-line space-y-4 lg:col-span-6 lg:border-l lg:pl-6">
        <LinhaEmenda
          rotulo="Individuais, de bancada ou de comissão (estimativa)"
          valor={emendasIndividuais}
          percentual={percentualIndividuais}
          corBarra="bg-brand-fill"
        />
        <LinhaEmenda
          rotulo="Emendas Pix (estimativa)"
          valor={emendasPix}
          percentual={percentualPix}
          corBarra="bg-ok-fill"
        />
      </div>
    </section>
  );
}
