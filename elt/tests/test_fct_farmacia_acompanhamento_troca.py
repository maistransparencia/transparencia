"""Integration tests for the pharmacy system series and the internal alarm (Hórus to e-SUS AF switch)."""

from datetime import date, timedelta

import pytest
from sqlalchemy import text

from elt.conftest import FARMACIA_REFERENCE_DATE

_SCHEMA = "raw_farmacia_sus"


def _day(days_ago: int) -> str:
    return (FARMACIA_REFERENCE_DATE - timedelta(days=days_ago)).isoformat()


def _portal_slugs(conn, limit):
    slugs = [
        row[0]
        for row in conn.execute(
            text(
                "SELECT portal_slug FROM analytics.dim_portais WHERE cod_ibge IS NOT NULL "
                "ORDER BY portal_slug LIMIT :limit"
            ),
            {"limit": limit},
        )
    ]
    assert len(slugs) == limit
    return slugs


@pytest.fixture
def portals(conn):
    return _portal_slugs(conn, 4)


@pytest.fixture
def raw(conn):
    def clear():
        for table in ("estoque_medicamentos", "coletas", "municipios_por_sistema"):
            conn.execute(text(f"DELETE FROM {_SCHEMA}.{table}"))
        conn.commit()

    clear()

    def collection(portal, days_ago=0, status="sucesso"):
        conn.execute(
            text(
                f"INSERT INTO {_SCHEMA}.coletas (portal_slug, status_coleta, total_registros_estoque, data_coleta) "
                "VALUES (:p, :s, '1', :d)"
            ),
            {"p": portal, "s": status, "d": f"{_day(days_ago)}T12:00:00"},
        )

    def daily_collections(portal, from_days_ago, to_days_ago=0, status="sucesso"):
        for days_ago in range(from_days_ago, to_days_ago - 1, -1):
            collection(portal, days_ago, status)

    def stock(portal, record_id, system, position_days_ago, collected_days_ago=None):
        conn.execute(
            text(
                f"INSERT INTO {_SCHEMA}.estoque_medicamentos "
                "(portal_slug, id_registro, codigo_cnes, nome_medicamento, quantidade_estoque, data_posicao_estoque, "
                "sigla_sistema_origem, data_coleta) VALUES (:p, :i, '1234', 'Dipirona', '10', :pos, :s, :col)"
            ),
            {
                "p": portal,
                "i": record_id,
                "pos": _day(position_days_ago),
                "s": system,
                "col": _day(position_days_ago if collected_days_ago is None else collected_days_ago),
            },
        )

    def municipality_system(state_code, ibge_code, system, days_ago, hour="10:00:00"):
        conn.execute(
            text(f"INSERT INTO {_SCHEMA}.municipios_por_sistema VALUES (:uf, :ibge, :sigla, :data)"),
            {"uf": state_code, "ibge": ibge_code, "sigla": system, "data": f"{_day(days_ago)}T{hour}+00:00"},
        )

    yield type(
        "Raw",
        (),
        {
            "collection": staticmethod(collection),
            "daily_collections": staticmethod(daily_collections),
            "stock": staticmethod(stock),
            "municipality_system": staticmethod(municipality_system),
        },
    )
    conn.rollback()
    clear()


def _portal_day(conn, portal, days_ago):
    return conn.execute(
        text(
            "SELECT sigla_sistema_origem, data_posicao_mais_recente, status_coleta "
            "FROM analytics.fct_farmacia_sistema_por_portal_dia WHERE portal_slug = :p AND data_coleta = :d"
        ),
        {"p": portal, "d": _day(days_ago)},
    ).one()


def _alarm(conn, portal, days_ago):
    return conn.execute(
        text(
            "SELECT causa_alarme, dias_sem_enviar_estoque, sistema_atual, sistema_anterior "
            "FROM analytics.fct_farmacia_alarme_leitura WHERE portal_slug = :p AND data_coleta = :d"
        ),
        {"p": portal, "d": _day(days_ago)},
    ).one()


def _state_alarm(conn, state_code, days_ago):
    return conn.execute(
        text(
            "SELECT causa_alarme_uf, total_portais, total_portais_parou_de_enviar "
            "FROM analytics.fct_farmacia_alarme_uf WHERE codigo_uf = :uf AND data_coleta = :d"
        ),
        {"uf": state_code, "d": _day(days_ago)},
    ).one()


def _state_code(conn, portal):
    return conn.execute(
        text("SELECT codigo_uf FROM analytics.fct_farmacia_alarme_leitura WHERE portal_slug = :p LIMIT 1"),
        {"p": portal},
    ).scalar_one()


