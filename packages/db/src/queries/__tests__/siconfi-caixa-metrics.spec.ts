import { afterEach, describe, expect, it } from "vitest";
import {
  cleanupFixtures,
  createFixturePortalSlug,
  seedCaixaReconciliacaoRgf,
  seedSaldoCaixaSiconfi,
} from "../../../tests/fixtures/seed";
import {
  avaliarDetalhamentoConfiavel,
  getSiconfiEvolucaoMensal,
  getSiconfiPosicaoFinanceira,
  referenciaReconciliacao,
  statusDoPeriodoDoMes,
  variacaoPercentualSegura,
} from "../siconfi-caixa-metrics";

const PORTAL = createFixturePortalSlug();

afterEach(async () => {
  await cleanupFixtures(PORTAL);
});

describe("getSiconfiPosicaoFinanceira", () => {
  it("retorna null quando não há registros para o portal e ano", async () => {
    const result = await getSiconfiPosicaoFinanceira(PORTAL, 2030);
    expect(result).toBeNull();
  });

  it("retorna a última competência homologada por padrão quando mês não é especificado", async () => {
    // Mês 11 (não é a última competência)
    await seedSaldoCaixaSiconfi({
      portalSlug: PORTAL,
      ano: 2024,
      mesReferencia: 11,
      poderOrgao: "10131",
      grupoDestinacao: "livre",
      empresaId: "7",
      orgaoNome: "PREFEITURA MUNICIPAL",
      entidadeNome: "PREFEITURA MUNICIPAL",
      cnpj: "28920999000106",
      dataReferencia: "2024-11-30",
      saldoCaixaBancos: 3000000,
      saldoRecursosLivres: 3000000,
      saldoRecursosVinculados: 0,
      ultimaCompetenciaFlag: false,
    });

    // Mês 12 (última competência homologada do exercício)
    await seedSaldoCaixaSiconfi({
      portalSlug: PORTAL,
      ano: 2024,
      mesReferencia: 12,
      poderOrgao: "10131",
      grupoDestinacao: "livre",
      empresaId: "7",
      orgaoNome: "PREFEITURA MUNICIPAL",
      entidadeNome: "PREFEITURA MUNICIPAL",
      cnpj: "28920999000106",
      dataReferencia: "2024-12-31",
      saldoCaixaBancos: 5000000,
      saldoRecursosLivres: 5000000,
      saldoRecursosVinculados: 0,
      ultimaCompetenciaFlag: true,
    });

    await seedSaldoCaixaSiconfi({
      portalSlug: PORTAL,
      ano: 2024,
      mesReferencia: 12,
      poderOrgao: "10131",
      grupoDestinacao: "saude",
      empresaId: "2",
      orgaoNome: "FUNDO MUNICIPAL DE SAUDE",
      entidadeNome: "FUNDO MUNICIPAL DE SAUDE",
      cnpj: "12097798000110",
      dataReferencia: "2024-12-31",
      saldoCaixaBancos: 1200000,
      saldoRecursosLivres: 0,
      saldoRecursosVinculados: 1200000,
      ultimaCompetenciaFlag: true,
    });

    const result = await getSiconfiPosicaoFinanceira(PORTAL, 2024);

    expect(result).not.toBeNull();
    expect(result?.portalSlug).toBe(PORTAL);
    expect(result?.ano).toBe(2024);
    expect(result?.mesMaisRecente).toBe(12);
    expect(result?.dataHomologacao).toBe("2024-12-31");
    expect(result?.totalCaixaGeral).toBe(6200000);
    expect(result?.totalRecursosLivres).toBe(5000000);
    expect(result?.totalRecursosVinculados).toBe(1200000);
    expect(result?.entidades).toHaveLength(2);

    // Garante que a Câmara Municipal não está presente em nenhuma entidade
    expect(result?.entidades.some((e) => e.poderOrgao === "20231")).toBe(false);
  });

  it("permite filtrar por mês de competência específico", async () => {
    await seedSaldoCaixaSiconfi({
      portalSlug: PORTAL,
      ano: 2024,
      mesReferencia: 6,
      poderOrgao: "10131",
      grupoDestinacao: "livre",
      empresaId: "7",
      orgaoNome: "PREFEITURA MUNICIPAL",
      entidadeNome: "PREFEITURA MUNICIPAL",
      cnpj: "28920999000106",
      dataReferencia: "2024-06-30",
      saldoCaixaBancos: 2500000,
      saldoRecursosLivres: 2500000,
      saldoRecursosVinculados: 0,
      ultimaCompetenciaFlag: false,
    });

    const result = await getSiconfiPosicaoFinanceira(PORTAL, 2024, 6);

    expect(result).not.toBeNull();
    expect(result?.mesMaisRecente).toBe(6);
    expect(result?.totalCaixaGeral).toBe(2500000);
    expect(result?.entidades).toHaveLength(1);
    expect(result?.entidades[0].empresaId).toBe("7");
    expect(result?.entidades[0].grupoDestinacao).toBe("livre");
  });

  it("segrega estritamente os saldos do CAPREM (RPPS) em previdencia, mantendo totalCaixaGeral restrito ao Executivo", async () => {
    // Executivo: Prefeitura (Livre)
    await seedSaldoCaixaSiconfi({
      portalSlug: PORTAL,
      ano: 2024,
      mesReferencia: 12,
      poderOrgao: "10131",
      grupoDestinacao: "livre",
      empresaId: "7",
      orgaoNome: "PREFEITURA MUNICIPAL",
      entidadeNome: "PREFEITURA MUNICIPAL",
      cnpj: "28920999000106",
      dataReferencia: "2024-12-31",
      saldoCaixaBancos: 5000000,
      saldoRecursosLivres: 5000000,
      saldoRecursosVinculados: 0,
      ultimaCompetenciaFlag: true,
    });

    // Executivo: Fundo Municipal de Saúde (Vinculado)
    await seedSaldoCaixaSiconfi({
      portalSlug: PORTAL,
      ano: 2024,
      mesReferencia: 12,
      poderOrgao: "10131",
      grupoDestinacao: "saude",
      empresaId: "2",
      orgaoNome: "FUNDO MUNICIPAL DE SAUDE",
      entidadeNome: "FUNDO MUNICIPAL DE SAUDE",
      cnpj: "12097798000110",
      dataReferencia: "2024-12-31",
      saldoCaixaBancos: 1200000,
      saldoRecursosLivres: 0,
      saldoRecursosVinculados: 1200000,
      ultimaCompetenciaFlag: true,
    });

    // Previdência: CAPREM (RPPS - 10132)
    await seedSaldoCaixaSiconfi({
      portalSlug: PORTAL,
      ano: 2024,
      mesReferencia: 12,
      poderOrgao: "10132",
      grupoDestinacao: "previdencia",
      empresaId: "4",
      orgaoNome: "CAPREM",
      entidadeNome: "CAPREM",
      cnpj: "33444555000166",
      dataReferencia: "2024-12-31",
      saldoCaixaBancos: 8000000,
      saldoRecursosLivres: 0,
      saldoRecursosVinculados: 8000000,
      ultimaCompetenciaFlag: true,
    });

    const result = await getSiconfiPosicaoFinanceira(PORTAL, 2024);

    expect(result).not.toBeNull();
    // Total em caixa geral da Prefeitura NÃO deve incluir os 8M do CAPREM
    expect(result?.totalCaixaGeral).toBe(6200000);
    expect(result?.totalRecursosLivres).toBe(5000000);
    expect(result?.totalRecursosVinculados).toBe(1200000);

    // Saldo previdenciário deve estar isolado
    expect(result?.totalCaixaPrevidencia).toBe(8000000);
    expect(result?.totalRecursosPrevidencia).toBe(8000000);

    // Entidades operacionais do Executivo (sem CAPREM)
    expect(result?.entidades).toHaveLength(2);
    expect(result?.entidades.some((e) => e.poderOrgao === "10132")).toBe(false);
    expect(result?.entidades.some((e) => e.entidadeNome === "CAPREM")).toBe(
      false,
    );

    // Array dedicado à Previdência
    expect(result?.previdencia).toHaveLength(1);
    expect(result?.previdencia[0].entidadeNome).toBe("CAPREM");
    expect(result?.previdencia[0].saldoCaixaBancos).toBe(8000000);
  });

  it("consolida múltiplos grupos de destinação de uma mesma entidade em um único registro", async () => {
    // Linha 1: Prefeitura com recursos livres
    await seedSaldoCaixaSiconfi({
      portalSlug: PORTAL,
      ano: 2024,
      mesReferencia: 12,
      poderOrgao: "10131",
      grupoDestinacao: "livre",
      empresaId: "7",
      orgaoNome: "PREFEITURA MUNICIPAL DE PORCIÚNCULA",
      entidadeNome: "PREFEITURA MUNICIPAL DE PORCIÚNCULA",
      cnpj: "28920999000106",
      dataReferencia: "2024-12-31",
      saldoCaixaBancos: 10000000,
      saldoRecursosLivres: 10000000,
      saldoRecursosVinculados: 0,
      ultimaCompetenciaFlag: true,
    });

    // Linha 2: Mesma prefeitura com outros recursos vinculados
    await seedSaldoCaixaSiconfi({
      portalSlug: PORTAL,
      ano: 2024,
      mesReferencia: 12,
      poderOrgao: "10131",
      grupoDestinacao: "outros_vinculados",
      empresaId: "7",
      orgaoNome: "PREFEITURA MUNICIPAL DE PORCIÚNCULA",
      entidadeNome: "PREFEITURA MUNICIPAL DE PORCIÚNCULA",
      cnpj: "28920999000106",
      dataReferencia: "2024-12-31",
      saldoCaixaBancos: 8000000,
      saldoRecursosLivres: 0,
      saldoRecursosVinculados: 8000000,
      ultimaCompetenciaFlag: true,
    });

    const result = await getSiconfiPosicaoFinanceira(PORTAL, 2024);

    expect(result).not.toBeNull();
    // Deve haver apenas 1 entidade consolidada para a Prefeitura, e não 2
    expect(result?.entidades).toHaveLength(1);
    const prefeitura = result?.entidades[0];
    expect(prefeitura?.entidadeNome).toBe(
      "PREFEITURA MUNICIPAL DE PORCIÚNCULA",
    );
    expect(prefeitura?.saldoCaixaBancos).toBe(18000000);
    expect(prefeitura?.saldoRecursosLivres).toBe(10000000);
    expect(prefeitura?.saldoRecursosVinculados).toBe(8000000);
  });

  it("atribui contas previdenciárias sob poderOrgao 10131 ao caixa do Executivo com nome semântico", async () => {
    // Conta livre da prefeitura
    await seedSaldoCaixaSiconfi({
      portalSlug: PORTAL,
      ano: 2024,
      mesReferencia: 12,
      poderOrgao: "10131",
      grupoDestinacao: "livre",
      empresaId: "7",
      orgaoNome: "PREFEITURA MUNICIPAL",
      entidadeNome: "PREFEITURA MUNICIPAL",
      cnpj: "28920999000106",
      dataReferencia: "2024-12-31",
      saldoCaixaBancos: 5000000,
      saldoRecursosLivres: 5000000,
      saldoRecursosVinculados: 0,
      ultimaCompetenciaFlag: true,
    });

    // Conta vinculada à previdência sob poderOrgao 10131 (Prefeitura)
    await seedSaldoCaixaSiconfi({
      portalSlug: PORTAL,
      ano: 2024,
      mesReferencia: 12,
      poderOrgao: "10131",
      grupoDestinacao: "previdencia",
      entidadeNome: "Previdencia",
      dataReferencia: "2024-12-31",
      saldoCaixaBancos: 1250000,
      saldoRecursosLivres: 0,
      saldoRecursosVinculados: 1250000,
      ultimaCompetenciaFlag: true,
    });

    // Conta do RPPS autárquico poderOrgao 10132 (CAPREM)
    await seedSaldoCaixaSiconfi({
      portalSlug: PORTAL,
      ano: 2024,
      mesReferencia: 12,
      poderOrgao: "10132",
      grupoDestinacao: "previdencia",
      entidadeNome: "CAPREM",
      dataReferencia: "2024-12-31",
      saldoCaixaBancos: 67000,
      saldoRecursosLivres: 0,
      saldoRecursosVinculados: 67000,
      ultimaCompetenciaFlag: true,
    });

    const result = await getSiconfiPosicaoFinanceira(PORTAL, 2024);

    expect(result).not.toBeNull();
    // O totalCaixaGeral inclui o 1.25M da prefeitura (5M + 1.25M = 6.25M)
    expect(result?.totalCaixaGeral).toBe(6250000);
    // Mas não inclui os 67k do 10132
    expect(result?.totalCaixaPrevidencia).toBe(67000);

    // Na lista de entidades do executivo deve estar Recursos Previdenciários (Prefeitura)
    expect(
      result?.entidades.some(
        (e) => e.entidadeNome === "Recursos Previdenciários (Prefeitura)",
      ),
    ).toBe(true);

    // E a lista previdencia contém APENAS o 10132
    expect(result?.previdencia).toHaveLength(1);
    expect(result?.previdencia[0].poderOrgao).toBe("10132");
    expect(result?.previdencia[0].saldoCaixaBancos).toBe(67000);
  });

  it("consolida disponibilidades de caixa e carteira de investimentos do RPPS em totalCaixaPrevidencia sem impactar totalCaixaGeral", async () => {
    // Executivo: Prefeitura (recursos livres)
    await seedSaldoCaixaSiconfi({
      portalSlug: PORTAL,
      ano: 2024,
      mesReferencia: 12,
      poderOrgao: "10131",
      grupoDestinacao: "livre",
      empresaId: "7",
      orgaoNome: "PREFEITURA MUNICIPAL",
      entidadeNome: "PREFEITURA MUNICIPAL",
      cnpj: "28920999000106",
      dataReferencia: "2024-12-31",
      saldoCaixaBancos: 4500000,
      saldoRecursosLivres: 4500000,
      saldoRecursosVinculados: 0,
      ultimaCompetenciaFlag: true,
    });

    // RPPS (CAPREM - 10132): Saldo consolidado proveniente da MSC (caixa 111% + carteira de investimentos 114%)
    // Ex: R$ 350.000 em conta corrente (111%) + R$ 64.650.000 em aplicações financeiras/investimentos (114%) = R$ 65.000.000
    await seedSaldoCaixaSiconfi({
      portalSlug: PORTAL,
      ano: 2024,
      mesReferencia: 12,
      poderOrgao: "10132",
      grupoDestinacao: "previdencia",
      empresaId: "4",
      orgaoNome: "CAPREM",
      entidadeNome: "CAPREM",
      cnpj: "33444555000166",
      dataReferencia: "2024-12-31",
      saldoCaixaBancos: 65000000,
      saldoRecursosLivres: 0,
      saldoRecursosVinculados: 65000000,
      ultimaCompetenciaFlag: true,
    });

    const result = await getSiconfiPosicaoFinanceira(PORTAL, 2024);

    expect(result).not.toBeNull();
    // Executivo permanece estritamente isolado com apenas seu próprio saldo
    expect(result?.totalCaixaGeral).toBe(4500000);
    expect(result?.totalRecursosLivres).toBe(4500000);
    expect(result?.totalRecursosVinculados).toBe(0);

    // Total da previdência reflete o patrimônio financeiro integral consolidado
    expect(result?.totalCaixaPrevidencia).toBe(65000000);
    expect(result?.totalRecursosPrevidencia).toBe(65000000);

    // Entidades do executivo não contêm o RPPS
    expect(result?.entidades).toHaveLength(1);
    expect(result?.entidades[0].poderOrgao).toBe("10131");

    // Previdência possui registro consolidado com valor integral
    expect(result?.previdencia).toHaveLength(1);
    expect(result?.previdencia[0].poderOrgao).toBe("10132");
    expect(result?.previdencia[0].saldoCaixaBancos).toBe(65000000);
    expect(result?.previdencia[0].saldoRecursosVinculados).toBe(65000000);
    expect(result?.previdencia[0].saldoRecursosLivres).toBe(0);
  });
});

