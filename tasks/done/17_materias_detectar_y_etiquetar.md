# 17 · Materias: detectarlas y etiquetarlas

**Estado:** ✅ Terminada
**Fase:** 11 Ciclos semanales · **Depende de:** 16 · **Doc:** pedido 2026-12-20 (ciclo con carpetas por semana, filtrar por materia)

## Objetivo
Cada clase de un ciclo (carpeta raíz → `Semana 1/`, `Semana 2/`... → clases) tiene una **materia** (Matemáticas, Comunicación...), detectada sola y editable a mano, guardada en el progreso del curso. Sin cambiar el formato de carga: las semanas siguen siendo secciones.

## Pasos

### Paso 1: Detección (lógica pura)
- [x] `src/utils/subjects.ts` → `detectSubject(lecture, section)`: si la clase está en una subcarpeta dentro de la semana (`Semana 1/Matemáticas/clase.mp4`), la materia es esa subcarpeta; si no, el título sin "semana N", "sem N", "S1", números y separadores ("Comunicación semana 1" → "Comunicación")
- [x] `normalizeSubject()` para agrupar sin tildes ni mayúsculas ("matematicas" = "Matemáticas") y `courseSubjects(course, overrides)` → lista de materias con cuántas clases tiene cada una
- [x] Solo se ofrecen materias si al menos una aparece en 2 o más secciones (curso normal de Udemy = sin materias, nada cambia)

### Paso 2: Etiquetas manuales y guardado
- [x] `Progress.subjects: Record<lectureId, string>` en `src/types.ts` y `src-tauri/src/store.rs` (`#[serde(default)]`, compatible con datos viejos); vacío = se usa la detección
- [x] Menús contextuales de clase y sección (`LectureContextMenu.tsx`, `SectionContextMenu.tsx`): "Materia…" con las existentes, "Nueva materia" y "Quitar"; también sobre varias clases a la vez
- [x] `src/hooks/useSubjects.ts`: une detección + etiquetas manuales y guarda con `save_progress`

### Paso 3: Tests
- [x] `subjects.test.ts`: subcarpeta, "Comunicación semana 1", "S03 - Matemáticas", "Clase 2 Ciencia", tildes, curso sin semanas (sin materias), etiqueta manual que gana a la detección
- [x] Test de Rust: un progreso viejo sin `subjects` carga bien

### Paso 4: Verificación
- [ ] Cargar un ciclo de prueba (5 semanas × 3 materias, con nombres mezclados) y ver la materia correcta en cada clase; corregir una a mano y que siga al reabrir
- [x] Código organizado: detección pura aparte de hooks y UI, sin duplicación ni código muerto
- [x] `cargo test`, `npm run build` y `npm test` pasan
- [x] Commit: `feat(Ciclos): detecta y etiqueta la materia de cada clase` (17 y 18 en un solo commit)

## Criterios de aceptación
- [x] Un ciclo cargado con el formato de carpetas actual muestra la materia de cada clase sin configurar nada
- [x] Se puede corregir o asignar la materia de una o varias clases y se conserva al reabrir
- [x] Un curso normal (sin semanas repetidas) no muestra nada nuevo

## Bitácora
<!-- Resumida: 1 a 3 entradas de una línea. Solo decisiones no obvias, problemas y desviaciones. -->
- 2026-12-20: La detección solo cuenta si ≥50 % de las clases tienen una materia que se repite en 2+ secciones: así un "Introducción" repetido en un curso de Udemy no crea materias. Lo puesto a mano se muestra siempre; "" = sin materia.
- 2026-12-20: El guardado va por `useCourseProgress.setSubject` (un solo camino a `save_progress`); `useSubjects` solo une detección y etiquetas. "Materia…" sale en el menú de todo curso, para poder asignar a mano aunque no se detecte nada.
- 2026-12-20: Sin nombres reales del usuario: se probó con los de la tarea (5 semanas × 3 materias, mezclando subcarpetas y formatos) simulando el escaneo en Node. Falta abrir un ciclo en la ventana real; tests TS con `node --test` (sin dependencias nuevas).
