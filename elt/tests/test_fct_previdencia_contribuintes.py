"""Contagem de servidores que contribuem para o instituto em fct_previdencia_historia_metricas."""

import pytest


@pytest.mark.usefixtures("engine")
def test_unit_test_e_paridade_da_contagem_do_instituto(pg):
    from elt.conftest import _run_dbt

    resultado = _run_dbt(
        pg.url(),
        "test",
        "--select",
        "fct_previdencia_historia_metricas",
        "assert_previdencia_contribuintes_igual_fct_pessoal",
        "--vars",
        '{"test_mode": true}',
    )

    assert "ERROR=0" in resultado.stdout
    assert "test_previdencia_historia_metricas_calculos" in resultado.stdout
    assert "assert_previdencia_contribuintes_igual_fct_pessoal" in resultado.stdout
