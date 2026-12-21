import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FONTES_OFICIAIS } from "@/lib/constants/fontes-oficiais";
import { TemaCard } from "./tema-card";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

describe("TemaCard", () => {
  it("com fonte oficial, a linha do portal não vaza a data dela sob o nome da outra", () => {
    render(
      <TemaCard
        eyebrow="Obras"
        pergunta="As obras estão andando?"
        fontes={[FONTES_OFICIAIS.obrasgov]}
        fonteLinha={{
          source: "portal da Prefeitura",
          dataUntil: "novembro de 2024",
          verifiedOn: "10/12/2026",
        }}
        href="/p/obras"
      >
        corpo
      </TemaCard>,
    );
    const rodape = screen.getByRole("article").querySelector("footer");
    expect(rodape).not.toHaveTextContent("portal da Prefeitura");
    expect(rodape).not.toHaveTextContent("novembro de 2024");
    expect(rodape).not.toHaveTextContent("10/12/2026");
  });

  it("sem fonte oficial, usa a linha do portal com o período", () => {
    render(
      <TemaCard
        eyebrow="Licitações e contratos"
        pergunta="O que a Prefeitura está comprando agora?"
        fonteLinha={{
          source: "portal da Prefeitura",
          dataUntil: "novembro de 2024",
        }}
        href="/p/licitacoes"
      >
        corpo
      </TemaCard>,
    );
    const rodape = screen.getByRole("article").querySelector("footer");
    expect(rodape).toHaveTextContent("Fonte: portal da Prefeitura");
    expect(rodape).toHaveTextContent("dados até novembro de 2024");
  });

  it("a lei do limite sai na linha de Fonte, depois da fonte oficial, com link", () => {
    render(
      <TemaCard
        eyebrow="Saúde"
        pergunta="A Prefeitura aplica o mínimo em saúde?"
        fontes={[FONTES_OFICIAIS.siops]}
        leis={[
          {
            label: "Lei Complementar 141/2012 art. 7º",
            url: "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp141.htm",
          },
        ]}
        href="/p/saude"
      >
        corpo
      </TemaCard>,
    );
    const rodape = screen.getByRole("article").querySelector("footer");
    expect(rodape).toHaveTextContent(
      /Fonte: .*SIOPS.* · .*Lei Complementar 141\/2012 art\. 7º/,
    );
    expect(
      screen.getByRole("link", { name: /Lei Complementar 141\/2012/ }),
    ).toHaveAttribute(
      "href",
      "https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp141.htm",
    );
  });

  it("sem lei, o rodapé fica só com a fonte oficial (sem data inventada)", () => {
    render(
      <TemaCard
        eyebrow="Obras"
        pergunta="As obras estão andando?"
        fontes={[FONTES_OFICIAIS.obrasgov]}
        href="/p/obras"
      >
        corpo
      </TemaCard>,
    );
    const rodape = screen.getByRole("article").querySelector("footer");
    expect(rodape).not.toHaveTextContent(/verificado em|dados até|Base legal/);
  });
});
