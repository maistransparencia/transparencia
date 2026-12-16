"""Testes de integração da série por sistema e do alarme interno da Farmácia SUS (troca do Hórus pelo e-SUS AF)."""

from datetime import date, timedelta

import pytest
from sqlalchemy import text

_SCHEMA = "raw_farmacia_sus"
_HOJE = date.today()


def _dia(dias_atras: int) -> str:
    return (_HOJE - timedelta(days=dias_atras)).isoformat()


@pytest.fixture
def portais(conn):
    slugs = [
        linha[0]
        for linha in conn.execute(
            text(
                "SELECT portal_slug FROM analytics.dim_portais WHERE cod_ibge IS NOT NULL ORDER BY portal_slug LIMIT 4"
            )
        )
    ]
    assert len(slugs) == 4
    return slugs


@pytest.fixture
def raw(conn):
    def limpar():
        for tabela in ("estoque_medicamentos", "coletas", "municipios_por_sistema"):
            conn.execute(text(f"DELETE FROM {_SCHEMA}.{tabela}"))
        conn.commit()

    limpar()

    def coleta(portal, dias_atras=0, status="sucesso"):
        conn.execute(
            text(
                f"INSERT INTO {_SCHEMA}.coletas (portal_slug, status_coleta, total_registros_estoque, data_coleta) "
                "VALUES (:p, :s, '1', :d)"
            ),
            {"p": portal, "s": status, "d": f"{_dia(dias_atras)}T12:00:00"},
        )

    def coletas_diarias(portal, de_dias_atras, ate_dias_atras=0, status="sucesso"):
        for dias_atras in range(de_dias_atras, ate_dias_atras - 1, -1):
            coleta(portal, dias_atras, status)

    def estoque(portal, id_registro, sistema, posicao_dias_atras, coletado_dias_atras=None):
        conn.execute(
            text(
                f"INSERT INTO {_SCHEMA}.estoque_medicamentos "
                "(portal_slug, id_registro, codigo_cnes, nome_medicamento, quantidade_estoque, data_posicao_estoque, "
                "sigla_sistema_origem, data_coleta) VALUES (:p, :i, '1234', 'Dipirona', '10', :pos, :s, :col)"
            ),
            {
                "p": portal,
                "i": id_registro,
                "pos": _dia(posicao_dias_atras),
                "s": sistema,
                "col": _dia(posicao_dias_atras if coletado_dias_atras is None else coletado_dias_atras),
            },
        )

    def municipio_por_sistema(codigo_uf, codigo_ibge6, sigla, dias_atras, hora="10:00:00"):
        conn.execute(
            text(f"INSERT INTO {_SCHEMA}.municipios_por_sistema VALUES (:uf, :ibge, :sigla, :data)"),
            {"uf": codigo_uf, "ibge": codigo_ibge6, "sigla": sigla, "data": f"{_dia(dias_atras)}T{hora}+00:00"},
        )

    yield type(
        "Raw",
        (),
        {
            "coleta": staticmethod(coleta),
            "coletas_diarias": staticmethod(coletas_diarias),
            "estoque": staticmethod(estoque),
            "municipio_por_sistema": staticmethod(municipio_por_sistema),
        },
    )
    conn.rollback()
    limpar()


def _portal_dia(conn, portal, dias_atras):
    return conn.execute(
        text(
            "SELECT sigla_sistema_origem, data_posicao_mais_recente, status_coleta "
            "FROM analytics.fct_farmacia_sistema_por_portal_dia WHERE portal_slug = :p AND data_coleta = :d"
        ),
        {"p": portal, "d": _dia(dias_atras)},
    ).one()


def _alarme(conn, portal, dias_atras):
    return conn.execute(
        text(
            "SELECT causa_alarme, dias_sem_enviar_estoque, sistema_atual, sistema_anterior "
            "FROM analytics.fct_farmacia_alarme_leitura WHERE portal_slug = :p AND data_coleta = :d"
        ),
        {"p": portal, "d": _dia(dias_atras)},
    ).one()


def _alarme_uf(conn, codigo_uf, dias_atras):
    return conn.execute(
        text(
            "SELECT causa_alarme_uf, total_portais, total_portais_parou_de_enviar "
            "FROM analytics.fct_farmacia_alarme_uf WHERE codigo_uf = :uf AND data_coleta = :d"
        ),
        {"uf": codigo_uf, "d": _dia(dias_atras)},
    ).one()


