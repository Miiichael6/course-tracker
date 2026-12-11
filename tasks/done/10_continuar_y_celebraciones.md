# 10 · Continuar en un clic, celebraciones y mapa de estudio

**Estado:** ✅ Terminada
**Fase:** 8 Motivación · **Depende de:** 09 · **Doc:** pedido del usuario 2026-12-10 (evitar la procrastinación)

## Objetivo
Empezar a estudiar cuesta un solo clic desde la biblioteca, la app celebra los avances (meta cumplida, sección o curso terminado, hitos de 25/50/75 %) y muestra un mapa anual de días estudiados con un resumen de la semana.

## Pasos

### Paso 1: Continuar donde lo dejaste
- [x] `src/components/library/ContinueHero.tsx` (nuevo) → tarjeta destacada sobre la grilla con la última clase de `getRecent()`: curso, clase, % de avance y "te faltan X min para terminar la sección" (cálculo en `src/utils/remaining.ts`, nuevo, lógica pura); el botón abre el reproductor en ese punto
- [x] Botón secundario "Solo 5 minutos": abre la misma clase y al cumplir 5 min muestra un aviso discreto "¿Sigues?" (sin pausar)

### Paso 2: Celebraciones
- [x] `src/utils/milestones.ts` (nuevo, lógica pura) → `detectMilestone(before, after)`: meta del día cumplida, sección completa, curso al 25/50/75/100 %; tests de cada caso y de no repetir el mismo hito
- [x] `src/components/Celebration.tsx` (nuevo) + `src/styles/motion.css` → toast animado breve con el hito; respeta `prefers-reduced-motion` (`utils/motion.ts`); se dispara desde `CoursePlayer.tsx` al completar una clase

### Paso 3: Mapa de estudio y resumen semanal
- [x] `src/utils/heatmap.ts` (nuevo, lógica pura) → convierte `get_study_log()` en semanas × días con 4 niveles de intensidad relativos a la meta; `weeklySummary(log, today)` con minutos, clases y % frente a la semana anterior
- [x] `src/components/library/StudyHeatmap.tsx` (nuevo) → cuadrícula del último año con tooltip ("3 dic: 42 min") y el resumen semanal encima; accesible desde el popover de `DailyGoal`

### Paso 4: Verificación
- [x] Prueba real: abrir la app → "Continuar" lleva al segundo exacto; terminar una sección → aparece la celebración una sola vez; el mapa colorea los días estudiados
- [x] Código organizado: una responsabilidad por archivo, lógica pura separada de la integración, sin duplicación ni código muerto
- [x] Tests y `npm run build` pasan
- [x] Commit: `feat(Motivacion): agrega continuar en un clic, celebraciones, mapa de estudio y fondos de pantalla`

## Criterios de aceptación
- [x] Desde que se abre la app hasta que se reproduce la clase pendiente hay un solo clic
- [x] Cada hito se celebra una vez y la animación se puede reducir
- [x] El mapa y el resumen semanal coinciden con el tiempo registrado en 09

## Bitácora
<!-- Resumida: 1 a 3 entradas de una línea. Solo decisiones no obvias, problemas y desviaciones. -->
- 2026-12-10: La biblioteca no tiene la estructura del curso: nuevo comando Rust `scan_course` (solo lee la carpeta, sin tocar la biblioteca) para calcular lo que falta de la sección. Si la última clase está completada, "Continuar" va a la siguiente sin completar.
- 2026-12-10: La miniatura de 160 px se veía borrosa en la tarjeta: se captura un fotograma de 640 px en el segundo donde se dejó la clase (la miniatura en caché queda de placeholder difuminado).
- 2026-12-10: Hitos guardados en localStorage (las claves de meta de días pasados se podan); un cambio celebra solo su hito más importante y registra los demás. El mapa suma todos los cursos con nivel relativo a la meta; el resumen semanal se compara con la semana pasada hasta el mismo día. Tests: script ad hoc con rolldown y node (14 casos).
- 2026-12-10: Prueba real confirmada por el usuario en la app. Añadidos en la misma rama: fondos de pantalla en el selector de tema (5 SVG, tinta adaptada al brillo medido), barra superior más baja y sección/clase/tiempo sobre la miniatura de "Continuar".
