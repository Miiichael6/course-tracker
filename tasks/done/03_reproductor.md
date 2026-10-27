# 03 · Reproductor: temario, visor y progreso

**Estado:** ✅ Terminada
**Fase:** 3 Reproductor · **Depende de:** 02 · **Doc:** §3

## Objetivo
Al abrir un curso se ve la pantalla de estudio: barra superior con el progreso, temario lateral y el visor de la clase, y el progreso se guarda solo.

## Pasos

### Paso 1: Estado del curso
- [x] `src/hooks/useCourseProgress.ts`: carga `Progress`, `update()` con guardado limitado (máximo uno cada ~1,5 s, sin perder escrituras), `toggleComplete`, `setPosition` sin rerender (§3.4, §6.1)
- [x] `src/utils/course.ts` (lógica pura): aplanar clases, siguiente/anterior, clase inicial (última abierta → primera sin completar → primera), progreso por sección

### Paso 2: Pantalla y temario
- [x] `src/components/player/CoursePlayer.tsx` y `TopBar.tsx`: volver a la biblioteca, título, barra "X de Y clases · %" (§3.1)
- [x] `src/components/player/Sidebar.tsx` y `SectionItem.tsx`: secciones plegables con "completadas/total · duración", clases con casilla, clase actual resaltada y abierta, buscador, panel ocultable (§3.2)

### Paso 3: Visor por tipo
- [x] `src/components/viewer/LectureView.tsx` que elige entre `MediaPlayer.tsx` (Video.js 10 `@videojs/react` con `VideoSkin`/`AudioSkin` y textos en español, acento de color propio; retoma la posición, completa al 90 %, D2), `FrameViewer.tsx` (html/pdf en iframe) y `TextViewer.tsx` (txt y markdown con `marked`); documentos se completan al abrirlos (§3.3, §3.4)

### Paso 4: Verificación
- [x] Prueba real: abrir un curso con videos, html y pdf; cambiar de clase, cerrar la app y comprobar que retoma la clase y el minuto (confirmada por el usuario)
- [x] Código organizado: una responsabilidad por archivo, lógica pura separada de la integración, sin duplicación ni código muerto
- [x] `npm run build` pasa
- [x] Commit: `feat(player): temario, visor y progreso del curso`

## Criterios de aceptación
- [x] La barra superior y el temario reflejan al momento las clases completadas
- [x] Un video se retoma en el punto donde se dejó tras reiniciar
- [x] Html con imágenes relativas, pdf y markdown se ven correctamente

## Bitácora
<!-- Resumida: 1 a 3 entradas de una línea. Solo decisiones no obvias, problemas y desviaciones. -->
- 2026-10-26: Vidstack venía marcado como deprecado al instalarlo; con el visto bueno del usuario se cambió D2 a Video.js 10 (`@videojs/react` 10.2.0, skin por variables CSS, `I18nProvider` en español).
- 2026-10-26: Texto/markdown se renderiza en un iframe `srcDoc` sin scripts (sandbox) para que el html de un curso no alcance la app; `<base>` a la carpeta de la clase para imágenes relativas.
- 2026-10-26: El reproductor ya guarda la duración al cargar metadatos; `neighbors()` queda listo para la barra anterior/siguiente de la 04. Lógica pura comprobada con un script node ad hoc (el proyecto no tiene runner de tests).
