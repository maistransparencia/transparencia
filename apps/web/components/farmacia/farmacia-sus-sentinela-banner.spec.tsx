import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FarmaciaSusSentinelaBanner } from "./farmacia-sus-sentinela-banner";

const props = {
  leiUrl: "https://www.planalto.gov.br/lei14654",
  leiOrganicaUrl: "https://www.planalto.gov.br/lei8080",
  leiAcessoUrl:
    "https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2011/lei/l12527.htm",
  dataPosicaoMaisRecente: "2026-01-10",
  requerimento: "texto do requerimento",
  textoWhatsApp: "aviso",
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("FarmaciaSusSentinelaBanner", () => {
  it("a Lei de Acesso à Informação tem link oficial e o prazo de 20 dias", () => {
    render(<FarmaciaSusSentinelaBanner {...props} />);
    const link = screen.getByRole("link", {
      name: /Lei de Acesso à Informação/,
    });
    expect(link).toHaveAttribute("href", expect.stringContaining("l12527.htm"));
    expect(screen.getByRole("region").textContent).toContain("20 dias");
  });

  it("é neutro: pergunta o porquê, cita a data e não acusa", () => {
    render(<FarmaciaSusSentinelaBanner {...props} />);
    expect(
      screen.getByRole("heading", { name: "Por que não vemos o estoque?" }),
    ).toBeInTheDocument();
    const texto = screen.getByRole("region").textContent ?? "";
    expect(texto).toContain("A última lista é de 10/01/2026.");
    expect(texto).toContain("o sistema de envio tenha mudado");
    expect(texto).not.toMatch(/descumpr|infra[çc]|Hórus|disponível/i);
    expect(screen.getByText(/\(opcional\)/)).toBeInTheDocument();
  });

  it("exibe links seguros da lei e os dois botoes de acao", () => {
    render(<FarmaciaSusSentinelaBanner {...props} />);
    const link = screen.getByRole("link", { name: /Lei nº 14\.654\/2023/ });
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(
      screen.getByRole("button", {
        name: /Copiar pedido de informação/,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Compartilhar no WhatsApp/ }),
    ).toBeInTheDocument();
  });

  it("copia o requerimento", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    render(<FarmaciaSusSentinelaBanner {...props} />);
    fireEvent.click(
      screen.getByRole("button", { name: /Copiar pedido de informação/ }),
    );
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Pedido copiado"),
    );
    expect(writeText).toHaveBeenCalledWith("texto do requerimento");
  });

  it("mostra erro sem quebrar quando a area de transferencia falha", async () => {
    const writeText = vi.fn().mockRejectedValue(new Error("negado"));
    Object.assign(navigator, { clipboard: { writeText } });
    render(<FarmaciaSusSentinelaBanner {...props} />);
    fireEvent.click(
      screen.getByRole("button", { name: /Copiar pedido de informação/ }),
    );
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Não foi possível copiar",
      ),
    );
  });

  it("compartilha no WhatsApp a URL sem query string", () => {
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    window.history.pushState({}, "", "/portal_x/farmacia?q=dip&unidade=u1");
    render(<FarmaciaSusSentinelaBanner {...props} />);
    fireEvent.click(
      screen.getByRole("button", { name: /Compartilhar no WhatsApp/ }),
    );
    const mensagem = `aviso ${window.location.origin}/portal_x/farmacia`;
    expect(open).toHaveBeenCalledWith(
      `https://wa.me/?text=${encodeURIComponent(mensagem)}`,
      "_blank",
      "noopener,noreferrer",
    );
  });
});
