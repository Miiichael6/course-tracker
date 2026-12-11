# 13 · Voz clara: realce de voz en el reproductor

**Estado:** ✅ Terminada
**Fase:** 9 Reproductor avanzado · **Depende de:** 12 · **Doc:** pedido del usuario 2026-12-11 (mejora de voces)

## Objetivo
Un interruptor "Voz clara" en el menú de configuración del reproductor que pasa el audio de la clase por una cadena de Web Audio (paso alto, realce de presencia, compresor y ganancia de compensación). La voz se entiende mejor y el volumen queda parejo entre clases grabadas con micrófonos distintos. La preferencia se recuerda.

## Contexto técnico
- **CORS**: `createMediaElementSource` solo entrega audio si el medio se carga con `crossOrigin="anonymous"` y el servidor responde con CORS; si no, sale **silencio**. `src/thumbnails/capture.ts` ya carga vídeos del protocolo de assets con `crossOrigin = "anonymous"` y lee fotogramas sin problema, así que el protocolo responde con CORS. Aun así, el Paso 1 lo comprueba primero en el `<video>` real.
- **Un solo `createMediaElementSource` por elemento**: una vez conectado, el audio ya no sale directo. Apagar el realce no desconecta: conmuta a un **bypass** (fuente → salida). La cadena se crea de forma **perezosa**, la primera vez que se activa, para no tocar el audio de quien nunca lo usa.
- **AudioContext suspendido**: WebView2 puede crearlo suspendido sin gesto del usuario. Si no se reanuda, el vídeo suena en silencio. Hay que llamar a `resume()` al activar el interruptor y en cada evento `play` del medio.
- El `MediaPlayer` se remonta por clase (key), así que cada clase crea su fuente y cierra su contexto al desmontarse.
- **Estructura**: se mantiene la actual (`utils/`, `hooks/`, `components/`) según **D3**.

## Pasos

### Paso 1: Comprobar el riesgo CORS antes de nada
- [x] `src/components/viewer/MediaPlayer.tsx` → `crossOrigin="anonymous"` en `<Video>` y `<Audio>`; comprobar que la clase, los subtítulos (`<track>`), el avance y la reanudación siguen funcionando
- [x] Prueba manual en `npm run tauri dev`: conectar una fuente temporal y comprobar en la consola que se oye y que no hay aviso de "MediaElementAudioSource outputs zeroes due to CORS". Si falla, **parar** y anotar en la Bitácora (habría que añadir la cabecera en el protocolo desde Rust)

### Paso 2: Lógica pura y preferencia
- [x] `src/utils/voiceEnhancer.ts` (nuevo, puro, sin Web Audio) → constantes con nombre de la cadena:
  - `HIGHPASS_HZ = 90`
  - realce `PRESENCE_HZ = 3000`, `PRESENCE_GAIN_DB = 4`, `PRESENCE_Q = 1`
  - compresor: umbral −24 dB, rodilla 12, ratio 3.5, ataque 5 ms, liberación 250 ms
  - `MAKEUP_GAIN`
  - y el tipo `VoiceChainSettings`
- [x] `src/utils/preferences.ts` → `loadVoiceBoost()` / `saveVoiceBoost()` (clave `pirate-course-tracker:voice-boost`, por defecto `false`), siguiendo el patrón de `loadNoteFormat`
- [x] Prueba con rolldown + node: la preferencia se lee y se guarda (valor guardado, ausente e inválido) y los ajustes están en rangos válidos de Web Audio (frecuencias > 0, ratio ≥ 1)

### Paso 3: Cadena de audio (integración)
- [x] `src/audio/voiceChain.ts` (nuevo) → `createVoiceChain(media)`:
  - crea `AudioContext`, `MediaElementSource`, `BiquadFilter` (paso alto), `BiquadFilter` (peaking) y `DynamicsCompressor` + `Gain` con `VoiceChainSettings`
  - expone `setEnabled(on)`, que conmuta entre cadena y bypass con un fundido corto de ganancia para que no haga "clic"
  - expone `resume()` y `dispose()`, que cierra el contexto
