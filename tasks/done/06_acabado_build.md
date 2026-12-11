# 06 · Acabado visual e instalador

**Estado:** ✅ Terminada
**Fase:** 6 Cierre · **Depende de:** 04, 05 · **Doc:** §7

## Objetivo
La app se ve pulida en tema claro y oscuro, maneja bien los errores y se genera un instalador de Windows.

## Pasos

### Paso 1: Pulido
- [x] `src/styles/`: tema oscuro con `prefers-color-scheme`, estados de carga/vacío/error revisados en biblioteca, temario y visor (§7.1)
- [x] Animaciones (petición del usuario): entrada de pantallas, tarjetas escalonadas, temario, pestañas, modal, menús, dona completada y pulsación de botones, con tokens de duración/curva y sin movimiento si el sistema lo pide (`src/styles/motion.css`); segunda pasada: donas y barras se llenan al aparecer, estados vacíos con entrada, rebote en chevron e interruptor, y todas las duraciones sueltas pasadas a tokens
- [x] Ancho de "Contenido del curso" ajustable (petición del usuario): arrastrar el borde, flechas, doble clic restablece; se guarda en preferencias (`SidebarResizer.tsx`, `utils/sidebarWidth.ts`)
- [x] "Últimos vistos" en la biblioteca (petición del usuario): pestaña junto a Cursos; cada clase abre su curso justo en ella (`history.rs`, `RecentList.tsx`, `useWatchHistory.ts`)
- [x] Atajos de teclado (siguiente/anterior clase, ocultar temario) en `src/hooks/useShortcuts.ts`, sin interferir al escribir notas

### Paso 2: Empaquetado
- [x] Icono propio con `npx tauri icon` y metadatos en `tauri.conf.json` (§7.2)
- [x] `npm run tauri build` genera el instalador (`src-tauri/target/release/bundle/`)

### Paso 3: Verificación
- [x] Prueba real: instalar desde el instalador, agregar un curso y estudiar una clase completa
- [x] Código organizado: una responsabilidad por archivo, lógica pura separada de la integración, sin duplicación ni código muerto
- [x] `npm run build` y `cargo test` pasan
- [x] Commit: hecho como `80b7dff feat(build): add visual polish and installer steps` y fusionado en `main` (a792425)
- [x] **Cierre de Fase 6**

## Criterios de aceptación
- [x] El instalador funciona en una sesión limpia de Windows
- [x] Tema claro y oscuro legibles en todas las pantallas

## Bitácora
<!-- Resumida: 1 a 3 entradas de una línea. Solo decisiones no obvias, problemas y desviaciones. -->
- 2026-10-27: Animaciones solo con CSS al montar cada elemento (sin librería); el visor no se re-monta para animar porque `LectureView` ya cambia de reproductor por clase. Pendiente el resto de la tarea (tema oscuro, atajos, instalador).
- 2026-10-27: Sin scroll horizontal: `overflow-x: hidden` en html/body, reproductor, contenido y temario (causas probables: el deslizamiento de entrada del temario y filas largas); `min-width: 0` en la fila de clase para que el título se recorte.
- 2026-10-27: Ancho del temario limitado a 280–720 px y siempre deja 480 px al visor (también en CSS con `clamp`, por si la ventana encoge); durante el arrastre los iframes ignoran el puntero para no perder el drag.
- 2026-10-27: El historial vive en `data.json` (máx. 30, una entrada por clase) con título y sección copiados, para listarlo sin escanear cada curso; quitar un curso borra también sus entradas.
- 2026-10-27: Tema oscuro solo redefiniendo tokens bajo `prefers-color-scheme` (los blancos/negros sueltos que quedan son sobre vídeo o capas oscuras, y el iframe de PDF/HTML sigue blanco a propósito). Atajos con Mayús+N/P/T para no chocar con las teclas del reproductor; no funcionan con el foco dentro de un iframe (PDF/HTML).
- 2026-10-27: Instalador solo NSIS en español e instalación por usuario (sin WiX/MSI); el `identifier` no se cambia para no perder el `data.json` existente. `npm run tauri build` necesita `~/.cargo/bin` en el PATH de esa terminal. Falta la prueba real con el instalador (requiere usar la interfaz).
- 2026-12-10: Cerrada por el usuario: confirmó que hizo el build e instaló la app; la prueba real y la revisión de temas las hizo él.
