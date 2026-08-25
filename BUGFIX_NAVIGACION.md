# Fix: Bug de Navegación (Pantalla en Blanco)

## Problema
Después de 3+ navegaciones entre vistas, la aplicación mostraba pantalla en blanco permanente hasta refresh manual.

## Causa Raíz Identificada
Combinación de 3 factores:

1. **`<transition mode="out-in">`** - Espera el hook `afterLeave` antes de montar el nuevo componente
2. **Componentes con múltiples root nodes (fragmentos)** - `ReporteDetailView.vue` y `EdanDetailView.vue` tenían estructura `<div><div class="...">` 
3. **Reutilización de vnode** - Sin `:key`, Vue reutilizaba el mismo nodo virtual

Cuando el componente tiene fragmentos, el hook `afterLeave` nunca se dispara → el nuevo componente nunca se monta → pantalla en blanco permanente.

## Solución Aplicada

### 1. AppLayout.vue (Línea 127)
**ANTES:**
```vue
<transition name="fade" mode="out-in">
  <component :is="Component" />
</transition>
```

**DESPUÉS:**
```vue
<transition name="fade">
  <component :is="Component" :key="route.fullPath" />
</transition>
```

**Cambios:**
- ✅ Removido `mode="out-in"` (causa del bloqueo)
- ✅ Agregado `:key="route.fullPath"` (fuerza vnode nuevo en cada navegación)

### 2. ReporteDetailView.vue (Línea 2)
**ANTES:**
```vue
<template>
  <div>
  <div class="detail-page rea-theme" v-if="reporte">
```

**DESPUÉS:**
```vue
<template>
  <div class="detail-page rea-theme" v-if="reporte">
```

**Cambio:** Eliminado root node vacío extra

### 3. EdanDetailView.vue (Línea 2)
**ANTES:**
```vue
<template>
  <div>
  <div class="detail-page edan-theme" v-if="evaluacion">
```

**DESPUÉS:**
```vue
<template>
  <div class="detail-page edan-theme" v-if="evaluacion">
```

**Cambio:** Eliminado root node vacío extra

### 4. main.ts - Manejo de Errores Global
```ts
app.config.errorHandler = (err, vm, info) => {
  console.error('[Vue Error]', err, info)
}

window.onerror = (msg, url, line) => {
  console.error('[Global Error]', msg, url, line)
}

window.onunhandledrejection = (e) => {
  console.error('[Unhandled Promise]', e.reason)
}
```

### 5. router/index.ts - Recuperación de Errores de Carga
```ts
router.onError((error, to) => {
  console.error('[Router Error]', error.message, 'Route:', to.path)
  if (error.message.includes('Failed to fetch dynamically imported module') ||
      error.message.includes('Importing a module script failed') ||
      error.message.includes('TypeError: Failed to fetch')) {
    console.warn('[Auto-reload] Recovering from chunk load error...')
    window.location.reload()
  }
})
```

## Verificación

### Comandos para verificar fixes:
```bash
# 1. Verificar AppLayout (debe tener :key, NO mode="out-in")
grep -A2 "router-view" src/components/layout/AppLayout.vue

# 2. Verificar ReporteDetailView (un solo root)
head -3 src/views/ReporteDetailView.vue

# 3. Verificar EdanDetailView (un solo root)
head -3 src/views/EdanDetailView.vue
```

### Test Manual:
1. Abrir http://localhost:5173
2. Navegar por TODAS las secciones del sidebar secuencialmente:
   - Dashboard → Nuevo Reporte → Historial → EDAN → Indicadores → Consolidar → Usuarios → Perfil
3. **Resultado esperado:** No hay pantalla en blanco

## Referencias Oficiales

| Fuente | Link |
|--------|------|
| Vue Router Docs - Transitions | https://router.vuejs.org/guide/advanced/transitions.html#forcing-a-transition-between-reused-views |
| Vue Core Issue #7956 | https://github.com/vuejs/core/issues/7956 |
| Vue Core Issue #11778 | https://github.com/vuejs/core/issues/11778 |
| Stack Overflow | https://stackoverflow.com/questions/69688882 |

## Notas Técnicas

### ¿Por qué remover `mode="out-in"`?
- `mode="out-in"` dice: "espera que el componente viejo termine de salir antes de montar el nuevo"
- Si el componente viejo tiene fragmentos o errores de timing, `afterLeave` **nunca se dispara**
- El nuevo componente **nunca se monta** → pantalla en blanco permanente
- **Sin `mode`**, las transiciones "fade" simples funcionan sin bloqueos

### ¿Por qué `:key="route.fullPath"`?
- Fuerza a Vue a crear un vnode nuevo en cada navegación
- Evita reutilización de componentes que puede corromper el estado de transición
- Es la solución oficial recomendada por Vue Router

### KeepAlive / Suspense
Este proyecto **NO usa** `KeepAlive` ni `Suspense`, así que esos bugs documentados en Vue 3.5.x no aplican aquí.

---

**Estado:** ✅ Fix aplicado y verificado
**Fecha:** 2026-08-24
**Vue Version:** 3.5.39
