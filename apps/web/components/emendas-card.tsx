import type { EmendasReceitasDTO } from "@transparencia/db";
import { cn, fmtCompact, fmtPercent } from "@transparencia/ui";
import { DetalhesRecolhiveis } from "./detalhes-recolhiveis";

export interface EmendasCardProps {
  emendas: EmendasReceitasDTO;
  className?: string;
}

interface LinhaValorProps {
  rotulo: string;
  valor?: string;
  nota?: string;
  /** Parte do total programado (0 a 100); desenha a barra sob a linha. */
  percentual?: number;
}

function LinhaValor({ rotulo, valor, nota, percentual }: LinhaValorProps) {
  return (
    <div className="space-y-1 py-2">
      <div className="flex items-baseline justify-between gap-4">
        <dt>{rotulo}</dt>
        {valor && <dd className="numeric text-right">{valor}</dd>}
      </div>
      {percentual !== undefined && (
        <dd className="bg-track h-2 w-full overflow-hidden" role="presentation">
          <span
            className="bg-brand-fill block h-full"
            style={{ width: `${Math.min(100, Math.max(0, percentual))}%` }}
          />
        </dd>
      )}
      {nota && <dd className="caption">{nota}</dd>}
    </div>
  );
}

function textoSemRecebido(semDadoDaUniao: boolean, ano: number): string {
  if (semDadoDaUniao)
    return "O portal ainda não tem os valores que a União diz ter repassado a esta cidade. Isso não quer dizer que nada chegou.";
  return `A União não registra emenda federal recebida pela cidade em ${ano}.`;
}

function notaEstadual(
  especial: NonNullable<
    EmendasReceitasDTO["estadual"]["transferenciaEspecial"]
  >,
): string {
  const partes = [
    "Previsto no arquivo do Governo Estadual (pode diferir do programado no cadastro). Não é o que já entrou no caixa.",
    especial.pago !== null &&
      `Já pago pelo Governo Estadual${especial.posicaoExecucao ? ` até ${especial.posicaoExecucao}` : ""}: ${fmtCompact(especial.pago)}.`,
    especial.emendasSemPagoInformado > 0 &&
      `${especial.emendasSemPagoInformado} sem valor pago informado.`,
  ];
  return partes.filter(Boolean).join(" ");
}

export function EmendasCard({ emendas, className }: EmendasCardProps) {
  const { federal, estadual, ano, empenhadoCadastro } = emendas;
  const totalProgramado = federal.programado.total + estadual.programado.total;
  const linhasProgramado = [
    {
      rotulo: "Emenda Pix federal (transferência especial)",
      valor: federal.programado.transferenciaEspecial,
    },
    { rotulo: "Federais individuais", valor: federal.programado.individuais },
    { rotulo: "Federais de bancada", valor: federal.programado.bancada },
    { rotulo: "Federais de comissão", valor: federal.programado.comissao },
    {
      rotulo: "Federais indicadas pelo relator do orçamento e outras",
      valor: federal.programado.demais,
    },
    {
      rotulo: "Transferência especial estadual",
      valor: estadual.programado.transferenciaEspecial,
    },
    { rotulo: "Outras emendas estaduais", valor: estadual.programado.demais },
  ].filter((linha) => linha.valor > 0);
  const percentualDe = (valor: number) =>
    totalProgramado > 0 ? (valor / totalProgramado) * 100 : 0;
  const { recebido } = federal;
  const especialEstadual = estadual.transferenciaEspecial;

  return (
    <section className={cn("panel panel-brand space-y-6", className)}>
      <div className="space-y-3">
        <p className="eyebrow">Programado pela Prefeitura em {ano}</p>
        <p className="stat-value">{fmtCompact(totalProgramado)}</p>
        <p className="caption">
          Valor previsto no cadastro da Prefeitura, não o que já entrou no
          caixa. Já reservado (empenhado): {fmtCompact(empenhadoCadastro)}.
        </p>
        <dl className="space-y-1">
          {linhasProgramado.map((linha) => (
            <LinhaValor
              key={linha.rotulo}
              rotulo={linha.rotulo}
              valor={`${fmtCompact(linha.valor)} · ${fmtPercent(percentualDe(linha.valor), 1)}`}
              percentual={percentualDe(linha.valor)}
            />
          ))}
        </dl>
      </div>

      <div className="border-line space-y-3 border-t pt-6">
        <p className="eyebrow">O que já chegou em {ano}</p>
        <dl className="divide-line2 divide-y">
          {recebido ? (
            <LinhaValor
              rotulo="Emendas federais, recebido da União"
              valor={fmtCompact(recebido.total)}
              nota={`Segundo o Portal da Transparência da União.${recebido.transferenciaEspecial > 0 ? ` Emenda Pix: ${fmtCompact(recebido.transferenciaEspecial)}.` : ""}`}
            />
          ) : (
            <LinhaValor
              rotulo="Emendas federais, recebido da União"
              nota={textoSemRecebido(federal.semDadoDaUniao, ano)}
            />
          )}
          {especialEstadual && (
            <LinhaValor
              rotulo="Transferência especial estadual, previsto"
              valor={fmtCompact(especialEstadual.previsto)}
              nota={notaEstadual(especialEstadual)}
            />
          )}
        </dl>
      </div>

      <DetalhesRecolhiveis rotulo="Ver como calculamos">
        <p className="caption">
          "Recebido" vem do arquivo da União e só conta o que chegou à
          Prefeitura e aos fundos municipais no ano. "Programado" é o valor que
          a Prefeitura cadastrou: ele pode ainda não ter chegado, e nunca se
          soma ao recebido. O valor estadual previsto vem do arquivo do Governo
          Estadual, por isso pode diferir do programado no cadastro, e a
          transferência especial estadual é identificada pelo texto do cadastro.
          O tipo de cada emenda (individual, bancada ou comissão) vem do
          cadastro. A transferência especial, chamada de Emenda Pix na esfera
          federal, só existe em emenda individual. Não entram o FPM e o ICMS,
          repasses que chegam todo mês por lei.
        </p>
      </DetalhesRecolhiveis>
    </section>
  );
}
