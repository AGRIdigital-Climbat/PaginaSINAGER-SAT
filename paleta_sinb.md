# Paletas de color — SIN-B

Paleta por tipo de registro, definida en `src/sinb/views/RegistroView.vue` (`/sinb/registrar`).
Se reutiliza en todas las vistas relacionadas (listas, formularios, detalles, badges, gráficas)
para que cada tipo mantenga el mismo color en todo el módulo.

## 1. Paleta por opción (la de las tarjetas)

| Opción | Ruta | Color principal | Color oscuro (texto/bordes fuertes) | Fondo suave | Borde suave | Chip |
|---|---|---|---|---|---|---|
| **Aviso (24-48 h)** | `/sinb/predicciones/avisos` | `#EA580C` | `#9A3412` | `#FFF7ED` | `#FED7AA` | `Horas` |
| **Pron. de corto plazo** | `/sinb/predicciones/temporales` | `#0284C7` | `#075985` | `#F0F9FF` | `#BAE6FD` | `Días` |
| **Pron. de largo plazo** | `/sinb/predicciones/estacionales` | `#4D7C0F` | `#365314` | `#F7FEE7` | `#D9F99D` | `Temporada` |

### Para qué sirve cada uno

| Token | Uso recomendado |
|---|---|
| `color` (`--c`) | Franja/cabecera en degradado (`color → colorOsc`), número, icono, CTA al hover, series de gráfica, badge sólido (texto blanco encima). |
| `colorOsc` (`--c-osc`) | Texto de títulos y de botones sobre fondo claro, extremo oscuro del degradado, texto sobre `color` cuando se usa como fondo. |
| `suave` (`--c-suave`) | Fondos de secciones internas, chips, checks, hover suave de botones, filas alternas de tabla. |
| `borde` (`--c-borde`) | Bordes de tarjetas, separadores punteados, bordes de inputs/badges en estado activo. |

Regla de contraste:
- Sobre `color` (saturado) → texto **blanco**.
- Sobre `suave` → texto `colorOsc`.
- Fondo blanco → texto `colorOsc` para títulos, `#6B7280` para texto corrido.

## 2. Marca SIN-B (fondo claro)

| Variable / uso | Valor |
|---|---|
| Fondo de página | `#FCFDFC` |
| Verde marca (acentos, franjas, hover) | `#2ECC71` |
| Verde acento oscuro (kickers, texto de enlace) | `#15803D` |
| Verde muy oscuro (degradados, cabeceras) | `#0B3D2E` |
| Verde 50 (fondos suaves de marca) | `#F0FDF4` |
| Borde verde suave | `#BBF7D0` |

## 3. Neutrales (texto y superficies)

| Uso | Valor |
|---|---|
| Texto principal | `#111827` |
| Texto secundario | `#6B7280` |
| Texto terciario / ayudas | `#4B5563` |
| Fondo de tarjeta | `#FFFFFF` |
| Borde general | `#E5E7EB` |
| Fondo gris suave (notas, cabeceras claras) | `#F9FAFB` |

## 4. Cómo aplicarlo en otras vistas

Las tarjetas de `/sinb/registrar` definen las cuatro variables por elemento:

```html
<div class="tarjeta"
     style="--c:#EA580C; --c-osc:#9A3412; --c-suave:#FFF7ED; --c-borde:#FED7AA">
```

```css
.tarjeta {
  background: #fff;
  border: 1px solid var(--c-borde);
}
.tarjeta__titulo { color: var(--c-osc); }
.tarjeta__badge  { background: var(--c); color: #fff; }
```

Si se prefiere reutilizar en varios archivos, pueden declararse clases helper en
`src/sinb/styles/sinb.css`:

```css
.sinb-aviso    { --c:#EA580C; --c-osc:#9A3412; --c-suave:#FFF7ED; --c-borde:#FED7AA; }
.sinb-corto    { --c:#0284C7; --c-osc:#075985; --c-suave:#F0F9FF; --c-borde:#BAE6FD; }
.sinb-largo    { --c:#4D7C0F; --c-osc:#365314; --c-suave:#F7FEE7; --c-borde:#D9F99D; }
```

## 5. Vistas que deben heredar estos colores

- **Aviso** (`#EA580C`): `predicciones/AvisosView.vue`, `predicciones/AvisoFormView.vue`, badge de avisos en `PanelView.vue` y `ResumenView.vue`.
- **Corto plazo** (`#0284C7`): `predicciones/TemporalesView.vue`, `predicciones/TemporalesFormView.vue`, series/leyendas de corto plazo.
- **Largo plazo** (`#4D7C0F`): `predicciones/EstacionalesView.vue`, `predicciones/EstacionalFormView.vue`, escenarios y series de largo plazo.
