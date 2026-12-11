# 12 · Widget de escritorio

**Estado:** ✅ Terminada
**Fase:** 8 Motivación · **Depende de:** 11 · **Doc:** pedido del usuario 2026-12-10 (widget en el escritorio)

## Objetivo
Un widget pegado al escritorio de Windows (ventana transparente, sin bordes, detrás de las demás y fuera de la barra de tareas) que muestra la racha, la meta del día y la siguiente clase, con un botón "Continuar" que abre la app en esa clase.

## Pasos

### Paso 1: Datos y lógica pura (Rust)
- [x] `src-tauri/src/daily_goal.rs` → `goal_summary(log, goal, today)` (hecho, meta, unidad, racha, si hay cursos) con tests; `store.rs` → `goal_summary(today)` y `tracked_goal()` compartido con el recordatorio
- [x] `src-tauri/src/widget_position.rs` (nuevo, puro) → posición guardada si sigue visible en algún monitor; si no, esquina inferior derecha del área de trabajo principal; con tests
- [x] `store.rs` → `WidgetSettings { visible, position }` guardado en `data.json` (visible por defecto)

### Paso 2: Ventana del widget (Rust)
- [x] `src-tauri/src/widget.rs` (nuevo) → crea la ventana `widget` (transparente, sin decoraciones ni sombra, `always_on_bottom`, `skip_taskbar`, sin foco al aparecer), la muestra u oculta (`set_visible` destruye la ventana para liberar memoria) y avisa con `widget://refresh` cuando cambia el estudio
- [x] Comandos `get_goal_summary`, `save_widget_position`, `continue_studying`, `hide_widget`; `BackgroundSettings.showWidget`; `record_study`, `record_watched`, `set_daily_goal` y `remove_course` avisan al widget
- [x] `tray.rs` → casilla "Widget en el escritorio" sincronizada con los ajustes; `continue_studying` compartido con "Continuar estudiando"; `capabilities/default.json` incluye la ventana `widget`

### Paso 3: Interfaz del widget (frontend)
- [x] `src/main.tsx` → según la etiqueta de la ventana monta `App` o `DesktopWidget`; el widget se muestra sin robar el foco
- [x] `src/components/widget/DesktopWidget.tsx` (nuevo) → racha 🔥, anillo de la meta y tarjeta "Continuar" (curso, clase, duración); arrastrable y con botón para ocultarlo; `src/hooks/useWidgetData.ts`, `useWidgetPosition.ts` y `useSharedAccent.ts` (nuevos); `src/styles/widget.css` (nuevo, fondo transparente y tarjeta translúcida con el color de acento)
- [x] `ReminderSettings.tsx` → interruptor "Widget en el escritorio"

### Paso 4: Verificación
- [x] Prueba real: el widget aparece abajo a la derecha, se arrastra y recuerda su sitio, queda detrás de las ventanas, no sale en la barra de tareas; "Continuar" abre la clase; al completar una clase se actualiza; el interruptor y la bandeja lo ocultan y lo muestran
- [x] Código organizado: una responsabilidad por archivo, lógica pura separada de la integración, sin duplicación ni código muerto
- [x] `cargo test` y `npm run build` pasan
- [x] Commit: `feat(Motivacion): agrega widget de escritorio con racha, meta y continuar`

## Criterios de aceptación
- [x] El widget vive en el escritorio: detrás de las ventanas, sin entrada en la barra de tareas, transparente fuera de su tarjeta
- [x] Muestra la racha y la meta de hoy correctas, y se actualiza al estudiar sin reiniciar
- [x] "Continuar" abre la app en la siguiente clase en un clic
- [x] Se puede ocultar y mostrar desde los ajustes y desde la bandeja, y recuerda su posición

## Bitácora
<!-- Resumida: 1 a 3 entradas de una línea. Solo decisiones no obvias, problemas y desviaciones. -->
- 2026-12-10: Widget como segunda ventana Tauri (`widget`) que carga el mismo `index.html`; `main.tsx` elige `DesktopWidget` por la etiqueta. Ocultarlo destruye la ventana (no consume RAM). Visible por defecto.
- 2026-12-10: `save_progress` no avisa al widget (el reproductor guarda cada pocos segundos y releería la carpeta del curso); las clases terminadas llegan por `record_study` (cada ≤30 s). La meta se relee cada minuto para el cambio de día.
- 2026-12-10: Pendiente: `Win + D` puede ocultarlo un momento (anclarlo a `WorkerW` queda fuera). La prueba real con `tauri dev` está bloqueada porque la app instalada estaba abierta (single-instance).
- 2026-12-11: Prueba real confirmada por el usuario. La rama también lleva notas TXT/MD, marcas de tiempo (chips, Momentos, marcadores en la barra) y botones ±10 s del reproductor, pedidos durante la tarea.