describe("getSiconfiEvolucaoMensal", () => {
  it("retorna null quando não há registros no ano", async () => {
    const result = await getSiconfiEvolucaoMensal(PORTAL, 2035);
    expect(result).toBeNull();
  });

  it("calcula série mensal, média, piso e queima intra-anual de recursos livres", async () => {
    // Mês 1: R$ 10.000.000 livres
    await seedSaldoCaixaSiconfi({
      portalSlug: PORTAL,
      ano: 2024,
      mesReferencia: 1,
      poderOrgao: "10131",
      grupoDestinacao: "livre",
      empresaId: "7",
      orgaoNome: "PREFEITURA",
      entidadeNome: "PREFEITURA",
      cnpj: "28920999000106",
      dataReferencia: "2024-01-31",
      saldoCaixaBancos: 10000000,
      saldoRecursosLivres: 10000000,
      saldoRecursosVinculados: 0,
      ultimaCompetenciaFlag: false,
    });

    // Mês 6: R$ 6.000.000 livres
    await seedSaldoCaixaSiconfi({
      portalSlug: PORTAL,
      ano: 2024,
      mesReferencia: 6,
      poderOrgao: "10131",
      grupoDestinacao: "livre",
      empresaId: "7",
      orgaoNome: "PREFEITURA",
      entidadeNome: "PREFEITURA",
      cnpj: "28920999000106",
      dataReferencia: "2024-06-30",
      saldoCaixaBancos: 6000000,
      saldoRecursosLivres: 6000000,
      saldoRecursosVinculados: 0,
      ultimaCompetenciaFlag: false,
    });

    // Mês 12: R$ 2.000.000 livres
    await seedSaldoCaixaSiconfi({
      portalSlug: PORTAL,
      ano: 2024,
      mesReferencia: 12,
      poderOrgao: "10131",
      grupoDestinacao: "livre",
      empresaId: "7",
      orgaoNome: "PREFEITURA",
      entidadeNome: "PREFEITURA",
      cnpj: "28920999000106",
      dataReferencia: "2024-12-31",
      saldoCaixaBancos: 2000000,
      saldoRecursosLivres: 2000000,
      saldoRecursosVinculados: 0,
      ultimaCompetenciaFlag: true,
    });

    // Mês 1 - Registro 2 (Recursos Vinculados Saúde)
    await seedSaldoCaixaSiconfi({
      portalSlug: PORTAL,
      ano: 2024,
      mesReferencia: 1,
      poderOrgao: "10131",
      grupoDestinacao: "saude",
      empresaId: "7",
      orgaoNome: "FUNDO MUNICIPAL DE SAUDE",
      entidadeNome: "FUNDO DE SAUDE",
      cnpj: "28920999000106",
      dataReferencia: "2024-01-31",
      saldoCaixaBancos: 3000000,
      saldoRecursosLivres: 0,
      saldoRecursosVinculados: 3000000,
      ultimaCompetenciaFlag: false,
    });

    await seedCaixaReconciliacaoRgf({
      portalSlug: PORTAL,
      ano: 2023,
      mesFimPeriodo: 12,
      caixaSiconfiPrefeitura: 1000,
      caixaBrutaRgf: 1000,
      statusReconciliacao: "confere",
    });
    const result = await getSiconfiEvolucaoMensal(PORTAL, 2024);

    expect(result).not.toBeNull();
    expect(result?.pontos).toHaveLength(3);
    expect(result?.pontos[0].mesReferencia).toBe(1);
    expect(result?.pontos[0].mesAbreviado).toBe("Jan");
    expect(result?.pontos[0].saldoRecursosLivres).toBe(10000000);
    expect(result?.pontos[0].saldoRecursosVinculados).toBe(3000000);
    expect(result?.pontos[0].saldoCaixaBancos).toBe(13000000);

    expect(result?.pontos[1].mesReferencia).toBe(6);
    expect(result?.pontos[1].mesAbreviado).toBe("Jun");

    expect(result?.pontos[2].mesReferencia).toBe(12);
    expect(result?.pontos[2].mesAbreviado).toBe("Dez");
    expect(result?.pontos[2].saldoRecursosLivres).toBe(2000000);

    // Média = (10M + 6M + 2M) / 3 = 6M
    expect(result?.mediaRecursosLivres).toBe(6000000);

    // Mínimo = 2M no mês 12
    expect(result?.minRecursosLivres).toBe(2000000);
    expect(result?.mesMinRecursosLivres).toBe(12);

    // Máximo = 10M no mês 1
    expect(result?.maxRecursosLivres).toBe(10000000);
    expect(result?.mesMaxRecursosLivres).toBe(1);

    // Variação Abertura -> Fechamento = (2M - 10M) / 10M = -80.0%
    expect(result?.variacaoIntraAnualLivresPct).toBe(-80);

    // Queima frente ao Pico = 10M - 2M = 8M
    expect(result?.queimaPicoRecursosLivres).toBe(8000000);
  });

  it("retorna variacaoIntraAnualLivresPct nulo quando há apenas uma competência no exercício", async () => {
    await seedSaldoCaixaSiconfi({
      portalSlug: PORTAL,
      ano: 2025,
      mesReferencia: 1,
      poderOrgao: "10131",
      grupoDestinacao: "livre",
      empresaId: "7",
      orgaoNome: "PREFEITURA",
      entidadeNome: "PREFEITURA",
      cnpj: "28920999000106",
      dataReferencia: "2025-01-31",
      saldoCaixaBancos: 5000000,
      saldoRecursosLivres: 5000000,
      saldoRecursosVinculados: 0,
      ultimaCompetenciaFlag: true,
    });

    await seedCaixaReconciliacaoRgf({
      portalSlug: PORTAL,
      ano: 2024,
      mesFimPeriodo: 12,
      caixaSiconfiPrefeitura: 1000,
      caixaBrutaRgf: 1000,
      statusReconciliacao: "confere",
    });
    const result = await getSiconfiEvolucaoMensal(PORTAL, 2025);

    expect(result).not.toBeNull();
    expect(result?.pontos).toHaveLength(1);
    expect(result?.variacaoIntraAnualLivresPct).toBeNull();
    expect(result?.queimaPicoRecursosLivres).toBe(0);
  });
});