- [x] `src/hooks/useVoiceBoost.ts` (nuevo) → store compartido como `useNoteFormat` (`enabled`, `toggle`), persistido con la preferencia
- [x] `src/hooks/useVoiceChain.ts` (nuevo) → recibe el elemento de medio: crea la cadena perezosamente la primera vez que `enabled` es true, llama a `setEnabled` cuando cambia, `resume()` en `play` y `dispose()` al desmontar; se usa desde `MediaPlayer.tsx`

### Paso 4: Interruptor en el menú de configuración (D9)
- [x] `src/components/viewer/VoiceBoostSwitch.tsx` (nuevo) → fila "Voz clara" con interruptor al final de la página principal del menú de configuración, insertada con portal:
  - `role="menuitemcheckbox"`, `aria-checked`, title "Voz clara: activada/desactivada", Enter/Espacio
  - icono de onda de voz nuevo en `src/components/Icon.tsx`
  - interruptor del color de acento cuando está activo
- [x] `src/hooks/usePlayerSlot.ts` (nuevo) → hueco compartido para insertar controles en la piel de Video.js; `TheaterButton` y `SeekButtons` lo usan en vez de su copia propia
- [x] Vídeo y audio: en audio va al final del menú de velocidad, que es su único menú
- [x] `src/styles/player.css` → aspecto de la fila e interruptor (sin tocar el tamaño del resto de controles)

### Paso 5: Verificación
- [x] Prueba real en `npm run tauri dev`, con la cadena activada:
  - con una clase de audio flojo o con ruido grave, la voz se oye más clara y pareja; al apagarlo vuelve al sonido original sin "clic"
  - la preferencia sigue activa al cambiar de clase y al reiniciar la app
  - volumen, silencio, velocidad (1,5×/2×), saltos ±10 s y autoplay de la siguiente clase siguen funcionando
  - nunca queda en silencio tras pausar, reanudar o pasar a la siguiente clase
- [x] Código organizado: lógica pura (`utils/voiceEnhancer.ts`) separada de la integración (`audio/voiceChain.ts`, hooks, botón); sin duplicación ni código muerto
- [x] `npm run build` pasa
- [x] Commit: `feat(Reproductor): agrega realce de voz "Voz clara"`

## Criterios de aceptación
- [x] Con "Voz clara" activado, una clase con voz baja o embarrada se entiende mejor y el volumen no salta entre fragmentos fuertes y flojos
- [x] Apagarlo devuelve exactamente el sonido original; con el interruptor apagado desde el inicio, el audio no pasa por Web Audio
- [x] La preferencia se recuerda entre clases y reinicios
- [x] Ningún control del reproductor deja de funcionar y el audio nunca se queda en silencio

## Bitácora
<!-- Resumida: 1 a 3 entradas de una línea. Solo decisiones no obvias, problemas y desviaciones. -->
- 2026-12-11: D9 cambia: el usuario pide el interruptor dentro del menú de configuración. Se inserta por portal en la página raíz del menú (Video.js la deja montada); no es un ítem propio del menú, así que las flechas no llegan a él (sí Tab, ratón y Enter/Espacio). El hueco necesita caja real: el menú calcula su alto midiendo a sus hijos.
- 2026-12-11: CORS: el protocolo de assets de Tauri 2.12 envía `Access-Control-Allow-Origin` en todas sus respuestas (también por rangos). La cadena se guarda por elemento en un WeakMap y se cierra al salir del DOM: un elemento admite una sola fuente en su vida y StrictMode monta dos veces.
- 2026-12-11: Prueba real confirmada por el usuario en `tauri dev`: se oye bien, sin silencio. La persistencia se probó con rolldown + node (14 comprobaciones).