def test_serie_por_dia_da_uf_guarda_um_retrato_por_dia_e_usa_a_ultima_coleta_do_dia(conn, raw):
    raw.municipio_por_sistema("11", "110001", "HORUS", 1)
    raw.municipio_por_sistema("11", "110002", "HORUS", 1)
    raw.municipio_por_sistema("11", "110001", "HORUS", 0, "08:00:00")
    raw.municipio_por_sistema("11", "110002", "HORUS", 0, "08:00:00")
    raw.municipio_por_sistema("11", "110001", "HORUS", 0, "18:00:00")
    raw.municipio_por_sistema("11", "110002", "SI_BNAFAR", 0, "18:00:00")
    raw.municipio_por_sistema("12", "120001", "SI_BNAFAR", 0)
    conn.commit()

    linhas = conn.execute(
        text(
            "SELECT codigo_uf, data_coleta, sigla_sistema_origem, total_municipios_no_sistema, total_municipios_uf "
            "FROM analytics.fct_farmacia_sistema_por_dia ORDER BY 1, 2, 3"
        )
    ).fetchall()

    assert [(uf, str(dia), sigla, no_sistema, total) for uf, dia, sigla, no_sistema, total in linhas] == [
        ("11", _dia(1), "horus", 2, 2),
        ("11", _dia(0), "horus", 1, 2),
        ("11", _dia(0), "si_bnafar", 1, 2),
        ("12", _dia(0), "si_bnafar", 1, 1),
    ]


def test_sistema_do_portal_vem_da_posicao_mais_nova_e_nao_da_antiga(conn, raw, portais):
    portal_horus, portal_ambos, portal_sem_estoque, _ = portais
    raw.coleta(portal_horus)
    raw.coleta(portal_ambos)
    raw.coleta(portal_sem_estoque)
    raw.estoque(portal_horus, "a1", "HORUS", 2)
    raw.estoque(portal_horus, "a2", "SI_BNAFAR", 400)
    raw.estoque(portal_ambos, "b1", "HORUS", 3)
    raw.estoque(portal_ambos, "b2", "SI_BNAFAR", 3)
    conn.commit()

    assert _portal_dia(conn, portal_horus, 0)[:2] == ("horus", date.fromisoformat(_dia(2)))
    assert _portal_dia(conn, portal_ambos, 0)[0] == "ambos_sistemas"
    assert _portal_dia(conn, portal_sem_estoque, 0)[0] == "sem_estoque"


def test_serie_do_portal_so_enxerga_o_que_ja_tinha_sido_coletado_naquele_dia(conn, raw, portais):
    portal, outro_portal, *_ = portais
    raw.coleta(portal, 5)
    raw.coleta(portal, 0)
    raw.estoque(portal, "a1", "HORUS", 6)
    raw.estoque(portal, "a2", "SI_BNAFAR", 1)
    raw.estoque(outro_portal, "z1", "HORUS", 1)
    raw.coleta(outro_portal, 0)
    conn.commit()

    assert _portal_dia(conn, portal, 5)[0] == "horus"
    assert _portal_dia(conn, portal, 0)[0] == "si_bnafar"
    assert _portal_dia(conn, outro_portal, 0)[0] == "horus"


def test_coleta_com_falha_vira_coleta_falhou(conn, raw, portais):
    portal, *_ = portais
    raw.coletas_diarias(portal, 3, 1)
    raw.coleta(portal, 0, status="falha")
    raw.estoque(portal, "a1", "HORUS", 1)
    conn.commit()

    assert _alarme(conn, portal, 1)[0] == "normal"
    assert _alarme(conn, portal, 0)[0] == "coleta_falhou"


def test_portal_sem_nenhuma_coleta_alem_da_tolerancia_vira_coleta_falhou(conn, raw, portais):
    portal, outro_portal, *_ = portais
    raw.coleta(portal, 9)
    raw.estoque(portal, "a1", "HORUS", 9)
    raw.coletas_diarias(outro_portal, 9, 0)
    raw.estoque(outro_portal, "z1", "HORUS", 9)
    conn.commit()

    assert _alarme(conn, portal, 0)[0] == "coleta_falhou"
    assert _alarme(conn, outro_portal, 0)[0] == "normal"
    dias_com_alarme = conn.execute(
        text("SELECT count(*) FROM analytics.fct_farmacia_alarme_leitura WHERE portal_slug = :p AND data_coleta > :d"),
        {"p": portal, "d": _dia(7)},
    ).scalar_one()
    assert dias_com_alarme == 6


def test_fim_de_semana_sem_coleta_dentro_da_tolerancia_nao_gera_alarme(conn, raw, portais):
    portal, *_ = portais
    raw.coleta(portal, 3)
    raw.coleta(portal, 0)
    raw.estoque(portal, "a1", "HORUS", 3)
    conn.commit()

    dias = conn.execute(
        text(
            "SELECT data_coleta, causa_alarme FROM analytics.fct_farmacia_alarme_leitura WHERE portal_slug = :p ORDER BY 1"
        ),
        {"p": portal},
    ).fetchall()
    assert [(str(dia), causa) for dia, causa in dias] == [(_dia(3), "normal"), (_dia(0), "normal")]


