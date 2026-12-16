import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  mesPorExtenso,
  PrevidenciaContribuintesSection,
} from "./previdencia-contribuintes-section";

const contribuintes = {
  ano: 2026,
  total: 523,
  mesReferencia: 10,
  anoAnterior: { ano: 2025, total: 530, mesReferencia: 12 },
};

describe("PrevidenciaContribuintesSection", () => {
  it("diz o mês de cada folha e usa o tempo do ano corrente", () => {
    render(
      <PrevidenciaContribuintesSection
        contribuintes={contribuintes}
        isCurrentYear
        siglaInstituto="PREV"
        rodape={<p>rodapé</p>}
      />,
    );
    expect(screen.getByText("523")).toHaveClass("stat-value");
    expect(screen.getByText(/contribuem para o PREV/)).toBeInTheDocument();
    expect(screen.getByText(/folha de outubro de 2026/)).toBeInTheDocument();
    expect(
      screen.getByText(/folha de dezembro de 2025, eram 530/),
    ).toBeInTheDocument();
  });

  it("sem ano anterior mostra só o número e usa o passado no ano fechado", () => {
    render(
      <PrevidenciaContribuintesSection
        contribuintes={{ ...contribuintes, anoAnterior: null }}
        isCurrentYear={false}
        siglaInstituto="PREV"
        rodape={null}
      />,
    );
    expect(screen.getByText(/contribuíam para o PREV/)).toBeInTheDocument();
    expect(screen.queryByText(/eram/)).toBeNull();
  });

  it("não fala em razão por aposentado, efetivos ou temporários", () => {
    const { container } = render(
      <PrevidenciaContribuintesSection
        contribuintes={contribuintes}
        isCurrentYear
        siglaInstituto="PREV"
        rodape={null}
      />,
    );
    expect(container.textContent).not.toMatch(
      /efetivos|temporários|comissionados|sustentável/i,
    );
    expect(container.textContent).toMatch(/não compara os dois/);
  });

  it("mesPorExtenso devolve o nome do mês em português", () => {
    expect(mesPorExtenso(1)).toBe("janeiro");
    expect(mesPorExtenso(12)).toBe("dezembro");
  });
});
