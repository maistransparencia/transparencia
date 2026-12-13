"use client";

import { Button } from "@transparencia/ui";
import { Check, Copy } from "lucide-react";
import { useRef, useState } from "react";
import { LeiLink } from "@/components/lei-e-fonte";
import { FONTES_OFICIAIS } from "@/lib/constants/fontes-oficiais";
import { urlLegislacao } from "@/lib/constants/legislacao";

export interface ObrasCivicDisclaimerProps {
  municipioNome?: string;
  municipioUf?: string;
}

export function buildTextoReivindicacao(
  municipioNome?: string,
  municipioUf?: string,
): string {
  const localizacao = municipioNome
    ? `${municipioNome}${municipioUf ? `/${municipioUf}` : ""}`
    : "nosso município";

  return `Prezado(a) Vereador(a) / Gabinete Parlamentar,

Como cidadão(ã) e eleitor(a) de ${localizacao}, estive acompanhando as obras públicas pelo portal de transparência municipal e observei que algumas intervenções urbanas cadastradas no sistema federal ObrasGov.br não possuem a vinculação completa com seus respectivos contratos, licitações ou medições fiscais.

Solicito sua atenção e fiscalização parlamentar junto ao Poder Executivo Municipal para que o órgão responsável atualize e regularize o cadastro dessas obras no ObrasGov.br, garantindo total transparência, controle social e conformidade com a Lei de Acesso à Informação (Lei nº 12.527/2011) e com a Nova Lei de Licitações (Lei nº 14.133/2021).

Contamos com o seu zelo e representatividade pelos recursos públicos de ${localizacao}.

Atenciosamente,
Cidadão(ã) e Eleitor(a) de ${localizacao}`;
}

export function ObrasCivicDisclaimer({
  municipioNome,
  municipioUf,
}: ObrasCivicDisclaimerProps) {
  const [copied, setCopied] = useState(false);
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const textoCobrança = buildTextoReivindicacao(municipioNome, municipioUf);

  const handleCopy = async () => {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(textoCobrança);
        setCopied(true);
        if (copyTimeoutRef.current) {
          clearTimeout(copyTimeoutRef.current);
        }
        copyTimeoutRef.current = setTimeout(() => setCopied(false), 2500);
      }
    } catch {
      // Fallback gracioso caso clipboard API esteja indisponível
    }
  };

  return (
    <div className="space-y-4" data-testid="obras-sem-vinculo-conteudo">
      <div className="max-w-3xl space-y-1">
        <p>
          As obras desta página vêm do cadastro do{" "}
          <LeiLink
            label={FONTES_OFICIAIS.obrasgov.nome}
            url={FONTES_OFICIAIS.obrasgov.url}
          />
          . O vínculo com contratos e licitações depende de a Prefeitura
          preencher e atualizar o cadastro.
        </p>
        <p>
          Se alguma obra estiver sem vínculo ou desatualizada, você pode pedir
          ao vereador que cobre a regularização, com base na{" "}
          <LeiLink
            label="Lei de Acesso à Informação"
            url={urlLegislacao("lai")}
          />{" "}
          e na{" "}
          <LeiLink label="Lei nº 14.133/2021" url={urlLegislacao("lei14133")} />
          .
        </p>
      </div>

      <Button
        variant={copied ? "secondary" : "primary"}
        onClick={handleCopy}
        aria-label="Copiar mensagem para cobrar vereador ou autoridade"
      >
        {copied ? (
          <>
            <Check className="text-ok-text h-4 w-4" aria-hidden="true" />
            <span>Mensagem copiada!</span>
          </>
        ) : (
          <>
            <Copy className="h-4 w-4" aria-hidden="true" />
            <span>Copiar mensagem para o vereador</span>
          </>
        )}
      </Button>

      {copied && (
        <div
          role="status"
          aria-live="polite"
          className="border-ok-fill bg-ok-fill/15 text-ink mt-4 border-l-[3px] px-3 py-2 text-xs"
        >
          Texto formal copiado com sucesso! Você pode colar em um e-mail,
          mensagem de WhatsApp ou canal de ouvidoria para enviar ao seu vereador
          ou à Câmara Municipal.
        </div>
      )}
    </div>
  );
}
