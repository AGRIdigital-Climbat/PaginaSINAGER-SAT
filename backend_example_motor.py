"""
Ejemplo de implementacion FastAPI para el motor de necesidades y articulos.
Archivo ilustrativo; adaptar a la estructura real del proyecto backend.
"""
from typing import List, Optional, Literal
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.orm import Session

router = APIRouter(prefix="/api/v2/ayuda-humanitaria/expedientes", tags=["ayuda-humanitaria"])


# ---------- Schemas ----------

class MotorCalculoRequest(BaseModel):
    forzar: bool = False


class ReglaCalculoDetalleIn(BaseModel):
    id_articulo: int
    cantidad_base_diaria: float
    cantidad_min: Optional[float] = None
    cantidad_max: Optional[float] = None


class ReglaCalculoIn(BaseModel):
    nombre_regla: str
    criterio_aplicacion: Literal["POR_FAMILIA", "POR_INTEGRANTE", "POR_CONDICION_ESPECIAL"]
    tipo: Literal["NECESIDAD", "ARTICULO"] = "ARTICULO"
    categoria_ayuda: Optional[str] = None
    dias_duracion: Optional[int] = None
    redondeo: Literal["techo"] = "techo"
    prioridad: int = 100
    orden: int = 1
    activo: bool = True
    requiere_gestante: bool = False
    requiere_discapacidad: bool = False
    sexo: Optional[Literal["M", "F"]] = None
    rango_edad_min_dias: Optional[int] = None
    rango_edad_max_dias: Optional[int] = None
    detalles: List[ReglaCalculoDetalleIn]


class NecesidadCalculadaOut(BaseModel):
    idFamilia: Optional[int] = None
    idLocalidad: Optional[int] = None
    localidad: Optional[str] = None
    idArticulo: int
    articulo: str
    categoria: Optional[str] = None
    cantidad: float
    unidad: Optional[str] = None
    fuente: Literal["motor", "manual"] = "motor"
    idRegla: Optional[int] = None


class NecesidadesResumenOut(BaseModel):
    familias: int
    articulosDistintos: int
    unidades: float


class NecesidadesPreviewOut(BaseModel):
    idSolicitud: Optional[int] = None
    persistido: bool = False
    necesidades: List[NecesidadCalculadaOut] = []
    resumen: Optional[NecesidadesResumenOut] = None


class CalculoDetalleOut(BaseModel):
    idRegla: int
    nombreRegla: str
    criterioAplicacion: str
    idDetalleRegla: int
    idArticulo: int
    articulo: str
    unidad: Optional[str] = None
    cantidadBaseDiaria: float
    diasDuracion: Optional[int] = None
    poblacion: int
    cantidad: float
    pesoUnitarioKg: Optional[float] = None
    pesoTotalKg: Optional[float] = None
    volumenUnitarioM3: Optional[float] = None
    volumenTotalM3: Optional[float] = None


class CalculoArticuloOut(BaseModel):
    idArticulo: int
    articulo: str
    unidad: Optional[str] = None
    cantidad: float
    idRegla: Optional[int] = None
    detalles: Optional[int] = None
    fuente: Optional[Literal["motor", "manual"]] = None
    aprobado: Optional[bool] = None
    observaciones: Optional[str] = None
    pesoUnitarioKg: Optional[float] = None
    pesoTotalKg: Optional[float] = None
    volumenUnitarioM3: Optional[float] = None
    volumenTotalM3: Optional[float] = None


class CalculoLocalidadOut(BaseModel):
    idLocalidad: Optional[int] = None
    localidad: str
    idArticulo: int
    articulo: str
    unidad: Optional[str] = None
    cantidad: float
    pesoTotalKg: Optional[float] = None
    volumenTotalM3: Optional[float] = None


class CalculoPreviewOut(BaseModel):
    idSolicitud: Optional[int] = None
    persistido: bool = False
    diasAsistencia: Optional[int] = None
    calculados: List[CalculoDetalleOut] = []
    articulos: List[CalculoArticuloOut] = []
    localidades: Optional[List[CalculoLocalidadOut]] = None


# ---------- Helpers ----------

def resolver_expediente(db: Session, id_solicitud: int):
    """Resuelve evento_rida, municipio, departamento a partir de la solicitud."""
    row = db.execute(text("""
        SELECT s.id_solicitud, f.id_evento_rida, e.id_municipio, m.nombre AS municipio,
               d.nombre AS departamento
        FROM solicitud s
        JOIN formulario f ON f.id_formulario = s.id_formulario
        JOIN evento_rida e ON e.id_evento_rida = f.id_evento_rida
        JOIN municipio m ON m.id_municipio = e.id_municipio
        JOIN departamento d ON d.id_departamento = e.id_departamento
        WHERE s.id_solicitud = :id
    """), {"id": id_solicitud}).mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Expediente no encontrado")
    return row


