# 13 · Voz clara: realce de voz en el reproductor

**Estado:** ⬜ Pendiente
**Fase:** 9 Reproductor avanzado · **Depende de:** 12 · **Doc:** pedido del usuario 2026-12-11 (mejora de voces)

## Objetivo
Un interruptor "Voz clara" en el reproductor que pasa el audio de la clase por una cadena de Web Audio (paso alto, realce de presencia, compresor y ganancia de compensación). La voz se entiende mejor y el volumen queda parejo entre clases grabadas con micrófonos distintos. La preferencia se recuerda.

## Contexto técnico
- **CORS**: `createMediaElementSource` solo entrega audio si el medio se carga con `crossOrigin="anonymous"` y el servidor responde con CORS; si no, sale **silencio**. `src/thumbnails/capture.ts` ya carga vídeos del protocolo de assets con `crossOrigin = "anonymous"` y lee fotogramas sin problema, así que el protocolo responde con CORS. Aun así, el Paso 1 lo comprueba primero en el `<video>` real.
- **Un solo `createMediaElementSource` por elemento**: una vez conectado, el audio ya no sale directo. Apagar el realce no desconecta: conmuta a un **bypass** (fuente → salida). La cadena se crea de forma **perezosa**, la primera vez que se activa, para no tocar el audio de quien nunca lo usa.
- **AudioContext suspendido**: WebView2 puede crearlo suspendido sin gesto del usuario. Si no se reanuda, el vídeo suena en silencio. Hay que llamar a `resume()` al activar el interruptor y en cada evento `play` del medio.
- El `MediaPlayer` se remonta por clase (key), así que cada clase crea su fuente y cierra su contexto al desmontarse.
- **Estructura**: se mantiene la actual (`utils/`, `hooks/`, `components/`) según **D3**.

## Pasos

### Paso 1: Comprobar el riesgo CORS antes de nada
- [ ] `src/components/viewer/MediaPlayer.tsx` → `crossOrigin="anonymous"` en `<Video>` y `<Audio>`; comprobar que la clase, los subtítulos (`<track>`), el avance y la reanudación siguen funcionando
- [ ] Prueba manual en `npm run tauri dev`: conectar una fuente temporal y comprobar en la consola que se oye y que no hay aviso de "MediaElementAudioSource outputs zeroes due to CORS". Si falla, **parar** y anotar en la Bitácora (habría que añadir la cabecera en el protocolo desde Rust)

### Paso 2: Lógica pura y preferencia
- [ ] `src/utils/voiceEnhancer.ts` (nuevo, puro, sin Web Audio) → constantes con nombre de la cadena:
  - `HIGHPASS_HZ = 90`
  - realce `PRESENCE_HZ = 3000`, `PRESENCE_GAIN_DB = 4`, `PRESENCE_Q = 1`
  - compresor: umbral −24 dB, rodilla 12, ratio 3.5, ataque 5 ms, liberación 250 ms
  - `MAKEUP_GAIN`
  - y el tipo `VoiceChainSettings`
- [ ] `src/utils/preferences.ts` → `loadVoiceBoost()` / `saveVoiceBoost()` (clave `pirate-course-tracker:voice-boost`, por defecto `false`), siguiendo el patrón de `loadNoteFormat`
- [ ] Prueba con esbuild + node: la preferencia se lee y se guarda (valor guardado, ausente e inválido) y los ajustes están en rangos válidos de Web Audio (frecuencias > 0, ratio ≥ 1)

### Paso 3: Cadena de audio (integración)
- [ ] `src/audio/voiceChain.ts` (nuevo) → `createVoiceChain(media)`:
  - crea `AudioContext`, `MediaElementSource`, `BiquadFilter` (paso alto), `BiquadFilter` (peaking) y `DynamicsCompressor` + `Gain` con `VoiceChainSettings`
  - expone `setEnabled(on)`, que conmuta entre cadena y bypass con un fundido corto de ganancia para que no haga "clic"
  - expone `resume()` y `dispose()`, que cierra el contexto
- [ ] `src/hooks/useVoiceBoost.ts` (nuevo) → store compartido como `useNoteFormat` (`enabled`, `toggle`), persistido con la preferencia
- [ ] `src/hooks/useVoiceChain.ts` (nuevo) → recibe el elemento de medio: crea la cadena perezosamente la primera vez que `enabled` es true, llama a `setEnabled` cuando cambia, `resume()` en `play` y `dispose()` al desmontar; se usa desde `MediaPlayer.tsx`

### Paso 4: Interruptor en el reproductor
- [ ] `src/components/viewer/VoiceBoostButton.tsx` (nuevo) → botón con portal en el grupo de controles, como `TheaterButton` (ubicación según **D9**):
  - `aria-pressed` y title "Voz clara: activada/desactivada"
  - icono de onda de voz nuevo en `src/components/Icon.tsx`
  - indicador del color de acento cuando está activo
- [ ] Vídeo y audio: en el skin de audio, buscar su grupo de controles equivalente; si no hay sitio, solo en vídeo y anotarlo en la Bitácora
- [ ] `src/styles/player.css` → estilo activo del botón (sin tocar el tamaño del resto de controles)

### Paso 5: Verificación
- [ ] Prueba real en `npm run tauri dev`, con la cadena activada:
  - con una clase de audio flojo o con ruido grave, la voz se oye más clara y pareja; al apagarlo vuelve al sonido original sin "clic"
  - la preferencia sigue activa al cambiar de clase y al reiniciar la app
  - volumen, silencio, velocidad (1,5×/2×), saltos ±10 s y autoplay de la siguiente clase siguen funcionando
  - nunca queda en silencio tras pausar, reanudar o pasar a la siguiente clase
- [ ] Código organizado: lógica pura (`utils/voiceEnhancer.ts`) separada de la integración (`audio/voiceChain.ts`, hooks, botón); sin duplicación ni código muerto
- [ ] `npm run build` pasa
- [ ] Commit: `feat(Reproductor): agrega realce de voz "Voz clara"`

## Criterios de aceptación
- [ ] Con "Voz clara" activado, una clase con voz baja o embarrada se entiende mejor y el volumen no salta entre fragmentos fuertes y flojos
- [ ] Apagarlo devuelve exactamente el sonido original; con el interruptor apagado desde el inicio, el audio no pasa por Web Audio
- [ ] La preferencia se recuerda entre clases y reinicios
- [ ] Ningún control del reproductor deja de funcionar y el audio nunca se queda en silencio

## Bitácora
<!-- Resumida: 1 a 3 entradas de una línea. Solo decisiones no obvias, problemas y desviaciones. -->
- _(fecha: nota)_
