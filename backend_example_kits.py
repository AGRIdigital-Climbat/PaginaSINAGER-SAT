"""
Ejemplo CRUD FastAPI para reglas de calculo (kits).
"""
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.orm import Session

router = APIRouter(prefix="/api/v2/ayuda-humanitaria", tags=["ayuda-humanitaria"])


class ReglaCalculoDetalleIn(BaseModel):
    id_articulo: int
    cantidad_base_diaria: float
    cantidad_min: Optional[float] = None
    cantidad_max: Optional[float] = None


class ReglaCalculoIn(BaseModel):
    nombre_regla: str
    criterio_aplicacion: str
    tipo: str = "ARTICULO"
    categoria_ayuda: Optional[str] = None
    dias_duracion: Optional[int] = None
    redondeo: str = "techo"
    prioridad: int = 100
    orden: int = 1
    activo: bool = True
    requiere_gestante: bool = False
    requiere_discapacidad: bool = False
    sexo: Optional[str] = None
    rango_edad_min_dias: Optional[int] = None
    rango_edad_max_dias: Optional[int] = None
    detalles: List[ReglaCalculoDetalleIn] = []


class ReglaCalculoOut(ReglaCalculoIn):
    id_regla: int


@router.get("/reglas-calculo", response_model=List[ReglaCalculoOut])
def listar_reglas(db: Session = Depends(get_db)):
    rows = db.execute(text("SELECT * FROM regla_calculo_kit ORDER BY prioridad, orden")).mappings().all()
    return [dict(r) for r in rows]


@router.get("/reglas-calculo/{id_regla}", response_model=ReglaCalculoOut)
def obtener_regla(id_regla: int, db: Session = Depends(get_db)):
    row = db.execute(text("SELECT * FROM regla_calculo_kit WHERE id_regla = :id"), {"id": id_regla}).mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Regla no encontrada")
    return dict(row)


@router.post("/reglas-calculo", response_model=ReglaCalculoOut, status_code=201)
def crear_regla(payload: ReglaCalculoIn, db: Session = Depends(get_db)):
    # validar redondeo
    if payload.redondeo != "techo":
        payload.redondeo = "techo"
    # insertar cabecera
    res = db.execute(text("""
        INSERT INTO regla_calculo_kit (nombre_regla, criterio_aplicacion, tipo, categoria_ayuda,
            dias_duracion, redondeo, prioridad, orden, activo, requiere_gestante,
            requiere_discapacidad, sexo, rango_edad_min_dias, rango_edad_max_dias)
        VALUES (:nombre, :criterio, :tipo, :cat, :dias, :redondeo, :prio, :orden, :activo,
            :gest, :disc, :sexo, :emin, :emax)
        RETURNING id_regla
    """), {
        "nombre": payload.nombre_regla, "criterio": payload.criterio_aplicacion,
        "tipo": payload.tipo, "cat": payload.categoria_ayuda, "dias": payload.dias_duracion,
        "redondeo": payload.redondeo, "prio": payload.prioridad, "orden": payload.orden,
        "activo": payload.activo, "gest": payload.requiere_gestante,
        "disc": payload.requiere_discapacidad, "sexo": payload.sexo,
        "emin": payload.rango_edad_min_dias, "emax": payload.rango_edad_max_dias,
    })
    id_regla = res.scalar()
    # insertar detalles
    for d in payload.detalles:
        db.execute(text("""
            INSERT INTO detalle_parametro_kit (id_regla, id_articulo, cantidad_base_diaria, cantidad_min, cantidad_max)
            VALUES (:regla, :art, :base, :min, :max)
        """), {"regla": id_regla, "art": d.id_articulo, "base": d.cantidad_base_diaria,
               "min": d.cantidad_min, "max": d.cantidad_max})
    db.commit()
    payload.id_regla = id_regla  # type: ignore
    return {**payload.dict(), "id_regla": id_regla}


@router.put("/reglas-calculo/{id_regla}", response_model=ReglaCalculoOut)
def actualizar_regla(id_regla: int, payload: ReglaCalculoIn, db: Session = Depends(get_db)):
    if payload.redondeo == "piso":
        payload.redondeo = "techo"
    db.execute(text("""
        UPDATE regla_calculo_kit SET nombre_regla=:nombre, criterio_aplicacion=:criterio,
            tipo=:tipo, categoria_ayuda=:cat, dias_duracion=:dias, redondeo=:redondeo,
            prioridad=:prio, orden=:orden, activo=:activo, requiere_gestante=:gest,
            requiere_discapacidad=:disc, sexo=:sexo, rango_edad_min_dias=:emin,
            rango_edad_max_dias=:emax
        WHERE id_regla = :id
    """), {
        "id": id_regla, "nombre": payload.nombre_regla, "criterio": payload.criterio_aplicacion,
        "tipo": payload.tipo, "cat": payload.categoria_ayuda, "dias": payload.dias_duracion,
        "redondeo": payload.redondeo, "prio": payload.prioridad, "orden": payload.orden,
        "activo": payload.activo, "gest": payload.requiere_gestante,
        "disc": payload.requiere_discapacidad, "sexo": payload.sexo,
        "emin": payload.rango_edad_min_dias, "emax": payload.rango_edad_max_dias,
    })
    # reemplazar detalles
    db.execute(text("DELETE FROM detalle_parametro_kit WHERE id_regla = :id"), {"id": id_regla})
    for d in payload.detalles:
        db.execute(text("""
            INSERT INTO detalle_parametro_kit (id_regla, id_articulo, cantidad_base_diaria, cantidad_min, cantidad_max)
            VALUES (:regla, :art, :base, :min, :max)
        """), {"regla": id_regla, "art": d.id_articulo, "base": d.cantidad_base_diaria,
               "min": d.cantidad_min, "max": d.cantidad_max})
    db.commit()
    return {**payload.dict(), "id_regla": id_regla}


@router.delete("/reglas-calculo/{id_regla}", status_code=204)
def eliminar_regla(id_regla: int, db: Session = Depends(get_db)):
    db.execute(text("DELETE FROM regla_calculo_kit WHERE id_regla = :id"), {"id": id_regla})
    db.commit()
    return None


def get_db():
    raise NotImplementedError("Configurar sesion de base de datos")