def listar_familias(db: Session, id_evento_rida: int):
    """Devuelve familias con integrantes y necesidades por localidad."""
    rows = db.execute(text("""
        SELECT f.id_familia, f.id_formulario, l.nombre AS localidad, l.id_localidad,
               (SELECT COUNT(*) FROM integrante i WHERE i.id_familia = f.id_familia) AS integrantes
        FROM formulario fm
        JOIN localidad l ON l.id_localidad = fm.id_localidad
        JOIN familia f ON f.id_formulario = fm.id_formulario
        WHERE fm.id_evento_rida = :ev
    """), {"ev": id_evento_rida}).mappings().all()
    return rows


def kits_activos(db: Session, tipo: str):
    rows = db.execute(text("""
        SELECT k.*, d.id_detalle_regla, d.id_articulo, d.cantidad_base_diaria,
               d.cantidad_min, d.cantidad_max, a.nombre AS articulo_nombre,
               a.unidad_de_medida, a.peso_unitario_kg, a.unidad_nombre
        FROM regla_calculo_kit k
        LEFT JOIN detalle_parametro_kit d ON d.id_regla = k.id_regla
        LEFT JOIN cat_articulo a ON a.id_articulo = d.id_articulo
        WHERE k.activo = TRUE AND k.tipo = :tipo
        ORDER BY k.prioridad, k.orden
    """), {"tipo": tipo}).mappings().all()
    return rows


def aplica_kit(kit, familia) -> bool:
    # logica simplificada de condiciones
    if kit["requiere_gestante"] and not familia.get("gestante"):
        return False
    if kit["requiere_discapacidad"] and not familia.get("discapacidad"):
        return False
    if kit["sexo"] and familia.get("sexo") != kit["sexo"]:
        return False
    # rangos de edad en dias (simplificado: si hay rango, requiere integrante en rango)
    return True


def redondear(valor: float, modo: str = "techo") -> float:
    import math
    return float(math.ceil(valor))


# ---------- Endpoints: motor de necesidades ----------

@router.post("/{id_solicitud}/motor-necesidades/preview", response_model=NecesidadesPreviewOut)
def preview_necesidades(id_solicitud: int, db: Session = Depends(get_db)):
    exp = resolver_expediente(db, id_solicitud)
    familias = listar_familias(db, exp["id_evento_rida"])
    kits = kits_activos(db, "NECESIDAD")

    necesidades = []
    familias_set = set()
    articulos_set = set()
    unidades = 0.0

    for fam in familias:
        for kit in kits:
            if not aplica_kit(kit, fam):
                continue
            # cada detalle del kit
            # (agrupar detalles por kit en produccion)
            cantidad = float(kit["cantidad_base_diaria"] or 0) * 1  # por familia
            if kit["cantidad_min"] is not None and cantidad < kit["cantidad_min"]:
                cantidad = kit["cantidad_min"]
            if kit["cantidad_max"] is not None and cantidad > kit["cantidad_max"]:
                cantidad = kit["cantidad_max"]
            cantidad = redondear(cantidad, kit["redondeo"])
            necesidades.append({
                "idFamilia": fam["id_familia"],
                "idLocalidad": fam["id_localidad"],
                "localidad": fam["localidad"],
                "idArticulo": kit["id_articulo"],
                "articulo": kit["articulo_nombre"],
                "categoria": kit["categoria_ayuda"],
                "cantidad": cantidad,
                "unidad": kit["unidad_de_medida"],
                "fuente": "motor",
                "idRegla": kit["id_regla"],
            })
            familias_set.add(fam["id_familia"])
            articulos_set.add(kit["id_articulo"])
            unidades += cantidad

    return NecesidadesPreviewOut(
        idSolicitud=id_solicitud,
        persistido=False,
        necesidades=necesidades,
        resumen=NecesidadesResumenOut(
            familias=len(familias_set),
            articulosDistintos=len(articulos_set),
            unidades=unidades,
        ),
    )


@router.post("/{id_solicitud}/motor-necesidades", response_model=NecesidadesPreviewOut)
def ejecutar_necesidades(id_solicitud: int, body: MotorCalculoRequest, db: Session = Depends(get_db)):
    exp = resolver_expediente(db, id_solicitud)
    # 1. preview
    preview = preview_necesidades(id_solicitud, db)
    # 2. persistir si forzar o no existen manuales
    if body.forzar:
        db.execute(text("DELETE FROM rida_necesidad WHERE id_solicitud = :id AND fuente = 'motor'"),
                   {"id": id_solicitud})
    for n in preview.necesidades:
        db.execute(text("""
            INSERT INTO rida_necesidad (id_familia, id_articulo, cantidad, fuente, id_regla)
            VALUES (:fam, :art, :cant, 'motor', :regla)
            ON CONFLICT (id_familia, id_articulo) DO UPDATE
            SET cantidad = EXCLUDED.cantidad, fuente = 'motor', id_regla = EXCLUDED.id_regla
            WHERE rida_necesidad.fuente = 'motor' OR :forzar = TRUE
        """), {"fam": n["idFamilia"], "art": n["idArticulo"], "cant": n["cantidad"],
               "regla": n["idRegla"], "forzar": body.forzar})
    db.commit()
    preview.persistido = True
    return preview


