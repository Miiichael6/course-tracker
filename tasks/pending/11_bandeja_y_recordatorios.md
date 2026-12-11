# 11 · Bandeja del sistema y recordatorios

**Estado:** ⛔ Bloqueada (espera D7, D8)
**Fase:** 8 Motivación · **Depende de:** 09 · **Doc:** pedido del usuario 2026-12-10 (recordatorios)

## Objetivo
La app puede seguir viva en la bandeja del sistema y manda como máximo un recordatorio al día, a la hora elegida, si la meta de hoy aún no está cumplida; además, la biblioteca avisa con suavidad de los cursos empezados y abandonados.

## Pasos

### Paso 1: Bandeja y arranque
- [ ] `src-tauri/Cargo.toml` + `capabilities/` → `tauri-plugin-notification` y (según D7) `tauri-plugin-autostart`; feature `tray-icon` de Tauri
- [ ] `src-tauri/src/tray.rs` (nuevo) → icono con menú "Abrir", "Continuar estudiando" y "Salir"; cerrar la ventana la oculta en vez de salir (según D7)

### Paso 2: Recordatorio diario
- [ ] `src-tauri/src/reminder.rs` (nuevo) → lógica pura `should_remind(now, reminder_time, last_sent, today_progress, goal)` con tests (antes de la hora, ya enviado hoy, meta cumplida); un hilo revisa cada minuto y envía la notificación con texto según la racha ("Llevas 6 días seguidos 🔥, te falta 1 clase hoy")
- [ ] Preferencias de recordatorio (activo, hora según D8) guardadas en el store, con comandos `get/set_reminder_settings`; al hacer clic en la notificación se abre la app

### Paso 3: Ajustes y cursos abandonados
- [ ] `src/components/library/ReminderSettings.tsx` (nuevo) → dentro del popover de `DailyGoal`: interruptor, hora, "Minimizar a la bandeja al cerrar" e "Iniciar con Windows"
- [ ] `src/utils/stale.ts` (nuevo, lógica pura) → cursos con avance entre 1 % y 99 % y más de 7 días sin abrir; `CourseCard.tsx` muestra una etiqueta suave "Hace 12 días · ¿lo retomas?"

### Paso 4: Verificación
- [ ] Prueba real: hora del recordatorio a +2 min con la ventana cerrada → llega una sola notificación y al hacer clic se abre la app; con la meta cumplida no llega
- [ ] Código organizado: una responsabilidad por archivo, lógica pura separada de la integración, sin duplicación ni código muerto
- [ ] `cargo test` y `npm run build` pasan; `npm run build:app` genera un instalador con bandeja y notificaciones funcionando
- [ ] Commit: `feat(Motivacion): agrega bandeja del sistema y recordatorio diario`

**Cierre de Fase 8**

## Criterios de aceptación
- [ ] Nunca llega más de un recordatorio al día, y ninguno si la meta ya está cumplida
- [ ] Cerrar la ventana la manda a la bandeja (si está activado) y "Salir" cierra la app de verdad
- [ ] Los cursos abandonados se señalan sin bloquear ni molestar
- [ ] Todo se puede desactivar desde los ajustes

## Bitácora
<!-- Resumida: 1 a 3 entradas de una línea. Solo decisiones no obvias, problemas y desviaciones. -->
- _(fecha: nota)_
