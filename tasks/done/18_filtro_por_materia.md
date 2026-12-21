# 18 · Filtro por materia en el reproductor

**Estado:** ✅ Terminada
**Fase:** 11 Ciclos semanales · **Depende de:** 17 · **Doc:** pedido 2026-12-20 ("me perdí 3 semanas, quiero ver solo matemáticas")

## Objetivo
En el temario se eligen una o varias materias y solo se ven sus clases, semana tras semana; las demás siguen en el curso (progreso, búsqueda, quizzes intactos), solo ocultas.

## Pasos

### Paso 1: Lógica del filtro
- [x] `src/utils/subjects.ts` → `filterBySubjects(sections, subjectOf, selected)`: deja solo las clases de las materias elegidas y quita semanas vacías; se combina con `filterSections()` (búsqueda y extensión) de `course.ts`
- [x] `neighborsInSubjects(entries, lectureId, subjectOf, selected)` para que "siguiente" y el autoplay salten Mat. S1 → Mat. S2 (D12: con filtro, el autoplay sigue en la misma materia)

### Paso 2: Interfaz
- [x] `src/components/player/SubjectFilter.tsx`: fila de chips en `Sidebar.tsx` ("Todas", "Matemáticas 3/5"...), multiselección, con progreso por materia
- [x] Banda discreta "Mostrando: Matemáticas · 12 de 45 clases ocultas" con botón para quitar el filtro
- [x] El filtro elegido se recuerda por curso (`localStorage`, como las preferencias del reproductor en `utils/preferences.ts`)

### Paso 3: Tests
- [x] `subjects.test.ts`: filtro con una y varias materias, combinado con búsqueda, semanas que quedan vacías, siguiente clase saltando de semana, filtro vacío = todo

### Paso 4: Verificación
- [x] Con el ciclo de prueba de la 17: elegir Matemáticas, ver solo sus 5 clases, terminar una y que el autoplay pase a la de la semana siguiente; quitar el filtro y ver todo con el progreso intacto
- [x] Código organizado: filtro puro aparte del componente, sin duplicación ni código muerto
- [x] `npm run build` y tests pasan; la app arranca con `npm run tauri dev` (**Cierre de Fase 11**)
- [x] Commit: `feat(Ciclos): filtra el temario por materia` (17 y 18 en un solo commit)

## Criterios de aceptación
- [x] Con una materia elegida, el temario solo muestra sus clases, agrupadas por semana
- [x] Las clases ocultas no se pierden: al quitar el filtro vuelven con su progreso
- [x] El autoplay sigue dentro de la materia elegida
- [x] Al reabrir el curso sigue el mismo filtro

## Bitácora
<!-- Resumida: 1 a 3 entradas de una línea. Solo decisiones no obvias, problemas y desviaciones. -->
- 2026-12-21: `nextInSubjects` pasó a `neighborsInSubjects`: "Anterior" también se queda en la materia. Si la clase abierta es de otra materia, cuenta su lugar en el curso.
- 2026-12-21: Con filtro, "Marcar hasta aquí" y los conteos por semana solo tocan las clases visibles, para no completar clases ocultas sin querer.
- 2026-12-21: Probado en la ventana real (`tauri dev` con otro identificador, para no tocar la biblioteca) con un ciclo de 5 semanas × 3 materias de videos generados.
