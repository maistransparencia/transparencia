import type {
  FontesReceitaSaudeDTO,
  SaudeFarmaciaResumoDTO,
  SaudeMinimoConstitucionalDTO,
  SaudeRedePorMilMoradoresDTO,
} from "@transparencia/db";
import { CardRodape, fmtDate } from "@transparencia/ui";
import { LeiLink } from "@/components/lei-e-fonte";
import { FONTES_OFICIAIS } from "@/lib/constants/fontes-oficiais";
import { formatExercisePeriod, PageHeader } from "./page-header";
import {
  BLOCO_EM_QUATRO_FAIXAS,
  SaudeDestaqueFarmacia,
  SaudeDestaqueOrigem,
  SaudeDestaqueRede,
} from "./saude/saude-destaques";
import { SaudeMemoriaCalculo } from "./saude/saude-memoria-calculo";
import { SaudeMinimoDestaque } from "./saude/saude-minimo-destaque";

export interface SaudeHeroOrcamentoProps {
  dotacao: number;
  empenhado: number;
  liquidado: number;
  pago: number;
  taxaExecucao: number;
}

export interface SaudeHeroSectionProps {
  ano: number;
  isCurrentYear: boolean;
  partialPeriod: string;
  portalSlug: string;
  orcamento: SaudeHeroOrcamentoProps;
  minimoSaude: SaudeMinimoConstitucionalDTO;
  fontesReceita: FontesReceitaSaudeDTO;
  redePorMilMoradores: SaudeRedePorMilMoradoresDTO | null;
  farmacia: SaudeFarmaciaResumoDTO;
  /** Portal de transparência da Prefeitura (do banco); sem ele a fonte fica sem link. */
  portalUrl: string | null;
  /** Data (AAAA-MM-DD) da coleta no portal da Prefeitura. */
  dataColeta: string | null;
  /** Resumo de "Para fiscalizar", calculado em `@transparencia/db`. */
  resumoFiscalizacao: string[];
  /** Cidade sem os dados do portal municipal: sem origem do dinheiro, farmácia nem "quanto o Fundo pagou". */
  semPortalMunicipal?: boolean;
}

/** Topo: o mínimo exigido, de onde vem o dinheiro e o que a população encontra (atendimento, leitos e remédios). */
export function SaudeHeroSection({
  ano,
  isCurrentYear,
  partialPeriod,
  portalSlug,
  orcamento,
  minimoSaude,
  fontesReceita,
  redePorMilMoradores,
  farmacia,
  portalUrl,
  dataColeta,
  resumoFiscalizacao,
  semPortalMunicipal = false,
}: SaudeHeroSectionProps) {
  const eyebrow = formatExercisePeriod(ano, isCurrentYear, partialPeriod);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Saúde"
        lede="Quanto a Prefeitura aplica em saúde, de onde vem o dinheiro e o que a população encontra no SUS."
      >
        {isCurrentYear && (
          <p
            role="note"
            className="caption border-brand-fill border-l-[3px] pl-3"
          >
            <strong className="text-ink font-semibold">
              Ano em andamento:
            </strong>{" "}
            os números são parciais e não dá para compará-los com anos já
            fechados.
          </p>
        )}
      </PageHeader>

      <section
        aria-label={`Resumo da saúde em ${ano}`}
        data-testid="saude-resumo-destaque"
        className="space-y-8"
      >
        <div className="grid grid-cols-1 gap-x-8 gap-y-8 md:grid-cols-12 md:gap-y-4">
          <SaudeMinimoDestaque
            className={`${BLOCO_EM_QUATRO_FAIXAS} md:col-span-7 md:col-start-1 md:row-start-1`}
            eyebrow={eyebrow}
            minimoSaude={minimoSaude}
            isCurrentYear={isCurrentYear}
          />
          {semPortalMunicipal ? (
            <SaudeDestaqueRede
              standalone
              rede={redePorMilMoradores}
              className="md:col-span-5 md:col-start-8 md:row-start-1"
              eyebrow="Hoje, não muda com o ano escolhido"
              source={
                <LeiLink
                  label={FONTES_OFICIAIS.dadosAbertosSaude.nome}
                  url={FONTES_OFICIAIS.dadosAbertosSaude.url}
                />
              }
            />
          ) : (
            <SaudeDestaqueOrigem
              className="md:col-span-5 md:col-start-8 md:row-start-1"
              fontes={fontesReceita}
              ano={ano}
              isCurrentYear={isCurrentYear}
              eyebrow={eyebrow}
              portalUrl={portalUrl}
              dataColeta={dataColeta}
            />
          )}
        </div>
      </section>

      {!semPortalMunicipal && (
        <section
          aria-label="Retrato da saúde hoje"
          data-testid="saude-retrato-hoje"
          className="space-y-4"
        >
          <p className="eyebrow after:border-line flex items-center gap-4 after:flex-1 after:border-t after:content-['']">
            <span>
              Hoje, não muda com o ano escolhido
              {dataColeta && !semPortalMunicipal
                ? ` · verificado em ${fmtDate(dataColeta)}`
                : ""}
            </span>
          </p>
          <div className="grid grid-cols-1 gap-x-8 gap-y-8 md:grid-cols-12 md:gap-y-4">
            <SaudeDestaqueRede
              rede={redePorMilMoradores}
              className="md:col-span-7 md:col-start-1"
            />
            {!semPortalMunicipal && (
              <SaudeDestaqueFarmacia
                farmacia={farmacia}
                portalSlug={portalSlug}
                className="md:col-span-5 md:col-start-8"
              />
            )}
          </div>
          <CardRodape
            source={
              <LeiLink
                label={FONTES_OFICIAIS.dadosAbertosSaude.nome}
                url={FONTES_OFICIAIS.dadosAbertosSaude.url}
              />
            }
            verifiedOn={dataColeta ? fmtDate(dataColeta) : null}
          />
        </section>
      )}

      {!semPortalMunicipal && (
        <SaudeMemoriaCalculo
          ano={ano}
          isCurrentYear={isCurrentYear}
          orcamento={orcamento}
          portalUrl={portalUrl}
        />
      )}

      {resumoFiscalizacao.length > 0 && (
        <p className="caption" data-testid="saude-resumo-fiscalizar">
          <strong className="text-ink font-semibold">Para fiscalizar:</strong>{" "}
          {resumoFiscalizacao.join(" · ")}{" "}
          <a href="#para-fiscalizar" className="font-semibold">
            Ver seção
          </a>
        </p>
      )}
    </div>
  );
}
