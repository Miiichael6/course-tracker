# 16 · Quizzes por video, copiando y pegando con Claude

**Estado:** ✅ Terminada
**Fase:** 10 Repaso · **Depende de:** 15 · **Doc:** pedido 2026-12-14 (un quiz por video, sin conexión a ninguna IA)

## Objetivo
El usuario elige videos con transcripción, copia la skill junto con sus transcripciones, la pega en Claude y pega la respuesta en la app. La app valida el JSON, lo guarda en el PC y lo juega con los minijuegos de la 15.

## Pasos

### Paso 1: Formato, skill y validación
- [x] `src/utils/review/quiz-skill.md` y `quizPrompt.ts`: la skill (explica qué minijuegos elige, formato JSON, cuándo no hay quiz) y el texto que se copia, con la cantidad de preguntas según la duración
- [x] `quizReply.ts` y `parseExercise.ts`: sacar el JSON de la respuesta, validarlo y convertirlo en ejercicios, con errores claros
- [x] `quiz.ts` y `gameTypes.ts`: estado del quiz de cada video y nombre de cada minijuego

### Paso 2: Guardado en el PC
- [x] `src-tauri/src/quizzes.rs`: un archivo por curso en `quizzes/<curso>.json` (carpeta de datos de la app), con tests; se borra al quitar el curso
- [x] `src/hooks/useQuizzes.ts`: carga y guarda los quizzes del curso

### Paso 3: Interfaz
- [x] `QuizCreateDialog.tsx` (`VideoPicker`, `CopySkillStep`, `PasteReplyStep`): casillas por video, sección y todos; copiar; pegar; resultado por video
- [x] `QuizPlayerDialog.tsx` y `QuizSummary.tsx`: jugar el quiz de un video o los de una sección en serie, con resultado por video
- [x] Menús contextuales de clase y sección: ver quiz, sesión de quiz, crear quiz, o el aviso de que no tiene

### Paso 4: Verificación
- [x] Tests de Rust, `npm run build` y recorrido completo en el navegador: copiar, pegar, errores, video sin quiz, jugar y volver a abrir
- [ ] Commit: `feat(Repaso): agrega quizzes por video copiando y pegando con Claude` (propuesto, pendiente del usuario)

## Criterios de aceptación
- [x] Se eligen uno, varios o todos los videos, y un solo botón copia la skill con sus transcripciones
- [x] Al pegar la respuesta se ve qué videos tienen quiz, con qué minijuegos, y cuáles no y por qué
- [x] El quiz se abre desde el menú contextual y sigue ahí al volver a abrir el curso
- [x] La app no se conecta a ninguna IA

## Bitácora
- 2026-12-14: Claude devuelve JSON y no HTML: es más corto, se puede validar y corregir, y no ejecuta código de fuera.
- 2026-12-14: Una pregunta inválida se descarta y se avisa, sin perder el resto del quiz; un JSON cortado se rechaza entero.
- 2026-12-14: Recorrido hecho en el navegador con Tauri simulado; falta probarlo en la ventana real y con una respuesta real de Claude.
