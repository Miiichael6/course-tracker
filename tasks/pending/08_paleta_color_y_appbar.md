# 08 · Paleta de color de acento y botón "Agregar curso" más compacto

**Estado:** ⛔ Bloqueada (D5)
**Fase:** 7 Personalización · **Depende de:** 07 · **Doc:** pedido del usuario 2026-12-10 (paleta de colores, botón)

## Objetivo
El usuario elige el color de acento de la interfaz entre varios (hoy solo azul); se aplica al momento en toda la app, en tema claro y oscuro, y se recuerda. El botón "Agregar curso" de la barra de la biblioteca queda más pequeño.

## Pasos

### Paso 1: Paleta y su aplicación
- [ ] `src/utils/accentPalette.ts` (nuevo, lógica pura) → lista de colores de D5 con sus tres tonos (`accent`, `accent-hover`, `accent-soft`) para claro y oscuro, con buen contraste del texto blanco sobre `accent`; el azul actual de `src/styles/tokens.css` es el valor por defecto
- [ ] `src/utils/preferences.ts` → `loadAccent()` / `saveAccent()` (id desconocido o almacenamiento bloqueado → azul)
- [ ] `src/hooks/useAccentColor.ts` (nuevo) → escribe las variables CSS en `document.documentElement` y las cambia al cambiar `prefers-color-scheme`; se monta en `src/App.tsx` para que el reproductor también lo use

### Paso 2: Selector y botón
- [ ] `src/components/library/AccentPicker.tsx` (nuevo) → botón con muestra del color en la barra (`.appbar`) que abre un menú de muestras (radio group accesible, marca la activa, cierra con Escape/clic fuera vía `useDismiss`)
- [ ] `src/components/library/Library.tsx` + `src/styles/library.css` → "Agregar curso" con `button--small` (o variante compacta) y el selector a su lado

### Paso 3: Verificación
- [ ] Prueba real: elegir cada color, ver botones, anillos de progreso, pestañas y barra del reproductor con el nuevo acento en claro y oscuro; reiniciar y el color se mantiene
- [ ] Código organizado: una responsabilidad por archivo, lógica pura separada de la integración, sin duplicación ni código muerto
- [ ] `npm run build` pasa
- [ ] Commit: `feat(Interfaz): agrega paleta de color de acento y compacta el botón de agregar curso`

**Cierre de Fase 7**

## Criterios de aceptación
- [ ] Cambiar de color repinta la app sin recargar, en biblioteca y reproductor
- [ ] El color elegido se recuerda entre sesiones; el azul sigue siendo el de partida
- [ ] El texto sobre el acento se lee bien en todos los colores, en claro y oscuro
- [ ] "Agregar curso" ocupa menos espacio en la barra

## Bitácora
<!-- Resumida: 1 a 3 entradas de una línea. Solo decisiones no obvias, problemas y desviaciones. -->
- _(fecha: nota)_