const seedCaixa = ({
  mesReferencia,
  grupoDestinacao,
  saldoCaixaBancos,
  saldoRecursosLivres,
  saldoRecursosVinculados,
  ano = 2026,
}: {
  mesReferencia: number;
  grupoDestinacao: string;
  saldoCaixaBancos: number;
  saldoRecursosLivres: number;
  saldoRecursosVinculados: number;
  ano?: number;
}) =>
  seedSaldoCaixaSiconfi({
    portalSlug: PORTAL,
    ano,
    mesReferencia,
    poderOrgao: "10131",
    grupoDestinacao,
    entidadeNome: "PREFEITURA",
    dataReferencia: `${ano}-${String(mesReferencia).padStart(2, "0")}-28`,
    saldoCaixaBancos,
    saldoRecursosLivres,
    saldoRecursosVinculados,
    ultimaCompetenciaFlag: true,
  });

describe("reconciliação do caixa com o RGF", () => {
  it("confere: total do SICONFI, mensal, com detalhamento confiável", async () => {
    await seedCaixa({
      mesReferencia: 10,
      grupoDestinacao: "livre",
      saldoCaixaBancos: 8_000_000,
      saldoRecursosLivres: 8_000_000,
      saldoRecursosVinculados: 0,
    });
    await seedCaixa({
      mesReferencia: 10,
      grupoDestinacao: "saude",
      saldoCaixaBancos: 2_000_000,
      saldoRecursosLivres: 0,
      saldoRecursosVinculados: 2_000_000,
    });
    await seedCaixaReconciliacaoRgf({
      portalSlug: PORTAL,
      ano: 2026,
      mesFimPeriodo: 8,
      caixaSiconfiPrefeitura: 9_800_000,
      caixaBrutaRgf: 10_000_000,
      statusReconciliacao: "confere",
    });
    const result = await getSiconfiPosicaoFinanceira(PORTAL, 2026);
    expect(result?.statusReconciliacao).toBe("confere");
    expect(result?.fonteTotal).toBe("siconfi");
    expect(result?.totalOficial).toBe(10_000_000);
    expect(result?.periodoReferencia).toEqual({ ano: 2026, mes: 10 });
    expect(result?.detalhamentoConfiavel).toBe(true);
  });

  it("diverge: total do RGF no último fim de quadrimestre, sem detalhamento nem selos", async () => {
    await seedCaixa({
      mesReferencia: 10,
      grupoDestinacao: "livre",
      saldoCaixaBancos: -1_000_000,
      saldoRecursosLivres: -1_000_000,
      saldoRecursosVinculados: 0,
    });
    await seedCaixa({
      mesReferencia: 10,
      grupoDestinacao: "saude",
      saldoCaixaBancos: 52_000_000,
      saldoRecursosLivres: 0,
      saldoRecursosVinculados: 52_000_000,
    });
    await seedCaixaReconciliacaoRgf({
      portalSlug: PORTAL,
      ano: 2026,
      mesFimPeriodo: 8,
      caixaSiconfiPrefeitura: 51_000_000,
      caixaBrutaRgf: 8_400_000,
      statusReconciliacao: "diverge",
    });
    const result = await getSiconfiPosicaoFinanceira(PORTAL, 2026);
    expect(result?.statusReconciliacao).toBe("diverge");
    expect(result?.fonteTotal).toBe("rgf");
    expect(result?.totalOficial).toBe(8_400_000);
    expect(result?.periodoReferencia).toEqual({ ano: 2026, mes: 8 });
    expect(result?.detalhamentoConfiavel).toBe(false);
    expect(result?.entidades.every((e) => !e.saldoDescobertoFlag)).toBe(true);
    expect(result?.entidades.every((e) => !e.recursosLivresNegativosFlag)).toBe(
      true,
    );
  });

  it("saldo negativo estilo Miguel Pereira: confere no total, mas o detalhamento não é confiável", async () => {
    await seedCaixa({
      mesReferencia: 8,
      grupoDestinacao: "sem_fonte",
      saldoCaixaBancos: 624_000_000,
      saldoRecursosLivres: 624_000_000,
      saldoRecursosVinculados: 0,
    });
    await seedCaixa({
      mesReferencia: 8,
      grupoDestinacao: "saude",
      saldoCaixaBancos: -534_000_000,
      saldoRecursosLivres: 0,
      saldoRecursosVinculados: -534_000_000,
    });
    await seedCaixaReconciliacaoRgf({
      portalSlug: PORTAL,
      ano: 2026,
      mesFimPeriodo: 8,
      caixaSiconfiPrefeitura: 90_000_000,
      caixaBrutaRgf: 89_500_000,
      statusReconciliacao: "confere",
    });
    const result = await getSiconfiPosicaoFinanceira(PORTAL, 2026);
    expect(result?.fonteTotal).toBe("siconfi");
    expect(result?.totalOficial).toBe(90_000_000);
    expect(result?.detalhamentoConfiavel).toBe(false);
    expect(result?.hasSaldoDescoberto).toBe(false);
  });

  it("sem RGF: total do SICONFI marcado como não conferido, sem detalhamento", async () => {
    await seedCaixa({
      mesReferencia: 8,
      grupoDestinacao: "livre",
      saldoCaixaBancos: 5_000_000,
      saldoRecursosLivres: 5_000_000,
      saldoRecursosVinculados: 0,
    });
    const result = await getSiconfiPosicaoFinanceira(PORTAL, 2026);
    expect(result?.statusReconciliacao).toBe("sem_referencia");
    expect(result?.fonteTotal).toBe("siconfi");
    expect(result?.totalOficial).toBe(5_000_000);
    expect(result?.detalhamentoConfiavel).toBe(false);
  });

  it("variação anual só quando os dois anos conferem e a base não é quase zero", async () => {
    await seedCaixa({
      mesReferencia: 12,
      grupoDestinacao: "livre",
      saldoCaixaBancos: 10_000_000,
      saldoRecursosLivres: 10_000_000,
      saldoRecursosVinculados: 0,
      ano: 2025,
    });
    await seedCaixa({
      mesReferencia: 12,
      grupoDestinacao: "livre",
      saldoCaixaBancos: 12_000_000,
      saldoRecursosLivres: 12_000_000,
      saldoRecursosVinculados: 0,
      ano: 2026,
    });
    const confere = (ano: number) =>
      seedCaixaReconciliacaoRgf({
        portalSlug: PORTAL,
        ano,
        mesFimPeriodo: 12,
        caixaSiconfiPrefeitura: 1,
        caixaBrutaRgf: 1,
        statusReconciliacao: "confere",
      });
    await confere(2026);
    await confere(2025);
    const result = await getSiconfiPosicaoFinanceira(PORTAL, 2026);
    expect(result?.variacaoAnualPercentual).toBe(20);
  });

  it("histórico mensal deixa de fora os meses que divergem e marca os sem RGF como não conferidos", async () => {
    await seedCaixa({
      mesReferencia: 4,
      grupoDestinacao: "livre",
      saldoCaixaBancos: 1_000_000,
      saldoRecursosLivres: 1_000_000,
      saldoRecursosVinculados: 0,
    });
    await seedCaixa({
      mesReferencia: 8,
      grupoDestinacao: "livre",
      saldoCaixaBancos: 2_000_000,
      saldoRecursosLivres: 2_000_000,
      saldoRecursosVinculados: 0,
    });
    await seedCaixaReconciliacaoRgf({
      portalSlug: PORTAL,
      ano: 2026,
      mesFimPeriodo: 4,
      caixaSiconfiPrefeitura: 1_000_000,
      caixaBrutaRgf: 1_000_000,
      statusReconciliacao: "confere",
    });
    await seedCaixaReconciliacaoRgf({
      portalSlug: PORTAL,
      ano: 2026,
      mesFimPeriodo: 8,
      caixaSiconfiPrefeitura: 2_000_000,
      caixaBrutaRgf: 90_000_000,
      statusReconciliacao: "diverge",
    });
    const result = await getSiconfiEvolucaoMensal(PORTAL, 2026);
    expect(result?.pontos.map((p) => p.mesReferencia)).toEqual([4]);
    expect(result?.temMesesNaoConferidos).toBe(false);
  });

  it("histórico mensal sem RGF entra marcado como não conferido", async () => {
    await seedCaixa({
      mesReferencia: 4,
      grupoDestinacao: "livre",
      saldoCaixaBancos: 1_000_000,
      saldoRecursosLivres: 1_000_000,
      saldoRecursosVinculados: 0,
    });
    const result = await getSiconfiEvolucaoMensal(PORTAL, 2026);
    expect(result?.pontos).toHaveLength(1);
    expect(result?.pontos[0].statusReconciliacao).toBe("sem_referencia");
    expect(result?.temMesesNaoConferidos).toBe(true);
  });
});