def test_coleta_boa_com_posicao_antiga_vira_cidade_parou_de_enviar(conn, raw, portais):
    portal_parou, portal_ok, *_ = portais
    raw.coleta(portal_parou)
    raw.coleta(portal_ok)
    raw.estoque(portal_parou, "a1", "HORUS", 20)
    raw.estoque(portal_ok, "b1", "HORUS", 15)
    conn.commit()

    assert _alarme(conn, portal_parou, 0)[:2] == ("cidade_parou_de_enviar", 20)
    assert _alarme(conn, portal_ok, 0)[:2] == ("normal", 15)


def test_troca_de_horus_para_si_bnafar_e_registrada_no_dia_da_troca(conn, raw, portais):
    portal, *_ = portais
    raw.coletas_diarias(portal, 2, 0)
    raw.estoque(portal, "a1", "HORUS", 2)
    raw.estoque(portal, "a2", "HORUS", 1)
    raw.estoque(portal, "a3", "SI_BNAFAR", 0)
    conn.commit()

    assert _alarme(conn, portal, 1)[0] == "normal"
    assert _alarme(conn, portal, 0) == ("trocou_de_sistema", 0, "si_bnafar", "horus")


def test_sistema_nao_informado_nunca_vira_troca(conn, raw, portais):
    portal, *_ = portais
    raw.coletas_diarias(portal, 1, 0)
    raw.estoque(portal, "a1", "HORUS", 1)
    raw.estoque(portal, "a2", None, 0)
    conn.commit()

    assert _alarme(conn, portal, 0)[0] == "normal"


def _preparar_queda_em_grupo(raw, portais, parados):
    """Todos enviavam há 7 dias; os `parados` não têm posição nova desde 20 dias atrás."""
    for portal in portais:
        raw.coletas_diarias(portal, 8, 0)
        raw.estoque(portal, f"{portal}-antigo", "HORUS", 20)
        if portal not in parados:
            raw.estoque(portal, f"{portal}-novo", "HORUS", 1)


def test_queda_em_grupo_de_portais_da_uf_vira_apagao_ministerio(conn, raw, portais):
    _preparar_queda_em_grupo(raw, portais, parados=portais[:2])
    conn.commit()
    codigo_uf = conn.execute(
        text("SELECT codigo_uf FROM analytics.fct_farmacia_alarme_leitura WHERE portal_slug = :p LIMIT 1"),
        {"p": portais[0]},
    ).scalar_one()

    assert _alarme_uf(conn, codigo_uf, 7)[0] == "normal"
    assert _alarme_uf(conn, codigo_uf, 0) == ("apagao_ministerio", 4, 2)


def test_uma_cidade_parada_sozinha_nao_e_queda_em_grupo(conn, raw, portais):
    _preparar_queda_em_grupo(raw, portais, parados=portais[:1])
    conn.commit()
    codigo_uf = conn.execute(
        text("SELECT codigo_uf FROM analytics.fct_farmacia_alarme_leitura WHERE portal_slug = :p LIMIT 1"),
        {"p": portais[0]},
    ).scalar_one()

    assert _alarme_uf(conn, codigo_uf, 0)[0] == "normal"


def test_coleta_falhou_em_todos_os_portais_tem_precedencia_sobre_apagao(conn, raw, portais):
    for portal in portais:
        raw.coletas_diarias(portal, 8, 1)
        raw.coleta(portal, 0, status="falha")
        raw.estoque(portal, f"{portal}-antigo", "HORUS", 20)
    conn.commit()
    codigo_uf = conn.execute(
        text("SELECT codigo_uf FROM analytics.fct_farmacia_alarme_leitura WHERE portal_slug = :p LIMIT 1"),
        {"p": portais[0]},
    ).scalar_one()

    assert _alarme_uf(conn, codigo_uf, 0)[0] == "coleta_falhou"


def test_ufs_diferentes_nao_se_misturam_no_alarme(conn, raw, portais):
    sinteticos = [f"portal_sintetico_{indice}" for indice in range(3)]
    for slug in sinteticos:
        conn.execute(
            text(
                "INSERT INTO analytics.seed_portais (portal_slug, display_name, uf, cod_ibge) VALUES (:s, :s, 'XX', '3550000')"
            ),
            {"s": slug},
        )
    _preparar_queda_em_grupo(raw, portais, parados=portais[:2])
    _preparar_queda_em_grupo(raw, sinteticos, parados=[])
    conn.commit()
    codigo_uf_portais = conn.execute(
        text("SELECT codigo_uf FROM analytics.fct_farmacia_alarme_leitura WHERE portal_slug = :p LIMIT 1"),
        {"p": portais[0]},
    ).scalar_one()

    assert codigo_uf_portais != "35"
    assert _alarme_uf(conn, codigo_uf_portais, 0)[0] == "apagao_ministerio"
    assert _alarme_uf(conn, "35", 0) == ("normal", 3, 0)
