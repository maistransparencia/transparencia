import Link from "next/link";

export interface AberturaHomeProps {
  title: string;
  lead: string;
  periodLabel: string;
  /** Cidade sem portal da Prefeitura: o período diz de onde vêm os dados e aponta a metodologia. */
  somenteFederalEstadual?: boolean;
  metodologiaHref?: string;
}

/** Abertura da home: situação da cidade e período dos dados, sem número fiscal. */
export function AberturaHome({
  title,
  lead,
  periodLabel,
  somenteFederalEstadual = false,
  metodologiaHref,
}: AberturaHomeProps) {
  return (
    <header className="space-y-2">
      <h1>{title}</h1>
      <p className="lead">{lead}</p>
      <p className="caption">
        {somenteFederalEstadual
          ? `${periodLabel}, de órgãos federais e estaduais. Este site ainda não tem os da Prefeitura.`
          : `${periodLabel}.`}
        {somenteFederalEstadual && metodologiaHref ? (
          <>
            {" "}
            <Link
              href={`${metodologiaHref}#cidades-sem-portal`}
              className="text-brand-text relative underline underline-offset-2 after:absolute after:inset-x-0 after:-inset-y-4 after:content-['']"
            >
              Saiba mais
            </Link>
          </>
        ) : null}
      </p>
    </header>
  );
}
