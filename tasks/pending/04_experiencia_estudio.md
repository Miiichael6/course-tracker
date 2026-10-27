# 04 · Experiencia de estudio: autoplay, velocidad, subtítulos y duraciones

**Estado:** ⬜ Pendiente
**Fase:** 4 Experiencia · **Depende de:** 03 · **Doc:** §4

## Objetivo
Estudiar seguido como en Udemy: pasa sola a la siguiente clase, se controla la velocidad, hay subtítulos y el temario muestra la duración de cada video.

## Pasos

### Paso 1: Controles de clase
- [ ] `src/components/player/LectureToolbar.tsx`: anterior/siguiente, interruptor de reproducción automática, marcar completada; la velocidad se elige en el menú de Video.js y, junto con autoplay, se recuerda en `localStorage` con try/catch (§4.2, D2)
- [ ] `src/components/viewer/NextUpOverlay.tsx`: al terminar, "Siguiente: …" con cuenta atrás de 5 s, "Reproducir ahora" y "Cancelar" (§4.1)

### Paso 2: Subtítulos y formatos
- [ ] `MediaPlayer.tsx`: pistas `<track kind="subtitles">` dentro de `<Video>` de Video.js desde `read_subtitle` como Blob URL (se liberan al cambiar de clase), elegibles en su menú (§4.2)
- [ ] `MediaPlayer.tsx`: si Video.js emite error de formato, mensaje + botón "Abrir con el reproductor del sistema" (`open_external`) (§4.4, ver D2)

### Paso 3: Duraciones
- [ ] `src/hooks/useDurationProbe.ts`: lee en segundo plano, de una en una, la duración de los videos que aún no la tienen (`<video preload="metadata">` con tiempo límite) y la guarda en `Progress.durations` (§4.3)

### Paso 4: Verificación
- [ ] Prueba real: terminar un video → cuenta atrás → pasa al siguiente; cambiar velocidad; ver un `.srt`; un `.mkv` no soportado ofrece abrirlo fuera; duraciones aparecen en el temario
- [ ] Código organizado: una responsabilidad por archivo, lógica pura separada de la integración, sin duplicación ni código muerto
- [ ] `npm run build` pasa
- [ ] Commit: `feat(player): autoplay, velocidad, subtítulos y duraciones`

## Criterios de aceptación
- [ ] Con autoplay activo se encadenan las clases, y "Cancelar" lo detiene
- [ ] La velocidad elegida se mantiene al cambiar de clase y al reiniciar
- [ ] Las secciones muestran su duración total una vez leídas

## Bitácora
<!-- Resumida: 1 a 3 entradas de una línea. Solo decisiones no obvias, problemas y desviaciones. -->
- _(fecha: nota)_
