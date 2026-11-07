-- Migracion: motor de necesidades + ajustes de kits y redondeo
-- Base de datos: PostgreSQL
-- Fecha: 2026-11-03

BEGIN;

-- 1. Extender regla_calculo_kit con tipo y categoria_ayuda
ALTER TABLE regla_calculo_kit
    ADD COLUMN IF NOT EXISTS tipo VARCHAR(20) NOT NULL DEFAULT 'ARTICULO';

ALTER TABLE regla_calculo_kit
    ADD CONSTRAINT chk_regla_tipo
    CHECK (tipo IN ('NECESIDAD', 'ARTICULO'));

ALTER TABLE regla_calculo_kit
    ADD COLUMN IF NOT EXISTS categoria_ayuda VARCHAR(80) NULL;

-- 2. Añadir fuente e id_regla a rida_necesidad
ALTER TABLE rida_necesidad
    ADD COLUMN IF NOT EXISTS fuente VARCHAR(10) NOT NULL DEFAULT 'manual';

ALTER TABLE rida_necesidad
    ADD CONSTRAINT chk_rida_necesidad_fuente
    CHECK (fuente IN ('motor', 'manual'));

ALTER TABLE rida_necesidad
    ADD COLUMN IF NOT EXISTS id_regla BIGINT NULL
    REFERENCES regla_calculo_kit(id_regla) ON DELETE SET NULL;

-- 3. Asegurar fuente en solicitud_articulo (ya existente; idempotente)
ALTER TABLE solicitud_articulo
    ADD COLUMN IF NOT EXISTS fuente VARCHAR(10) NOT NULL DEFAULT 'manual';

ALTER TABLE solicitud_articulo
    ADD CONSTRAINT chk_solicitud_articulo_fuente
    CHECK (fuente IN ('motor', 'manual'));

ALTER TABLE solicitud_articulo
    ADD COLUMN IF NOT EXISTS id_regla BIGINT NULL
    REFERENCES regla_calculo_kit(id_regla) ON DELETE SET NULL;

-- 4. Eliminar 'piso' del enum de redondeo (recrear constraint)
-- (Si redondeo es VARCHAR con CHECK, recrear)
ALTER TABLE regla_calculo_kit
    DROP CONSTRAINT IF EXISTS chk_regla_redondeo;

ALTER TABLE regla_calculo_kit
    ADD CONSTRAINT chk_regla_redondeo
    CHECK (redondeo = 'techo');

-- 5. Catálogo de estados RIDA (ya existente; semilla idempotente)
INSERT INTO cat_estado_rida (codigo, nombre, tono, orden, activo)
VALUES
    ('EN_APROBACION', 'En aprobación', 'warning', 1, 1),
    ('APROBADA', 'Aprobada', 'info', 2, 1),
    ('AUTORIZADA', 'Autorizada', 'success', 3, 1),
    ('EN_PREPARACION', 'En preparación', 'warning', 4, 1),
    ('DESPACHADA', 'Despachada', 'info', 5, 1),
    ('ENTREGADA', 'Entregada', 'success', 6, 1),
    ('CERRADA', 'Cerrada', 'neutral', 7, 1),
    ('OBSERVADA', 'Observada', 'warning', 8, 1),
    ('RECHAZADA', 'Rechazada', 'danger', 9, 1)
ON CONFLICT (codigo) DO NOTHING;

-- 6. Índices de soporte
CREATE INDEX IF NOT EXISTS idx_rida_necesidad_fuente ON rida_necesidad(fuente);
CREATE INDEX IF NOT EXISTS idx_rida_necesidad_regla ON rida_necesidad(id_regla);
CREATE INDEX IF NOT EXISTS idx_solicitud_articulo_fuente ON solicitud_articulo(fuente);
CREATE INDEX IF NOT EXISTS idx_regla_tipo ON regla_calculo_kit(tipo);

COMMIT;