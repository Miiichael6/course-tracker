# 04 · Experiencia de estudio: autoplay, velocidad, subtítulos y duraciones

**Estado:** ✅ Terminada
**Fase:** 4 Experiencia · **Depende de:** 03 · **Doc:** §4

## Objetivo
Estudiar seguido como en Udemy: pasa sola a la siguiente clase, se controla la velocidad, hay subtítulos y el temario muestra la duración de cada video.

## Pasos

### Paso 1: Controles de clase
- [x] `src/components/player/LectureToolbar.tsx`: anterior/siguiente, interruptor de reproducción automática, marcar completada; la velocidad se elige en el menú de Video.js y, junto con autoplay, se recuerda en `localStorage` con try/catch (§4.2, D2)
- [x] `src/components/viewer/NextUpOverlay.tsx`: al terminar, "Siguiente: …" con cuenta atrás de 5 s, "Reproducir ahora" y "Cancelar" (§4.1)

### Paso 2: Subtítulos y formatos
- [x] `MediaPlayer.tsx`: pistas `<track kind="subtitles">` dentro de `<Video>` de Video.js desde `read_subtitle` como Blob URL (se liberan al cambiar de clase), elegibles en su menú (§4.2)
- [x] `MediaPlayer.tsx`: si Video.js emite error de formato, mensaje + botón "Abrir con el reproductor del sistema" (`open_external`) (§4.4, ver D2)

### Paso 3: Duraciones
- [x] `src/hooks/useDurationProbe.ts`: lee en segundo plano, de una en una, la duración de los videos que aún no la tienen (`<video preload="metadata">` con tiempo límite) y la guarda en `Progress.durations` (§4.3)

### Paso 4: Verificación
- [x] Prueba real: terminar un video → cuenta atrás → pasa al siguiente; cambiar velocidad; ver un `.srt`; un `.mkv` no soportado ofrece abrirlo fuera; duraciones aparecen en el temario (probado por el usuario)
- [x] Código organizado: una responsabilidad por archivo, lógica pura separada de la integración, sin duplicación ni código muerto
- [x] `npm run build` pasa
- [x] Commit: `feat(player): autoplay, velocidad, subtítulos y duraciones`

## Criterios de aceptación
- [x] Con autoplay activo se encadenan las clases, y "Cancelar" lo detiene
- [x] La velocidad elegida se mantiene al cambiar de clase y al reiniciar
- [x] Las secciones muestran su duración total una vez leídas

## Bitácora
<!-- Resumida: 1 a 3 entradas de una línea. Solo decisiones no obvias, problemas y desviaciones. -->
- 2026-10-26: Velocidad, autoplay y subtítulos van por eventos/elementos nativos de `<Video>` (Video.js los refleja en su store); la velocidad se reaplica en cada `loadedmetadata` porque un `src` nuevo la reinicia.
- 2026-10-26: Sin autoplay, al terminar se ofrece "Siguiente clase" sin cuenta atrás. Añadido botón de abrir fuera en la barra de la clase, porque algunos mkv no fallan (solo audio, pantalla negra) y el aviso de error no salta.
- 2026-10-26: `useSubtitleTracks` y `UnsupportedMedia` separados de `MediaPlayer`; preferencias puras en `utils/preferences.ts`. Lógica pura comprobada con script node ad hoc.