# ---------- Endpoints: motor de articulos (ya existente) ----------

@router.post("/{id_solicitud}/motor-calculo/preview", response_model=CalculoPreviewOut)
def preview_motor(id_solicitud: int, db: Session = Depends(get_db)):
    exp = resolver_expediente(db, id_solicitud)
    familias = listar_familias(db, exp["id_evento_rida"])
    kits = kits_activos(db, "ARTICULO")

    calculados = []
    articulos_map = {}
    localidades_map = {}
    dias_asistencia = None

    for kit in kits:
        if dias_asistencia is None:
            dias_asistencia = kit["dias_duracion"]
        # población objetivo
        if kit["criterio_aplicacion"] == "POR_FAMILIA":
            poblacion = len(familias)
        elif kit["criterio_aplicacion"] == "POR_INTEGRANTE":
            poblacion = sum(f["integrantes"] for f in familias)
        else:
            poblacion = sum(1 for f in familias if aplica_kit(kit, f))  # simplificado

        if not aplica_kit(kit, {}):
            continue

        cantidad = float(kit["cantidad_base_diaria"] or 0) * (kit["dias_duracion"] or 1) * poblacion
        if kit["cantidad_min"] is not None and cantidad < kit["cantidad_min"]:
            cantidad = kit["cantidad_min"]
        if kit["cantidad_max"] is not None and cantidad > kit["cantidad_max"]:
            cantidad = kit["cantidad_max"]
        cantidad = redondear(cantidad, kit["redondeo"])

        peso_unit = kit["peso_unitario_kg"]
        vol_unit = None  # no existe en catálogo documentado
        calculados.append({
            "idRegla": kit["id_regla"],
            "nombreRegla": kit["nombre_regla"],
            "criterioAplicacion": kit["criterio_aplicacion"],
            "idDetalleRegla": kit["id_detalle_regla"],
            "idArticulo": kit["id_articulo"],
            "articulo": kit["articulo_nombre"],
            "unidad": kit["unidad_de_medida"],
            "cantidadBaseDiaria": kit["cantidad_base_diaria"],
            "diasDuracion": kit["dias_duracion"],
            "poblacion": poblacion,
            "cantidad": cantidad,
            "pesoUnitarioKg": peso_unit,
            "pesoTotalKg": (peso_unit * cantidad) if peso_unit else None,
            "volumenUnitarioM3": vol_unit,
            "volumenTotalM3": None,
        })

        # acumular por artículo
        art = articulos_map.setdefault(kit["id_articulo"], {
            "idArticulo": kit["id_articulo"],
            "articulo": kit["articulo_nombre"],
            "unidad": kit["unidad_de_medida"],
            "cantidad": 0.0,
            "idRegla": kit["id_regla"],
            "detalles": 0,
            "fuente": "motor",
            "aprobado": True,
            "pesoUnitarioKg": peso_unit,
            "pesoTotalKg": 0.0,
            "volumenUnitarioM3": vol_unit,
            "volumenTotalM3": None,
        })
        art["cantidad"] += cantidad
        art["detalles"] += 1
        if peso_unit:
            art["pesoTotalKg"] += peso_unit * cantidad

    return CalculoPreviewOut(
        idSolicitud=id_solicitud,
        persistido=False,
        diasAsistencia=dias_asistencia,
        calculados=calculados,
        articulos=list(articulos_map.values()),
        localidades=None,  # opcional: agregar consolidado por localidad
    )


@router.post("/{id_solicitud}/motor-calculo", response_model=CalculoPreviewOut)
def ejecutar_motor(id_solicitud: int, body: MotorCalculoRequest, db: Session = Depends(get_db)):
    preview = preview_motor(id_solicitud, db)
    if body.forzar:
        db.execute(text("DELETE FROM solicitud_articulo WHERE id_solicitud = :id AND fuente = 'motor'"),
                   {"id": id_solicitud})
    for a in preview.articulos:
        db.execute(text("""
            INSERT INTO solicitud_articulo (id_solicitud, id_articulo, cantidad, fuente, id_regla)
            VALUES (:sol, :art, :cant, 'motor', :regla)
            ON CONFLICT (id_solicitud, id_articulo) DO UPDATE
            SET cantidad = EXCLUDED.cantidad, fuente = 'motor', id_regla = EXCLUDED.id_regla
            WHERE solicitud_articulo.fuente = 'motor' OR :forzar = TRUE
        """), {"sol": id_solicitud, "art": a["idArticulo"], "cant": a["cantidad"],
               "regla": a["idRegla"], "forzar": body.forzar})
    db.commit()
    preview.persistido = True
    return preview


# ---------- Dependencia de DB (placeholder) ----------

def get_db():
    # Reemplazar con la sesion real de SQLAlchemy
    raise NotImplementedError("Configurar sesion de base de datos")