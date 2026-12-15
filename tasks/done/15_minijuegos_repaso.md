# 15 · Minijuegos de repaso con datos de prueba

**Estado:** ✅ Terminada
**Fase:** 10 Repaso · **Depende de:** 14 · **Doc:** pedido 2026-12-14 (repasar las clases con ejercicios interactivos)

## Objetivo
Existen los minijuegos con los que se repasará una clase, jugables con preguntas inventadas desde un botón que solo aparece en desarrollo. Sin IA todavía: las preguntas reales llegarán en otra tarea con el mismo formato.

## Pasos

### Paso 1: Modelo y lógica pura
- [x] `src/utils/review/exercises.ts`: tipos de cada ejercicio (el formato que luego llenará la IA)
- [x] `src/utils/review/grading.ts`, `placement.ts` y `shuffle.ts`: corrección, fichas en huecos y mezcla, sin React
- [x] `src/utils/review/sampleExercises.ts`: preguntas inventadas sobre SVM

### Paso 2: Minijuegos
- [x] `src/hooks/usePointerDrag.ts`: arrastre con eventos de puntero (Tauri intercepta el nativo)
- [x] `src/components/review/games/`: elegir (una o varias, con o sin código), arrastrar palabras, escribir la palabra, emparejar, ordenar pasos o líneas de código, clasificar, encontrar el error, tarjetas y explicar con tus palabras
- [x] `src/components/review/ExerciseCard.tsx`: comprobar, mostrar el resultado con su explicación y reintentar

### Paso 3: Acceso solo en desarrollo
- [x] `MiniGamesDevButton.tsx` en la barra de la biblioteca, cargado solo con `import.meta.env.DEV`, abre la galería `MiniGamesDialog.tsx`

### Paso 4: Verificación
- [x] Jugar todos en el navegador: acierto, fallo, arrastre, clic y reintento, en tema claro y oscuro
- [x] `npm run build` pasa y el build no contiene la galería
- [ ] Commit: `feat(Repaso): agrega minijuegos de repaso con datos de prueba` (propuesto, pendiente del usuario)

## Criterios de aceptación
- [x] En desarrollo, el botón de la barra abre la galería con todos los minijuegos y cada uno se puede completar
- [x] Al comprobar se ve qué estuvo bien, qué no y por qué
- [x] Los juegos de arrastrar también se pueden resolver sin arrastrar
- [x] En el ejecutable final no aparecen ni el botón ni la galería

## Bitácora
- 2026-12-14: Se sigue la estructura actual del proyecto (`components/`, `hooks/`, `utils/`), como en D3, y no la hexagonal del skill.
- 2026-12-14: Probado en Chromium con Tauri simulado (mouse y teclado, tema claro y oscuro, 900×600); falta probarlo dentro de la ventana de Tauri.
- 2026-12-14: "Explicar" y las tarjetas los califica el propio estudiante, hasta que haya IA.
