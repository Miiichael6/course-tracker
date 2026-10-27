# 05 · Pestañas: resumen, recursos y notas

**Estado:** ✅ Terminada
**Fase:** 5 Pestañas · **Depende de:** 03 · **Doc:** §5

## Objetivo
Bajo el visor hay pestañas Resumen, Recursos y Notas, como en Udemy, para ver los archivos del curso y tomar apuntes por clase.

## Pasos

### Paso 1: Contenedor y resumen
- [x] `src/components/tabs/LectureTabs.tsx`: pestañas con la elegida recordada
- [x] `src/components/tabs/OverviewTab.tsx`: clases, secciones, duración total conocida, % completado; sección y archivo de la clase actual con "Mostrar en carpeta" (§5.1)
- [x] Temario (petición del usuario): dona de % en cada sección (clases completadas) y en cada clase (parte vista), que sustituye al checkbox y marca/desmarca al pulsarla (`ProgressRing.tsx`, `watchedFraction`)
- [x] Subtítulos movibles (petición del usuario): arrastrar para colocarlos, doble clic para volver abajo; posición recordada (`SubtitleOverlay.tsx`, `useActiveCues`, `subtitlePosition.ts`)
- [x] Miniatura de cada video en el temario (petición del usuario): fotograma capturado en segundo plano y cacheado en IndexedDB (`useThumbnails`, `thumbnails/`, `utils/thumbnail.ts`)
- [x] Portada del curso en la biblioteca (petición del usuario): fotograma de un video del curso, o una imagen elegida por el usuario desde el botón de la portada (`cover.rs`, `set_course_cover`, `useCourseCover`, `CoverMenu`)

### Paso 2: Recursos
- [x] `src/components/tabs/ResourcesTab.tsx`: recursos de la clase y de la sección, con nombre, tamaño, "Abrir" y "Mostrar en carpeta"; también accesibles desde un botón "Recursos" en la fila del temario (§5.2)
- [x] `src/components/viewer/ResourcePreview.tsx` + `src/utils/fileKinds.ts` (lógica pura: qué extensión se previsualiza y cómo): imagen, código/texto, pdf en un modal; el resto se abre con el sistema

### Paso 3: Notas
- [x] `src/components/tabs/NotesTab.tsx`: textarea de la clase actual guardada en `Progress.notes` y lista de todas las notas del curso con salto a su clase (§5.3)

### Paso 4: Verificación
- [x] Prueba real: previsualizar un `.js` y una imagen, abrir un `.zip` con el sistema, escribir una nota, reiniciar y comprobar que sigue (confirmada por el usuario)
- [x] Código organizado: una responsabilidad por archivo, lógica pura separada de la integración, sin duplicación ni código muerto
- [x] `npm run build` pasa
- [x] Commit: `feat(player): pestañas de resumen, recursos y notas`

## Criterios de aceptación
- [x] Los recursos con el mismo número que la clase aparecen en ella
- [x] Las notas sobreviven a un reinicio y la lista lleva a su clase

## Bitácora
<!-- Resumida: 1 a 3 entradas de una línea. Solo decisiones no obvias, problemas y desviaciones. -->
- 2026-10-26: "Abrir" previsualiza lo que `fileKinds.previewKind` reconoce y lo demás va a `open_external`; el botón del temario es un desplegable con los recursos de la clase (no cambia de clase). Pdf nunca llega como recurso (el escáner lo trata como clase) pero se mantiene en `fileKinds`.
- 2026-10-26: Carga de texto extraída de `TextViewer` a `useTextDocument` + `TextFrame` para reutilizarla en la vista previa; acciones de archivo y su error en `useFileActions`. Notas vacías se borran de `Progress.notes` (`withNote`).
- 2026-10-26: La posición de reproducción re-renderiza cada 5 s vistos (`POSITION_RENDER_STEP_S`) para que la dona de la clase en curso avance sin re-render por `timeupdate`.
- 2026-10-26: Lógica pura (fileKinds, courseStats, notas, pestaña recordada) comprobada con script node ad hoc. Sin test Rust del reparto de recursos para no reiniciar el `tauri dev` del usuario; se comprueba en la prueba manual.
- 2026-10-26: Los subtítulos los pinta la app (cues del track en modo "showing", contenedor nativo oculto por CSS) porque los nativos no se pueden arrastrar. Miniaturas: el asset protocol manda CORS, así que el canvas se puede leer; se capturan de una en una al 10 % del video (1–60 s).
- 2026-10-26: App renombrada a pirate-course-tracker (paquete, crate, títulos, claves de localStorage/IndexedDB); el `identifier` de Tauri se mantiene para no perder `data.json` ni los datos del WebView.
- 2026-10-26: Portadas: el video lo elige Rust por el id del curso (siempre el mismo) y la imagen propia se copia a `<app data>/covers/` con marca de tiempo en el nombre (sin caché vieja); `get_library` abre el scope de las carpetas para verlas sin abrir el curso. Tests Rust en `cover.rs`.
