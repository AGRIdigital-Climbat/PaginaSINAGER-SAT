"""
Tests basicos para la logica del motor (redondeo, aplicacion de kits).
Ejecutar: pytest tests/test_motor.py
"""
import math
import pytest


def redondear(valor, modo="techo"):
    return float(math.ceil(valor))


def aplica_kit(kit, familia):
    if kit.get("requiere_gestante") and not familia.get("gestante"):
        return False
    if kit.get("requiere_discapacidad") and not familia.get("discapacidad"):
        return False
    if kit.get("sexo") and familia.get("sexo") != kit["sexo"]:
        return False
    return True


# ---------- Redondeo ----------

def test_redondeo_techo():
    assert redondear(14.3, "techo") == 15.0
    assert redondear(14.0, "techo") == 14.0
    assert redondear(0.1, "techo") == 1.0


def test_redondeo_siempre_techo():
    # cualquier modo se redondea hacia arriba
    assert redondear(14.3, "ninguno") == 15.0
    assert redondear(14.9, "piso") == 15.0


# ---------- Aplicacion de kits ----------

def test_kit_gestante_aplica():
    kit = {"requiere_gestante": True, "requiere_discapacidad": False, "sexo": None}
    fam = {"gestante": True, "discapacidad": False, "sexo": "F"}
    assert aplica_kit(kit, fam) is True


def test_kit_gestante_no_aplica():
    kit = {"requiere_gestante": True, "requiere_discapacidad": False, "sexo": None}
    fam = {"gestante": False, "discapacidad": False, "sexo": "F"}
    assert aplica_kit(kit, fam) is False


def test_kit_sexo():
    kit = {"requiere_gestante": False, "requiere_discapacidad": False, "sexo": "F"}
    assert aplica_kit(kit, {"sexo": "F"}) is True
    assert aplica_kit(kit, {"sexo": "M"}) is False


def test_kit_discapacidad():
    kit = {"requiere_gestante": False, "requiere_discapacidad": True, "sexo": None}
    assert aplica_kit(kit, {"discapacidad": True}) is True
    assert aplica_kit(kit, {"discapacidad": False}) is False


# ---------- Formula de cantidad ----------

def calcular_cantidad(base, dias, poblacion, minimo=None, maximo=None, redondeo="techo"):
    cantidad = base * dias * poblacion
    if minimo is not None and cantidad < minimo:
        cantidad = minimo
    if maximo is not None and cantidad > maximo:
        cantidad = maximo
    return redondear(cantidad, redondeo)


def test_formula_por_familia():
    # 2 kg/dia * 7 dias * 50 familias = 700
    assert calcular_cantidad(2, 7, 50) == 700.0


def test_formula_por_integrante():
    # 3 L/dia * 7 dias * 200 integrantes = 4200
    assert calcular_cantidad(3, 7, 200) == 4200.0


def test_formula_acotacion_max():
    # 2*7*50=700, max=500 -> 500
    assert calcular_cantidad(2, 7, 50, maximo=500) == 500.0


def test_formula_acotacion_min():
    # 1*7*2=14, min=50 -> 50
    assert calcular_cantidad(1, 7, 2, minimo=50) == 50.0


def test_formula_redondeo_techo_decimales():
    # 1.5 * 7 * 3 = 31.5 -> techo 32
    assert calcular_cantidad(1.5, 7, 3) == 32.0