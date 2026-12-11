# 08 · Paleta de color de acento y botón "Agregar curso" más compacto

**Estado:** ✅ Terminada
**Fase:** 7 Personalización · **Depende de:** 07 · **Doc:** pedido del usuario 2026-12-10 (paleta de colores, botón)

## Objetivo
El usuario elige el color de acento de la interfaz entre varios (hoy solo azul); se aplica al momento en toda la app, en tema claro y oscuro, y se recuerda. El botón "Agregar curso" de la barra de la biblioteca queda más pequeño.

## Pasos

### Paso 1: Paleta y su aplicación
- [x] `src/utils/accentPalette.ts` (nuevo, lógica pura) → lista de colores de D5 con sus tres tonos (`accent`, `accent-hover`, `accent-soft`) para claro y oscuro, con buen contraste del texto blanco sobre `accent`; el azul actual de `src/styles/tokens.css` es el valor por defecto
- [x] `src/utils/preferences.ts` → `loadAccent()` / `saveAccent()` (id desconocido o almacenamiento bloqueado → azul)
- [x] `src/hooks/useAccentColor.ts` (nuevo) → escribe las variables CSS en `document.documentElement` y las cambia al cambiar `prefers-color-scheme`; se monta en `src/App.tsx` para que el reproductor también lo use

### Paso 2: Selector y botón
- [x] `src/components/library/AccentPicker.tsx` (nuevo) → botón con muestra del color en la barra (`.appbar`) que abre un menú de muestras (radio group accesible, marca la activa, cierra con Escape/clic fuera vía `useDismiss`)
- [x] `src/components/library/Library.tsx` + `src/styles/library.css` → "Agregar curso" con `button--small` (o variante compacta) y el selector a su lado

### Paso 3: Verificación
- [x] Prueba real: elegir cada color, ver botones, anillos de progreso, pestañas y barra del reproductor con el nuevo acento en claro y oscuro; reiniciar y el color se mantiene
- [x] Código organizado: una responsabilidad por archivo, lógica pura separada de la integración, sin duplicación ni código muerto
- [x] `npm run build` pasa
- [x] Commit: `feat(Interfaz): agrega paleta de color de acento y compacta el botón de agregar curso` (911bc05)

**Cierre de Fase 7**

## Criterios de aceptación
- [x] Cambiar de color repinta la app sin recargar, en biblioteca y reproductor
- [x] El color elegido se recuerda entre sesiones; el azul sigue siendo el de partida
- [x] El texto sobre el acento se lee bien en todos los colores, en claro y oscuro
- [x] "Agregar curso" ocupa menos espacio en la barra

## Bitácora
<!-- Resumida: 1 a 3 entradas de una línea. Solo decisiones no obvias, problemas y desviaciones. -->
- 2026-12-10: D5 → 6 colores, selector solo en la biblioteca. Contraste del blanco medido: claro ≥4.8, oscuro ≥3.5 (acento) y ≥3.25 (hover), nunca por debajo del azul oscuro original (3.23).
- 2026-12-10: El hook pisa `--accent*` inline en `<html>`; tokens.css sigue siendo el azul de partida antes de que cargue JS. Las muestras del menú enseñan el tono del esquema activo.
- 2026-12-10: Probado en navegador con Tauri simulado (elegir color, recargar, claro/oscuro en vivo). Falta la prueba real en la app: reproductor con el nuevo acento y reinicio.
- 2026-12-10: El usuario dio por buena la prueba real en la app y pidió cerrar la tarea tras el merge a `main`.
