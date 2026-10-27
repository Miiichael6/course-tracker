# 02 · Base del frontend y biblioteca de cursos

**Estado:** ⬜ Pendiente
**Fase:** 2 Biblioteca · **Depende de:** 01 · **Doc:** §1.1, §2

## Objetivo
La app arranca con una biblioteca propia (sin la pantalla de ejemplo de Tauri) donde se agregan cursos por diálogo o arrastrando una carpeta, y se ve el progreso de cada uno.

## Pasos

### Paso 1: Capa de datos del frontend
- [ ] `src/types.ts`: tipos `Course`, `Section`, `Lecture`, `Resource`, `Subtitle`, `Progress`, `LibraryItem` (espejo de los structs Rust)
- [ ] `src/api.ts`: un wrapper tipado por comando + `fileUrl(path)` que codifica cada segmento para el asset protocol (las rutas relativas de los html siguen funcionando)
- [ ] `src/utils/format.ts`: `formatDuration`, `formatBytes`, `percent`

### Paso 2: Shell de la app
- [ ] `src/App.tsx`: vista biblioteca o curso, abrir curso, errores; quitar la plantilla de ejemplo (`App.css`, `assets/`, `greet`) e `index.html` con título "Mi Udemy"
- [ ] `src/hooks/useFolderDrop.ts`: drag & drop de carpeta con `onDragDropEvent` y capa visual al arrastrar (§1.1)

### Paso 3: Biblioteca
- [ ] `src/components/library/Library.tsx` y `CourseCard.tsx`: botón "Agregar curso" (diálogo de carpeta), tarjetas con progreso, "Continuar", quitar con confirmación `ask`, aviso si la carpeta no existe, estado vacío (§2.1, §2.2)
- [ ] `src/styles/`: variables de color y estilos base (tema claro estilo Udemy)

### Paso 4: Verificación
- [ ] Prueba real: `npm run tauri dev`, agregar una carpeta de curso por diálogo y por arrastre; aparece en la biblioteca y se mantiene al reiniciar
- [ ] Código organizado: una responsabilidad por archivo, lógica pura separada de la integración, sin duplicación ni código muerto
- [ ] `npm run build` (tsc + vite) pasa
- [ ] Commit: `feat(ui): biblioteca de cursos`

## Criterios de aceptación
- [ ] Ya no se ve la pantalla de ejemplo de Tauri
- [ ] Un curso agregado aparece con su número de clases y progreso, también tras reiniciar la app
- [ ] Quitar un curso pide confirmación y lo saca de la lista

## Bitácora
<!-- Resumida: 1 a 3 entradas de una línea. Solo decisiones no obvias, problemas y desviaciones. -->
- _(fecha: nota)_
