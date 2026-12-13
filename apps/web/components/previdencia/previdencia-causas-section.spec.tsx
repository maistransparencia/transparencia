import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PrevidenciaCausasSection } from "./previdencia-causas-section";

const diagnostico = {
  totalAporteExigido: 500_000,
  totalAporteQuitado: 400_000,
  romboAporteNaoRepassado: 100_000,
  taxaAdimplenciaAporte: 80,
  hasDeficitAporte: true,
  totalEmpenhadoPatronal: 300_000,
  totalLiquidadoPatronal: 300_000,
  totalPagoPatronal: 250_000,
  romboPatronalNaoRepassado: 50_000,
  deficitMedioMensal: 4_000,
  hasRetencaoPatronal: true,
  servidoresEfetivos: 20,
  servidoresTemporariosComissionados: 2,
  razaoTemporariosEfetivosPct: 10,
};

const trend = [
  {
    ano: 2017,
    aporteExigido: 1,
    aporteQuitado: 1,
    taxaAdimplencia: 100,
    amortizacaoDivida: 0,
  },
  {
    ano: 2027,
    aporteExigido: 2,
    aporteQuitado: 1,
    taxaAdimplencia: 50,
    amortizacaoDivida: 0,
  },
];

describe("PrevidenciaCausasSection", () => {
  it("expõe as âncoras #atuarial e #patronal como id dos itens recolhidos", () => {
    const { container } = render(
      <PrevidenciaCausasSection
        ano={2024}
        isCurrentYear={false}
        diagnostico={diagnostico}
        trend={trend}
        fonte="Portal municipal"
      />,
    );

    ["atuarial", "patronal", "base-servidores"].forEach((id) => {
      expect(container.querySelector(`section#${id} details`)).not.toBeNull();
    });
  });

  it("diz que o valor reservado é ponto de partida e usa o intervalo da série", () => {
    render(
      <PrevidenciaCausasSection
        ano={2024}
        isCurrentYear={false}
        diagnostico={diagnostico}
        trend={trend}
        fonte="Portal municipal"
      />,
    );

    expect(
      screen.getByText(/O valor reservado é o ponto de partida/),
    ).toBeTruthy();
    expect(screen.getByRole("heading", { name: "2017–2027" })).toBeTruthy();
  });

  it("linka as leis citadas e fala em indício, não em acusação", () => {
    render(
      <PrevidenciaCausasSection
        ano={2024}
        isCurrentYear={false}
        diagnostico={diagnostico}
        trend={[]}
        fonte="Portal municipal"
      />,
    );

    expect(
      screen.getAllByRole("link", { name: /Constituição, art\. 40/ }).length,
    ).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: /LRF, art\. 69/ })).toHaveAttribute(
      "href",
      expect.stringContaining("#art69"),
    );
    expect(screen.queryByText(/rombo|calote|desvio/i)).toBeNull();
  });

  it("não afirma pendência quando tudo foi pago", () => {
    render(
      <PrevidenciaCausasSection
        ano={2024}
        isCurrentYear={false}
        diagnostico={{
          ...diagnostico,
          hasDeficitAporte: false,
          romboAporteNaoRepassado: 0,
          hasRetencaoPatronal: false,
          romboPatronalNaoRepassado: 0,
        }}
        trend={trend}
        fonte="Portal municipal"
      />,
    );

    expect(
      screen.getByText("Tudo o que foi conferido no ano já foi pago."),
    ).toBeTruthy();
    expect(screen.queryByText(/Ficaram/)).toBeNull();
  });

  describe("texto do aporte atuarial sem valor registrado", () => {
    const renderAporte = (
      isCurrentYear: boolean,
      totalAporteExigido: number,
      totalAporteQuitado: number,
    ) =>
      render(
        <PrevidenciaCausasSection
          ano={2024}
          isCurrentYear={isCurrentYear}
          diagnostico={{
            ...diagnostico,
            totalAporteExigido,
            totalAporteQuitado,
            hasDeficitAporte: totalAporteExigido > totalAporteQuitado,
          }}
          trend={[]}
          fonte="Portal municipal"
        />,
      );

    it("ambos zero, ano fechado e em andamento", () => {
      const { unmount } = renderAporte(false, 0, 0);
      expect(
        screen.getByText(
          "Em 2024, não há registro de aporte atuarial reservado no orçamento nem repassado ao instituto.",
        ),
      ).toBeTruthy();
      expect(screen.queryByText(/R\$\s?0(?![.,\d])/)).toBeNull();
      unmount();
      renderAporte(true, 0, 0);
      expect(
        screen.getByText(/^Até agora, não há registro de aporte atuarial/),
      ).toBeTruthy();
    });

    it("só reservado zero", () => {
      renderAporte(false, 0, 50_000);
      expect(
        screen.getByText(
          /Em 2024, a Prefeitura repassou .* ao instituto, mas não há registro de aporte atuarial reservado no orçamento\./,
        ),
      ).toBeTruthy();
      expect(screen.queryByText(/R\$\s?0(?![.,\d])/)).toBeNull();
    });

    it("só repassado zero, sem repetir a falta de repasse", () => {
      renderAporte(true, 500_000, 0);
      expect(
        screen.getByText(
          /Até agora, a Prefeitura reservou .* no orçamento para o aporte atuarial, mas não há registro de repasse\./,
        ),
      ).toBeTruthy();
      expect(screen.queryByText(/Ficaram/)).toBeNull();
      expect(screen.queryByText(/R\$\s?0(?![.,\d])/)).toBeNull();
    });
  });

  it("a evolução anual tem cartão no celular com reservado e repassado lado a lado", () => {
    const { container } = render(
      <PrevidenciaCausasSection
        ano={2024}
        isCurrentYear={false}
        diagnostico={diagnostico}
        trend={trend}
        fonte="Portal municipal"
      />,
    );
    const cartoes = container.querySelectorAll("#atuarial details");
    const doAno = Array.from(cartoes).filter((cartao) =>
      /^2027Reservado.*Repassado/.test(cartao.textContent ?? ""),
    );
    expect(doAno).toHaveLength(1);
    expect(doAno[0]?.textContent).not.toContain("Sem registro");
  });

  it("no cartão, valor zero de reservado ou repassado aparece como sem registro", () => {
    const { container } = render(
      <PrevidenciaCausasSection
        ano={2024}
        isCurrentYear={false}
        diagnostico={diagnostico}
        trend={[
          {
            ano: 2021,
            aporteExigido: 0,
            aporteQuitado: 0,
            taxaAdimplencia: 0,
            amortizacaoDivida: 0,
          },
        ]}
        fonte="Portal municipal"
      />,
    );
    const resumo = Array.from(container.querySelectorAll("summary")).find(
      (item) => item.textContent?.startsWith("2021"),
    );
    expect(resumo?.textContent).toBe(
      "2021ReservadoSem registroRepassadoSem registro",
    );
  });
});
