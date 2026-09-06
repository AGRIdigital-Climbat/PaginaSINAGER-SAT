# Guía de Especificación de Color UI/UX

# Ecosistema Digital SINAGER

**Versión:** 1.0

**Documento Base:** Paleta de Colores SINAGER

---

# Índice

1. Introducción
2. Arquitectura de Color
3. Visor Web SINAGER
4. EDAN
5. REA
6. RIDA
7. SINB
8. Geovisor
9. Centro de Documentación
10. Recomendaciones UI/UX
11. Variables CSS
12. Variables Tailwind
13. Variables SCSS
14. Ejemplos de uso

---

# Introducción

La presente guía establece la identidad cromática oficial del Ecosistema Digital SINAGER.

La selección de colores sigue criterios de:

- Accesibilidad WCAG 2.1 AA
- Contraste mínimo 4.5:1
- Identificación visual inmediata de cada sistema
- Consistencia institucional
- Escalabilidad para nuevos módulos

Cada aplicación mantiene una identidad visual propia sin perder la relación con el ecosistema principal.

---

# Arquitectura de Color

| Sistema | Color Principal | Significado |
|----------|----------------|-------------|
| SINAGER | Azul Institucional | Plataforma principal |
| EDAN | Naranja | Evaluación de daños |
| REA | Rojo | Emergencias |
| RIDA | Azul Humanitario | Ayuda Humanitaria |
| SINB | Verde | Indicadores Naturales |
| Geovisor | Púrpura | Información Geográfica |
| Biblioteca | Teal | Documentación Técnica |

---

# 1. SINAGER (Visor Web)

## Identidad

Color institucional destinado al portal principal del ecosistema.

### Paleta

| Elemento | Color | HEX | Texto |
|-----------|------|-----|-------|
| Encabezado | Azul | #1A365D | #FFFFFF |
| Fondo | Gris Claro | #F8FAFC | #1E293B |
| Footer | Azul Oscuro | #0F172A | #94A3B8 |
| Botón Principal | Azul | #3B82F6 | #FFFFFF |

### Uso

- Navbar
- Login
- Dashboard
- Menús
- Botones globales

---

# 2. EDAN

## Identidad

Sistema de Evaluación de Daños y Análisis de Necesidades.

### Paleta

| Elemento | HEX |
|-----------|-----|
| Encabezado | #E67E22 |
| Fondo | #FFF7ED |
| Footer | #7C2D12 |
| Botón | #C24100 |

### Aplicaciones

- Formularios
- Captura en campo
- Registro de daños
- Necesidades

---

# 3. REA

## Identidad

Reporte de Eventos Adversos.

### Paleta

| Elemento | HEX |
|-----------|-----|
| Encabezado | #C0392B |
| Fondo | #FEF2F2 |
| Footer | #7F1D1D |
| Botón crítico | #991B1B |

### Uso

- Alertas
- Emergencias
- Reportes
- Captura GPS

---

# 4. RIDA

## Identidad

Registro de Intervención a Damnificados.

### Paleta

| Elemento | HEX |
|-----------|-----|
| Encabezado | #2980B9 |
| Fondo | #F0F9FF |
| Footer | #0C4A6E |
| Acción Primaria | #0284C7 |

### Uso

- Registro de beneficiarios
- Entrega de ayuda
- Listados

---

# 5. SINB

## Identidad

Sistema de Indicadores Naturales de Bolivia.

### Paleta

| Elemento | HEX |
|-----------|-----|
| Encabezado | #2ECC71 |
| Fondo | #F0FDF4 |
| Footer | #14532D |
| Acción | #15803D |

### Uso

- Bioindicadores
- Flora
- Fauna
- Fenología
- Variables climáticas

---

# 6. Geovisor

## Identidad

Módulo cartográfico.

### Paleta

| Elemento | HEX |
|-----------|-----|
| Panel | #8E44AD |
| Fondo | #FAF5FF |
| Selección | #A855F7 |

### Uso

- Mapas
- Capas
- SIG
- Herramientas

---

# 7. Biblioteca Técnica

## Identidad

Repositorio documental.

### Paleta

| Elemento | HEX |
|-----------|-----|
| Encabezado | #16A085 |
| Fondo | #F0FDFA |
| Botón | #0D9488 |

### Uso

- Manuales
- Leyes
- Normativas
- PDFs

---

# Recomendaciones UI

## Botones

Primario

- Fondo: Color Principal
- Texto: Blanco

Secundario

- Fondo Blanco
- Borde Color Principal

Deshabilitado

- #CBD5E1

---

# Variables CSS

```css
:root{

--sinager:#1A365D;
--sinager-accent:#3B82F6;

--edan:#E67E22;
--edan-accent:#C24100;

--rea:#C0392B;
--rea-accent:#991B1B;

--rida:#2980B9;
--rida-accent:#0284C7;

--sinb:#2ECC71;
--sinb-accent:#15803D;

--geo:#8E44AD;
--geo-accent:#A855F7;

--docs:#16A085;
--docs-accent:#0D9488;

}
```

---

# Variables Tailwind

```js
colors:{

sinager:'#1A365D',

edan:'#E67E22',

rea:'#C0392B',

rida:'#2980B9',

sinb:'#2ECC71',

geo:'#8E44AD',

docs:'#16A085'

}
```

---

# Variables SCSS

```scss
$sinager:#1A365D;
$edan:#E67E22;
$rea:#C0392B;
$rida:#2980B9;
$sinb:#2ECC71;
$geo:#8E44AD;
$docs:#16A085;
```

---

# Ejemplos de uso

## SINAGER

- Navbar
- Dashboard
- Menús

## EDAN

- Formularios
- Evaluaciones

## REA

- Alertas
- Emergencias

## RIDA

- Beneficiarios
- Entregas

## SINB

- Bioindicadores
- Variables Naturales

## Geovisor

- Mapas
- Capas

## Biblioteca

- Repositorio
- Normativa

---

# Observaciones

La presente guía constituye el estándar oficial de identidad visual para el Ecosistema Digital SINAGER y deberá emplearse en todos los desarrollos web, móviles y de escritorio, manteniendo la consistencia gráfica, accesibilidad y diferenciación funcional entre módulos.