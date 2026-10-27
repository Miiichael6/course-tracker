# 05 · Pestañas: resumen, recursos y notas

**Estado:** ⬜ Pendiente
**Fase:** 5 Pestañas · **Depende de:** 03 · **Doc:** §5

## Objetivo
Bajo el visor hay pestañas Resumen, Recursos y Notas, como en Udemy, para ver los archivos del curso y tomar apuntes por clase.

## Pasos

### Paso 1: Contenedor y resumen
- [ ] `src/components/tabs/LectureTabs.tsx`: pestañas con la elegida recordada
- [ ] `src/components/tabs/OverviewTab.tsx`: clases, secciones, duración total conocida, % completado; sección y archivo de la clase actual con "Mostrar en carpeta" (§5.1)

### Paso 2: Recursos
- [ ] `src/components/tabs/ResourcesTab.tsx`: recursos de la clase y de la sección, con nombre, tamaño, "Abrir" y "Mostrar en carpeta"; también accesibles desde un botón "Recursos" en la fila del temario (§5.2)
- [ ] `src/components/viewer/ResourcePreview.tsx` + `src/utils/fileKinds.ts` (lógica pura: qué extensión se previsualiza y cómo): imagen, código/texto, pdf en un modal; el resto se abre con el sistema

### Paso 3: Notas
- [ ] `src/components/tabs/NotesTab.tsx`: textarea de la clase actual guardada en `Progress.notes` y lista de todas las notas del curso con salto a su clase (§5.3)

### Paso 4: Verificación
- [ ] Prueba real: previsualizar un `.js` y una imagen, abrir un `.zip` con el sistema, escribir una nota, reiniciar y comprobar que sigue
- [ ] Código organizado: una responsabilidad por archivo, lógica pura separada de la integración, sin duplicación ni código muerto
- [ ] `npm run build` pasa
- [ ] Commit: `feat(player): pestañas de resumen, recursos y notas`

## Criterios de aceptación
- [ ] Los recursos con el mismo número que la clase aparecen en ella
- [ ] Las notas sobreviven a un reinicio y la lista lleva a su clase

## Bitácora
<!-- Resumida: 1 a 3 entradas de una línea. Solo decisiones no obvias, problemas y desviaciones. -->
- _(fecha: nota)_
