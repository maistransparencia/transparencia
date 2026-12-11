import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  cleanupFixtures,
  createFixturePortalSlug,
  seedContratosServicosVigentes,
} from "../../../tests/fixtures/seed";
import { getContratosServicosVigentes } from "../contratos-servicos-vigentes";

const FIXTURE_PORTAL = createFixturePortalSlug();
const CONTRATO = "2893/24";

describe("contratos-servicos-vigentes: vida do contrato", () => {
  beforeAll(async () => {
    await cleanupFixtures(FIXTURE_PORTAL);
    const comum = {
      portalSlug: FIXTURE_PORTAL,
      empresaId: "7",
      contratoNumero: CONTRATO,
      fornecedorNome: "FORNECEDOR VIDA LTDA",
      dataInicio: "2023-03-29",
      vencimentoAtual: "2027-03-29",
    };
    // 2023: reservado rateado pelo fornecedor (estimativa)
    await seedContratosServicosVigentes({
      ...comum,
      ano: 2023,
      totalEmpenhado: 1000,
      totalLiquidado: 800,
      totalPago: 700,
      vinculoReservado: "fornecedor",
    });
    // 2024: reservado pelo número do processo
    await seedContratosServicosVigentes({
      ...comum,
      ano: 2024,
      totalEmpenhado: 2000,
      totalLiquidado: 1500,
      totalPago: 1400,
    });
    // 2025: só restos a pagar, rateados pelo fornecedor: fora do reservado e da estimativa
    await seedContratosServicosVigentes({
      ...comum,
      ano: 2025,
      totalEmpenhado: 600,
      totalLiquidado: 600,
      totalPago: 500,
      origemReservado: "restos_a_pagar",
      vinculoReservado: "fornecedor",
      totalPagoRestosSemProcesso: 200,
    });
    // Outra entidade com o mesmo número não entra na soma
    await seedContratosServicosVigentes({
      ...comum,
      empresaId: "9",
      ano: 2024,
      totalEmpenhado: 99999,
      totalPago: 99999,
    });
  });

  afterAll(async () => {
    await cleanupFixtures(FIXTURE_PORTAL);
  });

  it("soma o reservado só do empenho de cada ano e o pago com os restos, até o ano escolhido", async () => {
    const contratos = await getContratosServicosVigentes(FIXTURE_PORTAL, 2025);
    const contrato = contratos.find((c) => c.empresaId === "7");
    expect(contrato?.anoInicioDados).toBe(2023);
    expect(contrato?.anoFimDados).toBe(2025);
    expect(contrato?.totalEmpenhadoDesdeInicio).toBe(3000);
    expect(contrato?.totalPagoDesdeInicio).toBe(2600);
    expect(contrato?.totalEmpenhadoDesdeInicioPeloProcesso).toBe(2000);
    expect(contrato?.desdeInicioEstimado).toBe(true);
    expect(contrato?.pagoIncluiRestosSemProcesso).toBe(true);
  });

  it("não soma anos depois do ano escolhido", async () => {
    const contratos = await getContratosServicosVigentes(FIXTURE_PORTAL, 2024);
    const contrato = contratos.find((c) => c.empresaId === "7");
    expect(contrato?.anoFimDados).toBe(2024);
    expect(contrato?.totalPagoDesdeInicio).toBe(2100);
    expect(contrato?.pagoIncluiRestosSemProcesso).toBe(false);
  });
});