describe("histórico mensal por período de fechamento", () => {
  it("cada mês usa o status do período em que fecha", async () => {
    await seedCaixa({
      mesReferencia: 3,
      grupoDestinacao: "livre",
      saldoCaixaBancos: 1_000_000,
      saldoRecursosLivres: 1_000_000,
      saldoRecursosVinculados: 0,
    });
    await seedCaixa({
      mesReferencia: 5,
      grupoDestinacao: "livre",
      saldoCaixaBancos: 2_000_000,
      saldoRecursosLivres: 2_000_000,
      saldoRecursosVinculados: 0,
    });
    await seedCaixa({
      mesReferencia: 9,
      grupoDestinacao: "livre",
      saldoCaixaBancos: 3_000_000,
      saldoRecursosLivres: 3_000_000,
      saldoRecursosVinculados: 0,
    });
    await seedCaixaReconciliacaoRgf({
      portalSlug: PORTAL,
      ano: 2026,
      mesFimPeriodo: 4,
      caixaSiconfiPrefeitura: 1,
      caixaBrutaRgf: 1,
      statusReconciliacao: "confere",
    });
    await seedCaixaReconciliacaoRgf({
      portalSlug: PORTAL,
      ano: 2026,
      mesFimPeriodo: 8,
      caixaSiconfiPrefeitura: 1,
      caixaBrutaRgf: 9,
      statusReconciliacao: "diverge",
    });
    const result = await getSiconfiEvolucaoMensal(PORTAL, 2026);
    expect(
      result?.pontos.map((p) => [p.mesReferencia, p.statusReconciliacao]),
    ).toEqual([
      [3, "confere"],
      [9, "sem_referencia"],
    ]);
  });
});

