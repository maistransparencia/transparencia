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
});
