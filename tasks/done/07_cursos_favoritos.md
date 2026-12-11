# 07 · Cursos favoritos

**Estado:** ✅ Terminada
**Fase:** 7 Personalización · **Depende de:** 02 · **Doc:** pedido del usuario 2026-12-10 (favoritos)

## Objetivo
El usuario puede marcar y desmarcar cursos como favoritos desde su tarjeta, la marca se guarda entre sesiones y la biblioteca deja encontrar los favoritos rápido (según D4).

## Pasos

### Paso 1: Persistencia en Rust
- [x] `src-tauri/src/store.rs` → campo `favorite: bool` en `LibraryEntry` con `#[serde(default)]` (los datos guardados siguen cargando) y método `set_favorite(id, favorite)` sobre `update_entry`
- [x] `src-tauri/src/lib.rs` → comando `set_course_favorite(id, favorite)` registrado en `invoke_handler`
- [x] Test en `store.rs`: marcar, desmarcar, id inexistente da error, un `data.json` sin el campo carga con `favorite = false`

### Paso 2: Frontend
- [x] `src/types.ts` → `favorite: boolean` en `LibraryItem`; `src/api.ts` → `setCourseFavorite(id, favorite)`
- [x] `src/utils/library.ts` (nuevo, lógica pura) → orden y filtro de la biblioteca con favoritos (según D4)
- [x] `src/components/library/CourseCard.tsx` → botón estrella sobre la portada (accesible: `aria-pressed`, título "Añadir a favoritos" / "Quitar de favoritos"), icono `star` nuevo en `Icon.tsx`
- [x] `src/components/library/Library.tsx` → llama a la API y recarga; aplica orden/filtro de `utils/library.ts` (chip o pestaña "Favoritos" según D4) y recuerda el filtro en `utils/preferences.ts`

### Paso 3: Verificación
- [x] Prueba real: marcar 2 cursos, reiniciar la app, siguen marcados y se ven donde dice D4; desmarcar uno y desaparece del filtro
- [x] Código organizado: una responsabilidad por archivo, lógica pura separada de la integración, sin duplicación ni código muerto
- [x] `cargo test`, `npm run build` pasan
- [x] Commit: `feat(Biblioteca): agrega cursos favoritos` (774a383)

## Criterios de aceptación
- [x] La estrella de la tarjeta alterna favorito y se ve el estado sin recargar a mano
- [x] Los favoritos persisten tras reiniciar y los datos antiguos cargan sin error (test con `Store::load` sobre el archivo guardado)
- [x] Los favoritos se encuentran como decide D4

## Bitácora
<!-- Resumida: 1 a 3 entradas de una línea. Solo decisiones no obvias, problemas y desviaciones. -->
- 2026-12-10: D3 → estructura actual; D4 → ambos: favoritos primero en la grilla (dentro de cada grupo, último abierto primero) y chip "Favoritos" con contador sobre la grilla, recordado en `localStorage`.
- 2026-12-10: Al marcar la estrella se actualiza el estado local en vez de recargar la biblioteca (evita re-escanear portadas); estrella arriba a la izquierda, visible siempre si está activa. Color propio `--favorite` en tokens.
- 2026-12-10: La prueba real (marcar, reiniciar, filtrar) queda pendiente del usuario porque requiere usar la interfaz; sí se verificaron con tests la persistencia y la carga de un `data.json` sin el campo.
- 2026-12-10: El usuario dio por buena la prueba real en la app y pidió cerrar la tarea tras el merge a `main`.