def test_state_series_keeps_one_snapshot_per_day_and_uses_the_last_collection_of_the_day(conn, raw):
    raw.municipality_system("11", "110001", "HORUS", 1)
    raw.municipality_system("11", "110002", "HORUS", 1)
    raw.municipality_system("11", "110001", "HORUS", 0, "08:00:00")
    raw.municipality_system("11", "110002", "HORUS", 0, "08:00:00")
    raw.municipality_system("11", "110001", "HORUS", 0, "18:00:00")
    raw.municipality_system("11", "110002", "SI_BNAFAR", 0, "18:00:00")
    raw.municipality_system("12", "120001", "SI_BNAFAR", 0)
    conn.commit()

    rows = conn.execute(
        text(
            "SELECT codigo_uf, data_coleta, sigla_sistema_origem, total_municipios_no_sistema, total_municipios_uf "
            "FROM analytics.fct_farmacia_sistema_por_dia ORDER BY 1, 2, 3"
        )
    ).fetchall()

    assert [(uf, str(day), system, in_system, total) for uf, day, system, in_system, total in rows] == [
        ("11", _day(1), "horus", 2, 2),
        ("11", _day(0), "horus", 1, 2),
        ("11", _day(0), "si_bnafar", 1, 2),
        ("12", _day(0), "si_bnafar", 1, 1),
    ]


def test_portal_system_comes_from_the_newest_position_not_the_old_one(conn, raw, portals):
    horus_portal, both_portal, no_stock_portal, _ = portals
    raw.collection(horus_portal)
    raw.collection(both_portal)
    raw.collection(no_stock_portal)
    raw.stock(horus_portal, "a1", "HORUS", 2)
    raw.stock(horus_portal, "a2", "SI_BNAFAR", 400)
    raw.stock(both_portal, "b1", "HORUS", 3)
    raw.stock(both_portal, "b2", "SI_BNAFAR", 3)
    conn.commit()

    assert _portal_day(conn, horus_portal, 0)[:2] == ("horus", date.fromisoformat(_day(2)))
    assert _portal_day(conn, both_portal, 0)[0] == "ambos_sistemas"
    assert _portal_day(conn, no_stock_portal, 0)[0] == "sem_estoque"


def test_portal_series_only_sees_what_had_already_been_collected_that_day(conn, raw, portals):
    portal, other_portal, *_ = portals
    raw.collection(portal, 5)
    raw.collection(portal, 0)
    raw.stock(portal, "a1", "HORUS", 6)
    raw.stock(portal, "a2", "SI_BNAFAR", 1)
    raw.stock(other_portal, "z1", "HORUS", 1)
    raw.collection(other_portal, 0)
    conn.commit()

    assert _portal_day(conn, portal, 5)[0] == "horus"
    assert _portal_day(conn, portal, 0)[0] == "si_bnafar"
    assert _portal_day(conn, other_portal, 0)[0] == "horus"


def test_failed_collection_becomes_coleta_falhou(conn, raw, portals):
    portal, *_ = portals
    raw.daily_collections(portal, 3, 1)
    raw.collection(portal, 0, status="falha")
    raw.stock(portal, "a1", "HORUS", 1)
    conn.commit()

    assert _alarm(conn, portal, 1)[0] == "normal"
    assert _alarm(conn, portal, 0)[0] == "coleta_falhou"


def test_portal_with_no_collection_beyond_the_tolerance_becomes_coleta_falhou(conn, raw, portals):
    portal, other_portal, *_ = portals
    raw.collection(portal, 9)
    raw.stock(portal, "a1", "HORUS", 9)
    raw.daily_collections(other_portal, 9, 0)
    raw.stock(other_portal, "z1", "HORUS", 9)
    conn.commit()

    assert _alarm(conn, portal, 0)[0] == "coleta_falhou"
    assert _alarm(conn, other_portal, 0)[0] == "normal"
    alarm_days = conn.execute(
        text("SELECT count(*) FROM analytics.fct_farmacia_alarme_leitura WHERE portal_slug = :p AND data_coleta > :d"),
        {"p": portal, "d": _day(7)},
    ).scalar_one()
    assert alarm_days == 6


def test_every_portal_stopping_collections_is_seen_by_the_alarm_up_to_the_reference_date(conn, raw, portals):
    for portal in portals:
        raw.daily_collections(portal, 12, 8)
        raw.stock(portal, f"{portal}-old", "HORUS", 9)
    conn.commit()
    state_code = _state_code(conn, portals[0])

    assert all(_alarm(conn, portal, 0)[0] == "coleta_falhou" for portal in portals)
    assert _state_alarm(conn, state_code, 0)[0] == "coleta_falhou"


def test_weekend_without_collection_inside_the_tolerance_raises_no_alarm(conn, raw, portals):
    portal, *_ = portals
    raw.collection(portal, 3)
    raw.collection(portal, 0)
    raw.stock(portal, "a1", "HORUS", 3)
    conn.commit()

    rows = conn.execute(
        text(
            "SELECT data_coleta, causa_alarme FROM analytics.fct_farmacia_alarme_leitura "
            "WHERE portal_slug = :p ORDER BY 1"
        ),
        {"p": portal},
    ).fetchall()
    assert [(str(day), cause) for day, cause in rows] == [(_day(3), "normal"), (_day(0), "normal")]


