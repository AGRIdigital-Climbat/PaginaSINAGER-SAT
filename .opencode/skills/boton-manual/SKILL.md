---
name: boton-manual
description: Usar al crear o revisar el botón "Manual" que abre el modal de manual/ayuda en formularios o vistas (EDAN, RIDA, etc.). Define icono, color configurable y animación llamativa.
---

# Botón Manual (modal de ayuda)

## Cuándo usar
- Cuando una vista tiene un botón `Manual` que abre un modal/manual (ej. `ManualModal`).
- Aplica en formularios EDAN y vistas similares donde el usuario debe notar la ayuda disponible.

## Reglas
1. **Texto e icono únicos:** botón con etiqueta `Manual` e icono de libro (mismo SVG/ícono de libro en todas las vistas). No usar otros iconos para este botón.
2. **Color variable según configuración/contexto:** el color es configurable por contexto (`--manual-accent`, y opcional `--manual-accent-contrast`), pero el botón debe mantener estilo propio (no verse como un botón genérico). Fallback recomendado: azul `#2563EB` / texto blanco.
3. **Animación llamativa (obligatoria):** debe llamar la atención para invitar al clic (ej. pulso/escala suave subir-bajar). 
   - Ejemplo: `transform: scale(1)` ↔ `scale(1.06)` con sombra suave, ciclo ~1.6–2s.
   - Respetar `prefers-reduced-motion`: desactivar animación cuando el usuario lo pida.
   - En `:hover`/`:focus-visible` se puede pausar o suavizar la animación.
4. **Accesibilidad:** `type="button"`, `title`/`aria-label` claro ("Ver manual..."), foco visible.
5. **Comportamiento:** abre el modal manual (`mostrarManual = true` / `v-model`), no navega.

## Ejemplo CSS (referencia)
```css
.manual-btn{
  --manual-accent: #2563EB;
  --manual-accent-contrast: #fff;
  display:inline-flex; align-items:center; gap:8px;
  background:var(--manual-accent); color:var(--manual-accent-contrast);
  border:1px solid var(--manual-accent); font-weight:700;
  animation: manual-pulse 1.8s ease-in-out infinite;
}
.manual-btn:hover,.manual-btn:focus-visible{ animation:none; transform:translateY(-1px); }
@keyframes manual-pulse{
  0%,100%{ transform:scale(1); box-shadow:0 0 0 0 color-mix(in srgb, var(--manual-accent) 35%, transparent); }
  50%{ transform:scale(1.06); box-shadow:0 0 0 8px color-mix(in srgb, var(--manual-accent) 0%, transparent); }
}
@media (prefers-reduced-motion: reduce){ .manual-btn{ animation:none; } }
```