describe("funções puras da reconciliação", () => {
  const linha = (ano: number, mesFimPeriodo: number) => ({
    ano,
    mesFimPeriodo,
    caixaSiconfiPrefeitura: 1,
    caixaBrutaRgf: 1,
    statusReconciliacao: "confere" as const,
  });

  it("statusDoPeriodoDoMes usa o período em que o mês fecha, sem herdar de outro", () => {
    const status = (
      ano: number,
      mesFimPeriodo: number,
      s: "confere" | "diverge",
    ) => ({
      ...linha(ano, mesFimPeriodo),
      statusReconciliacao: s,
    });
    const linhas = [status(2026, 4, "confere"), status(2026, 8, "diverge")];
    expect(statusDoPeriodoDoMes(linhas, 2026, 1)).toBe("confere");
    expect(statusDoPeriodoDoMes(linhas, 2026, 4)).toBe("confere");
    expect(statusDoPeriodoDoMes(linhas, 2026, 5)).toBe("diverge");
    expect(statusDoPeriodoDoMes(linhas, 2026, 7)).toBe("diverge");
    expect(statusDoPeriodoDoMes(linhas, 2026, 9)).toBe("sem_referencia");
    expect(statusDoPeriodoDoMes(linhas, 2025, 3)).toBe("sem_referencia");
  });

  it("statusDoPeriodoDoMes no semestral fecha em 6 e 12, mesmo com linhas 4 e 8 sem RGF", () => {
    const semRgf = (mesFimPeriodo: number) => ({
      ...linha(2026, mesFimPeriodo),
      caixaBrutaRgf: null,
      statusReconciliacao: "sem_referencia" as const,
    });
    const linhas = [
      semRgf(4),
      semRgf(8),
      { ...linha(2026, 6), statusReconciliacao: "diverge" as const },
      linha(2026, 12),
    ];
    expect(statusDoPeriodoDoMes(linhas, 2026, 3)).toBe("diverge");
    expect(statusDoPeriodoDoMes(linhas, 2026, 4)).toBe("diverge");
    expect(statusDoPeriodoDoMes(linhas, 2026, 7)).toBe("confere");
    expect(statusDoPeriodoDoMes(linhas, 2026, 8)).toBe("confere");
    expect(statusDoPeriodoDoMes([semRgf(4)], 2026, 3)).toBe("sem_referencia");
  });

  it("referenciaReconciliacao ignora período sem RGF", () => {
    const semRgf = {
      ...linha(2026, 8),
      caixaBrutaRgf: null,
      statusReconciliacao: "sem_referencia" as const,
    };
    expect(referenciaReconciliacao([linha(2026, 4), semRgf], 2026, 10)).toEqual(
      linha(2026, 4),
    );
  });

  it("referenciaReconciliacao pega o último fim de período até o mês", () => {
    const linhas = [linha(2025, 12), linha(2026, 4), linha(2026, 8)];
    expect(referenciaReconciliacao(linhas, 2026, 6)).toEqual(linha(2026, 4));
    expect(referenciaReconciliacao(linhas, 2026, 2)).toEqual(linha(2025, 12));
    expect(referenciaReconciliacao(linhas, 2024, 12)).toBeNull();
  });

  it("variacaoPercentualSegura recusa base quase zero (nada de 726%)", () => {
    expect(variacaoPercentualSegura(12, 10)).toBeNull();
    expect(variacaoPercentualSegura(1_200_000, 1_000_000)).toBe(20);
    expect(variacaoPercentualSegura(1_000_000, null)).toBeNull();
  });

  it("avaliarDetalhamentoConfiavel exige confere, total positivo e sem fonte contido", () => {
    const grupo = (grupoDestinacao: string, caixa: number, vinc = 0) => ({
      grupoDestinacao,
      saldoCaixaBancos: caixa,
      saldoRecursosLivres: caixa - vinc,
      saldoRecursosVinculados: vinc,
    });
    expect(
      avaliarDetalhamentoConfiavel("confere", [
        grupo("livre", 70),
        grupo("saude", 30, 30),
      ]),
    ).toBe(true);
    expect(avaliarDetalhamentoConfiavel("diverge", [grupo("livre", 100)])).toBe(
      false,
    );
    expect(
      avaliarDetalhamentoConfiavel("confere", [grupo("sem_fonte", 100)]),
    ).toBe(false);
    expect(
      avaliarDetalhamentoConfiavel("confere", [
        grupo("livre", 110),
        grupo("saude", -10, -10),
      ]),
    ).toBe(false);
  });
});
