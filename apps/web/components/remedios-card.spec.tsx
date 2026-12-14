import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RemediosCard } from "./remedios-card";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...resto
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...resto}>
      {children}
    </a>
  ),
}));

const props = {
  ano: 2024,
  isCurrentYear: true,
  farmaciaStatus: "conforme",
  farmaciaDataPosicao: "2024-05-02",
  farmaciaDetailUrl: "/p/farmacia",
  farmaciaIndiceUrl: "/p/farmacia#indice",
  farmaciaExemplos: [
    {
      codigoPrincipioAtivo: "1",
      nomePrincipioAtivo: "Dipirona",
      href: "/p/farmacia?q=dipirona",
    },
  ],
} as unknown as React.ComponentProps<typeof RemediosCard>;

describe("RemediosCard", () => {
  it("card de ferramenta: pergunta, data do estoque, busca, atalhos de 44 px e A–Z no rodapé; sem selo", () => {
    render(<RemediosCard {...props} />);
    const card = screen.getByRole("article", { name: "Remédios no posto" });
    expect(card).toHaveTextContent("Tem remédio no posto de saúde?");
    expect(card).toHaveTextContent("Estoque atualizado em");
    expect(
      within(card).getByPlaceholderText("Qual remédio você procura?"),
    ).toBeInTheDocument();
    expect(within(card).getByRole("link", { name: "Dipirona" })).toHaveClass(
      "min-h-11",
    );
    expect(
      within(card).getByRole("link", { name: "Ver todos de A a Z" }),
    ).toHaveAttribute("href", "/p/farmacia#indice");
    expect(card).toHaveTextContent("Fonte:");
    const fonteBnafar = within(card).getByRole("link", {
      name: "BNAFAR (Ministério da Saúde)",
    });
    expect(fonteBnafar).toHaveAttribute(
      "href",
      "https://opendatasus.saude.gov.br/dataset/bnafar-posicao-de-estoque",
    );
    expect(fonteBnafar).toHaveAttribute("target", "_blank");
    expect(fonteBnafar).toHaveClass("text-brand-text", "underline");
    expect(within(card).queryByText("Merece atenção")).toBeNull();
  });

  it("sem estoque divulgado: aviso e Ver detalhes, sem busca", () => {
    render(
      <RemediosCard
        {...({ ...props, farmaciaStatus: "apagao" } as typeof props)}
      />,
    );
    const card = screen.getByRole("article", { name: "Remédios no posto" });
    expect(card).toHaveTextContent(/não quer dizer que falta remédio/);
    expect(
      within(card).queryByPlaceholderText("Qual remédio você procura?"),
    ).toBeNull();
    expect(
      within(card).getByRole("link", { name: "Ver detalhes" }),
    ).toHaveAttribute("href", "/p/farmacia");
  });

  it("sem farmácia, nada é renderizado", () => {
    const { container } = render(
      <RemediosCard
        {...({ ...props, farmaciaStatus: "indisponivel" } as typeof props)}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
