# 02 · Base del frontend y biblioteca de cursos

**Estado:** ✅ Terminada
**Fase:** 2 Biblioteca · **Depende de:** 01 · **Doc:** §1.1, §2

## Objetivo
La app arranca con una biblioteca propia (sin la pantalla de ejemplo de Tauri) donde se agregan cursos por diálogo o arrastrando una carpeta, y se ve el progreso de cada uno.

## Pasos

### Paso 1: Capa de datos del frontend
- [x] `src/types.ts`: tipos `Course`, `Section`, `Lecture`, `Resource`, `Subtitle`, `Progress`, `LibraryItem` (espejo de los structs Rust)
- [x] `src/api.ts`: un wrapper tipado por comando + `fileUrl(path)` que codifica cada segmento para el asset protocol (las rutas relativas de los html siguen funcionando)
- [x] `src/utils/format.ts`: `formatClock`, `formatLength`, `formatBytes`, `percent`, `formatRelative`

### Paso 2: Shell de la app
- [x] `src/App.tsx`: vista biblioteca o curso, abrir curso, errores; quitar la plantilla de ejemplo (`App.css`, `assets/`, `greet`) e `index.html` con título "Mi Udemy"
- [x] `src/components/player/CourseScreen.tsx`: vista provisional del curso (secciones y clases) hasta que la tarea 03 traiga el reproductor
- [x] `src/hooks/useFolderDrop.ts`: drag & drop de carpeta con `onDragDropEvent` y capa visual al arrastrar (§1.1)

### Paso 3: Biblioteca
- [x] `src/components/library/Library.tsx` y `CourseCard.tsx`: botón "Agregar curso" (diálogo de carpeta), tarjetas con progreso, "Continuar", quitar con confirmación `ask`, aviso si la carpeta no existe, estado vacío (§2.1, §2.2)
- [x] `src/styles/`: `tokens.css`, `base.css`, `library.css`, `player.css` (tema claro estilo Udemy)

### Paso 4: Verificación
- [x] Prueba real: `npm run tauri dev`, agregar una carpeta de curso por diálogo y por arrastre; aparece en la biblioteca y se mantiene al reiniciar
- [x] Código organizado: una responsabilidad por archivo, lógica pura separada de la integración, sin duplicación ni código muerto
- [x] `npm run build` (tsc + vite) pasa
- [x] Commit: `feat(ui): biblioteca de cursos`

## Criterios de aceptación
- [x] Ya no se ve la pantalla de ejemplo de Tauri
- [x] Un curso agregado aparece con su número de clases y progreso, también tras reiniciar la app
- [x] Quitar un curso pide confirmación y lo saca de la lista

## Bitácora
<!-- Resumida: 1 a 3 entradas de una línea. Solo decisiones no obvias, problemas y desviaciones. -->
- 2026-10-26: No pude arrancar mi propia instancia: el usuario ya tenía `tauri dev` en el puerto 1420; la prueba real queda en su ventana (recarga en caliente). Curso de ejemplo con mp4, srt, html, md, js y zip generado con ffmpeg en el scratchpad.
- 2026-10-26: Prueba real confirmada por el usuario en su ventana; cerrada.