def test_good_collection_with_old_position_becomes_cidade_parou_de_enviar(conn, raw, portals):
    stopped_portal, healthy_portal, *_ = portals
    raw.collection(stopped_portal)
    raw.collection(healthy_portal)
    raw.stock(stopped_portal, "a1", "HORUS", 20)
    raw.stock(healthy_portal, "b1", "HORUS", 15)
    conn.commit()

    assert _alarm(conn, stopped_portal, 0)[:2] == ("cidade_parou_de_enviar", 20)
    assert _alarm(conn, healthy_portal, 0)[:2] == ("normal", 15)


def test_switch_from_horus_to_si_bnafar_is_flagged_on_the_day_of_the_switch(conn, raw, portals):
    portal, *_ = portals
    raw.daily_collections(portal, 2, 0)
    raw.stock(portal, "a1", "HORUS", 2)
    raw.stock(portal, "a2", "HORUS", 1)
    raw.stock(portal, "a3", "SI_BNAFAR", 0)
    conn.commit()

    assert _alarm(conn, portal, 1)[0] == "normal"
    assert _alarm(conn, portal, 0) == ("trocou_de_sistema", 0, "si_bnafar", "horus")


def test_switch_through_ambos_sistemas_is_still_flagged_when_it_settles_on_the_new_system(conn, raw, portals):
    portal, *_ = portals
    raw.daily_collections(portal, 2, 0)
    raw.stock(portal, "a1", "HORUS", 2)
    raw.stock(portal, "b1", "HORUS", 1)
    raw.stock(portal, "b2", "SI_BNAFAR", 1)
    raw.stock(portal, "c1", "SI_BNAFAR", 0)
    conn.commit()

    assert _alarm(conn, portal, 1)[0] == "normal"
    assert _alarm(conn, portal, 0) == ("trocou_de_sistema", 0, "si_bnafar", "horus")


def test_moving_to_ambos_sistemas_alone_is_not_a_switch(conn, raw, portals):
    portal, *_ = portals
    raw.daily_collections(portal, 1, 0)
    raw.stock(portal, "a1", "HORUS", 1)
    raw.stock(portal, "b1", "HORUS", 0)
    raw.stock(portal, "b2", "SI_BNAFAR", 0)
    conn.commit()

    assert _alarm(conn, portal, 0)[0] == "normal"


def test_undefined_system_never_becomes_a_switch(conn, raw, portals):
    portal, *_ = portals
    raw.daily_collections(portal, 1, 0)
    raw.stock(portal, "a1", "HORUS", 1)
    raw.stock(portal, "a2", None, 0)
    conn.commit()

    assert _alarm(conn, portal, 0)[0] == "normal"


def _prepare_group_drop(raw, portals, stopped):
    """Everyone was sending 7 days ago; the `stopped` ones have no new position since 20 days ago."""
    for portal in portals:
        raw.daily_collections(portal, 8, 0)
        raw.stock(portal, f"{portal}-old", "HORUS", 20)
        if portal not in stopped:
            raw.stock(portal, f"{portal}-new", "HORUS", 1)


def test_group_drop_of_state_portals_becomes_queda_em_grupo(conn, raw, portals):
    _prepare_group_drop(raw, portals, stopped=portals[:2])
    conn.commit()
    state_code = _state_code(conn, portals[0])

    assert _state_alarm(conn, state_code, 7)[0] == "normal"
    assert _state_alarm(conn, state_code, 0) == ("queda_em_grupo", 4, 2)


def test_a_single_stopped_city_is_not_a_group_drop(conn, raw, portals):
    _prepare_group_drop(raw, portals, stopped=portals[:1])
    conn.commit()

    assert _state_alarm(conn, _state_code(conn, portals[0]), 0)[0] == "normal"


def test_failed_collection_in_every_portal_takes_precedence_over_queda_em_grupo(conn, raw, portals):
    for portal in portals:
        raw.daily_collections(portal, 8, 1)
        raw.collection(portal, 0, status="falha")
        raw.stock(portal, f"{portal}-old", "HORUS", 20)
    conn.commit()

    assert _state_alarm(conn, _state_code(conn, portals[0]), 0)[0] == "coleta_falhou"


def test_different_states_do_not_mix_in_the_alarm(conn, raw, portals):
    synthetic = [f"portal_sintetico_{index}" for index in range(3)]
    for slug in synthetic:
        conn.execute(
            text(
                "INSERT INTO analytics.seed_portais (portal_slug, display_name, uf, cod_ibge) "
                "VALUES (:s, :s, 'XX', '3550000')"
            ),
            {"s": slug},
        )
    _prepare_group_drop(raw, portals, stopped=portals[:2])
    _prepare_group_drop(raw, synthetic, stopped=[])
    conn.commit()
    portals_state_code = _state_code(conn, portals[0])

    assert portals_state_code != "35"
    assert _state_alarm(conn, portals_state_code, 0)[0] == "queda_em_grupo"
    assert _state_alarm(conn, "35", 0) == ("normal", 3, 0)
