# 09 · Registro de estudio, meta diaria y racha

**Estado:** ✅ Terminada
**Fase:** 8 Motivación · **Depende de:** 08 · **Doc:** pedido del usuario 2026-12-10 (evitar la procrastinación)

## Objetivo
La app registra cuánto se estudia cada día y, con eso, muestra en la biblioteca una meta diaria configurable con su anillo de progreso y una racha de días seguidos (con un día de descanso por semana que no la rompe).

## Pasos

### Paso 1: Registro de estudio en Rust
- [x] `src-tauri/src/study_log.rs` (nuevo, lógica pura) → `StudyDay { date, seconds, lectures_completed }` y `add_study(log, date, seconds)` que acumula por día local (`AAAA-MM-DD`); tests de acumulación y cambio de día
- [x] `src-tauri/src/store.rs` + `lib.rs` → persistir el log y exponer los comandos `record_study(seconds, completed)` y `get_study_log()`; `src/api.ts` + `src/types.ts` con sus tipos

### Paso 2: Medir el tiempo en el reproductor
- [x] `src/hooks/useStudyTimer.ts` (nuevo) → cuenta solo el tiempo real de reproducción (video sin pausar) o con una clase de texto en pantalla y la ventana con foco; envía tandas a `record_study` cada ~30 s y al salir (constante con nombre, con `throttle.ts`)
- [x] Marcar una clase como completada suma 1 a `lectures_completed` del día; se monta en `CoursePlayer.tsx`

### Paso 3: Meta y racha (lógica pura + UI)
- [x] `src/utils/streak.ts` (nuevo, lógica pura) → `dayProgress(log, goal)` y `currentStreak(log, goal, today)` con 1 día de descanso permitido por semana ISO; tests de racha rota, día de descanso y hoy aún sin cumplir (no rompe la racha)
- [x] `src/utils/preferences.ts` → `loadDailyGoal()` / `saveDailyGoal()` (`utils/dailyGoal.ts`): unidad clases o tiempo, cantidad y cursos seguidos según D6 (por defecto 3 clases, ningún curso)
- [x] `src/components/library/DailyGoal.tsx` (nuevo) → en la `.appbar`: `ProgressRing` con el progreso de hoy, 🔥 y la racha; al hacer clic se abre un popover para cambiar la meta (`useDismiss`); los controles van en `DailyGoalSettings.tsx`

### Paso 4: Verificación
- [x] Prueba real (hecha por el usuario): ver un video un par de minutos → el anillo avanza; pausar → no avanza; cumplir una meta de 1 clase → la racha sube a 1; reiniciar la app → se conserva
- [x] Código organizado: una responsabilidad por archivo, lógica pura separada de la integración, sin duplicación ni código muerto
- [x] `cargo test` y `npm run build` pasan
- [x] Commit: `feat(Motivacion): agrega registro de estudio, meta diaria y racha`

## Criterios de aceptación
- [x] Solo cuenta el tiempo estudiado de verdad (sin pausas ni ventana en segundo plano)
- [x] El anillo de la meta y la racha se ven en la biblioteca y se actualizan al volver del reproductor
- [x] Un día de descanso por semana no rompe la racha; dos sí
- [x] La meta elegida y el historial se conservan entre sesiones

## Bitácora
<!-- Resumida: 1 a 3 entradas de una línea. Solo decisiones no obvias, problemas y desviaciones. -->
- 2026-12-10: D6 ampliada por el usuario: solo cuentan los cursos que marque y elige medir en clases o en tiempo; el log guarda fecha y curso (`record_study(date, courseId, …)`); la fecha la manda el frontend como día local porque Rust no tiene librería de fechas.
- 2026-12-10: Cuentan las clases completadas una a una (incluye documentos, que se completan al abrirlos), no las secciones marcadas en bloque; cada clase cuenta una vez al día. La racha empieza desde el primer día registrado de los cursos seguidos.
- 2026-12-10: Lógica pura (racha, semana ISO, meta) comprobada con un script node ad hoc (sin runner de tests); Rust con `cargo test`. La prueba real la hizo el usuario; el panel se rediseñó tras su revisión (control segmentado, stepper compacto, títulos recortados).
