import { cn, fmtCompact } from "@transparencia/ui";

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

        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="stat-value">{fmtCompact(totalEmendas)}</span>
          <span className="caption font-medium">
            previstos nas emendas cadastradas pela Prefeitura. Já reservados
            (empenhados) para gastos:
          </span>
          <span className="text-mute2 text-base font-semibold">
            {fmtCompact(emendasTotalEmpenhado)}
          </span>
        </div>

        <p className="text-mute text-xs leading-relaxed">
          Dinheiro indicado por parlamentares para obras e serviços do
          município, de emendas federais e estaduais. É o valor previsto no
          cadastro, não o que já entrou no caixa. É diferente dos repasses que
          chegam todo mês por lei (FPM e ICMS).
        </p>
        <p className="text-mute text-xs leading-relaxed">
          A divisão entre Pix e individuais é uma estimativa feita pelo texto do
          cadastro. A transferência especial estadual é parecida com a Emenda
          Pix federal. Nem tudo que o cadastro marca como "especial" é Pix: por
          exemplo, "atenção especializada" é saúde.
        </p>
      </div>

      <div className="lg:border-line space-y-4 lg:col-span-6 lg:border-l lg:pl-6">
        <LinhaEmenda
          rotulo="Emendas individuais, de bancada ou de comissão (estimativa)"
          valor={emendasIndividuais}
          percentual={percentualIndividuais}
          corBarra="bg-brand-fill"
        />
        <LinhaEmenda
          rotulo="Emendas Pix e transferências especiais (estimativa, sem destino fixado)"
          valor={emendasPix}
          percentual={percentualPix}
          corBarra="bg-ok-fill"
        />
      </div>
    </section>
  );
}
