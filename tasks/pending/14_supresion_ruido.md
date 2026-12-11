# 14 · Supresión de ruido con RNNoise (opcional)

**Estado:** ⬜ Pendiente
**Fase:** 9 Reproductor avanzado · **Depende de:** 13 · **Doc:** pedido del usuario 2026-12-11 (mejora de voces, fase 2)

## Objetivo
Una opción "Quitar ruido" que elimina el ruido de fondo constante (aire acondicionado, ventilador, soplido del micrófono) con RNNoise, una red neuronal pequeña en WebAssembly. Va como un paso más de la cadena de "Voz clara". Solo se hace si, tras usar la 13, sigue haciendo falta.

## Contexto técnico
- RNNoise trabaja a **48 kHz** en bloques de 480 muestras: el `AudioContext` se crea con `sampleRate: 48000` (WebView2 remuestrea el vídeo) y el AudioWorklet acumula los bloques de 128 del render hasta completar 480.
- Peso: unos 100–200 KB de wasm. Si la red no se puede cargar, la opción no aparece y "Voz clara" sigue funcionando.
- Latencia añadida ~10 ms (un bloque): aceptable en una clase grabada.

## Pasos

### Paso 1: Elegir e integrar RNNoise
- [ ] Elegir el paquete wasm con licencia compatible (RNNoise es BSD), mantenido y que exponga el procesado por bloques; anotar la elección en la Bitácora
- [ ] `src/audio/noiseWorklet.ts` (nuevo) → AudioWorkletProcessor que acumula 128 → 480 muestras, llama a RNNoise y devuelve el audio limpio (mono/estéreo por canal)
- [ ] `vite.config.ts` → servir el `.wasm` y el worklet como assets y comprobar que entran en `npm run build`

### Paso 2: Conectar a la cadena de Voz clara
- [ ] `src/audio/voiceChain.ts` → nodo opcional de supresión antes del paso alto, que se activa y desactiva sin recrear la cadena; contexto a 48 kHz
- [ ] `src/utils/preferences.ts` → `loadNoiseSuppression()` / `saveNoiseSuppression()` (por defecto `false`)
- [ ] `src/components/viewer/VoiceBoostSwitch.tsx` → segundo interruptor "Quitar ruido" debajo de "Voz clara" en el menú de configuración (**D9**); extraer la fila con interruptor a un componente común para no duplicarla

### Paso 3: Verificación
- [ ] Prueba real: una clase con ruido de fondo constante suena limpia con "Quitar ruido"; la voz no queda robótica a 1× ni a 2×; uso de CPU razonable en el Administrador de tareas
- [ ] Si el wasm falla al cargar, la opción no aparece y "Voz clara" sigue funcionando
- [ ] Código organizado: worklet, carga del wasm y cadena en archivos propios; sin código muerto
- [ ] `npm run build` pasa
- [ ] Commit: `feat(Reproductor): agrega supresión de ruido con RNNoise`

## Criterios de aceptación
- [ ] El ruido constante de fondo desaparece o baja claramente sin deformar la voz
- [ ] Activar o desactivar la opción no corta el audio ni lo deja en silencio
- [ ] La app se instala y funciona igual con la opción apagada (sin coste si no se usa)

## Bitácora
<!-- Resumida: 1 a 3 entradas de una línea. Solo decisiones no obvias, problemas y desviaciones. -->
- _(fecha: nota)_
