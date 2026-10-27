# 06 · Acabado visual e instalador

**Estado:** ⬜ Pendiente
**Fase:** 6 Cierre · **Depende de:** 04, 05 · **Doc:** §7

## Objetivo
La app se ve pulida en tema claro y oscuro, maneja bien los errores y se genera un instalador de Windows.

## Pasos

### Paso 1: Pulido
- [ ] `src/styles/`: tema oscuro con `prefers-color-scheme`, estados de carga/vacío/error revisados en biblioteca, temario y visor (§7.1)
- [ ] Atajos de teclado (siguiente/anterior clase, ocultar temario) en `src/hooks/useShortcuts.ts`, sin interferir al escribir notas

### Paso 2: Empaquetado
- [ ] Icono propio con `npx tauri icon` y metadatos en `tauri.conf.json` (§7.2)
- [ ] `npm run tauri build` genera el instalador (`src-tauri/target/release/bundle/`)

### Paso 3: Verificación
- [ ] Prueba real: instalar desde el instalador, agregar un curso y estudiar una clase completa
- [ ] Código organizado: una responsabilidad por archivo, lógica pura separada de la integración, sin duplicación ni código muerto
- [ ] `npm run build` y `cargo test` pasan
- [ ] Commit: `chore(release): tema oscuro, atajos e instalador`
- [ ] **Cierre de Fase 6**

## Criterios de aceptación
- [ ] El instalador funciona en una sesión limpia de Windows
- [ ] Tema claro y oscuro legibles en todas las pantallas

## Bitácora
<!-- Resumida: 1 a 3 entradas de una línea. Solo decisiones no obvias, problemas y desviaciones. -->
- _(fecha: nota)_
