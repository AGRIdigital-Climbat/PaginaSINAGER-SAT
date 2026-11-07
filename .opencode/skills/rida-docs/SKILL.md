---
name: rida-docs
description: Use whenever making changes to the RIDA module (frontend or backend) of SINAGER-SAT. Ensures all related documentation is updated: INFORME_CONSULTORIA_RIDA.md, PROPUESTA_MOTOR_CALCULO_NECESIDADES.md, README.md, RIDA_FLUJOS.md, AYUDA_HUMANITARIA_MOTOR_CALCULO.md, and backend example files. Trigger on keywords: rid a, motor, necesidades, articulos, pdf, kits, reglas, documentacion, informe, consultoria.
---

# RIDA Documentation Maintenance Skill

Whenever you make a change to the RIDA module (frontend views/components, API services, types, backend examples, migrations, or tests), you MUST update the related documentation in the same change.

## Documents to keep in sync

| Document | Scope |
|---|---|
| `INFORME_CONSULTORIA_RIDA.md` | Informe de consultoría por producto: arquitectura, flujos, motor, PDF, administración, pendientes, diagramas. |
| `PROPUESTA_MOTOR_CALCULO_NECESIDADES.md` | Propuesta detallada del motor de necesidades y ejemplos. |
| `README.md` | Resumen general del proyecto y estructura. |
| `RIDA_FLUJOS.md` | Diagramas de flujo del módulo RIDA. |
| `AYUDA_HUMANITARIA_MOTOR_CALCULO.md` | Contrato del motor de cálculo (backend/frontend). |
| `migrations/001_motor_necesidades.sql` | Migración de BD. |
| `backend_example_motor.py` / `backend_example_kits.py` | Ejemplos FastAPI. |
| `tests/test_motor.py` | Tests de lógica del motor. |

## Checklist on every change

1. Identify which documents are affected by the change.
2. Update those documents (sections, tables, diagrams, examples, file lists).
3. If a new file is created, add it to the "Archivos clave" / anexo sections.
4. If an endpoint, type, or formula changes, update the corresponding contract in `AYUDA_HUMANITARIA_MOTOR_CALCULO.md` and the proposal md.
5. If the redondeo or any business rule changes, update tests and docs consistently.
6. Keep Mermaid diagrams in `INFORME_CONSULTORIA_RIDA.md` consistent with the actual flow.
7. Run `npm run build` (frontend) and `py_compile` (backend examples) after changes.

## Rule

Never leave documentation stale after a code change. Documentation updates are part of the definition of done for any RIDA change.