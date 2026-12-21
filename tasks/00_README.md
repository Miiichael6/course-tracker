# Tareas: Pirate Course Tracker

Documento fuente: [../docs/concepto.md](../docs/concepto.md)

## Cómo se usa

- Cada archivo `NN_nombre.md` es una tarea. Se hacen **en orden numérico** salvo que las dependencias digan otra cosa.
- Cada tarea tiene un **Estado** general y una lista de **pasos** con casilla.
- Al marcar un paso: `- [ ]` → `- [x]`.
- Solo si una tarea es **muy compleja** (no es lo habitual), se **subdivide** en `NN.1_nombre.md`, `NN.2_nombre.md`... Cada subtarea enlaza a su padre (`**Tarea padre:**`) y la padre las lista en su sección `## Subtareas`. La padre no se cierra hasta que todas sus subtareas estén ✅.
- Al cerrar cada **fase**, la app debe arrancar (`npm run tauri dev`) y se hace commit.
- En la sección **Bitácora** de cada archivo se anotan, de forma resumida (1 a 3 líneas), decisiones no obvias, problemas y fecha de cierre.
- Cada archivo vive en la carpeta que corresponde a su estado, y al moverlo se actualiza su enlace y su estado en el **Tablero**:

  | Carpeta | Cuándo |
  |---|---|
  | [pending/](pending/) | Tarea no iniciada (⬜) o bloqueada (⛔) |
  | [in_progress/](in_progress/) | Al **empezar** a trabajarla (🔄). Solo una familia a la vez |
  | [done/](done/) | Al **terminarla** (✅), con todos sus pasos, criterios y subtareas cumplidos |

### Leyenda de estados

| Estado | Significado |
|---|---|
| ⬜ Pendiente | No iniciada |
| 🔄 En progreso | Se está trabajando |
| ✅ Terminada | Todos los pasos, criterios y subtareas cumplidos |
| ⛔ Bloqueada | Espera una decisión o a otra tarea |

## Decisiones pendientes (bloquean tareas)

- [x] **D1** El proyecto no es un repositorio git. ¿Lo inicializo para trabajar cada tarea en su rama? → **Sí**: `git init`, la tarea 01 queda como commit inicial en `main` (2026-10-26)
- [x] **D2** ¿Qué reproductor se usa? → **Video.js 10** (`@videojs/react`), personalizable y profesional (2026-10-26; al instalar Vidstack resultó deprecado, sustituido por su sucesor). Los formatos que WebView2 no decodifica (avi, algunos mkv) siguen ofreciendo "Abrir con el reproductor del sistema"; convertir con ffmpeg queda fuera del alcance por ahora

- [x] **D3** El skill de tareas pide arquitectura hexagonal (domain/application/infrastructure/ui), pero este proyecto usa `components/`, `hooks/`, `utils/` y en Rust `store.rs`/`scanner.rs`. ¿Las tareas 07 y 08 siguen la estructura actual (recomendado: son cambios pequeños) o se reestructura? → **Estructura actual** (2026-12-10)
- [x] **D4** ¿Cómo se ven los favoritos en la biblioteca? (a) primero en la grilla, (b) chip/pestaña "Favoritos" que filtra, (c) ambos (recomendado) → **(c) ambos** (2026-12-10)
- [x] **D5** ¿Qué colores lleva la paleta? Propuesta: azul (actual), violeta, verde, naranja, rosa y rojo. ¿El selector va solo en la barra de la biblioteca (recomendado) o también en el reproductor? → **Azul (actual), violeta, verde, naranja, rosa y rojo; selector solo en la barra de la biblioteca** (2026-12-10)
- [x] **D6** ¿La meta diaria se mide en **minutos** de estudio o en **número de clases**? → **Número de clases** (2026-12-10); el tiempo real se sigue registrando para el mapa y el resumen de la 10
- [x] **D7** ¿La app debe vivir en la **bandeja del sistema** (cerrar la ventana la oculta) e **iniciar con Windows**? → **Bandeja sí, activada por defecto; autoarranque opcional y desactivado por defecto** (2026-12-10)
- [x] **D8** ¿A qué hora por defecto llega el recordatorio diario? → **19:00, editable** (2026-12-10)
- [x] **D9** ¿Dónde va el interruptor "Voz clara"? (a) **botón propio en la barra de controles**, junto a subtítulos/ajustes, como el de modo cine (recomendado: un clic y estable) o (b) dentro del menú de ajustes (engranaje) de Video.js, que es interno del paquete y más frágil. Afecta a 13 y 14 → **(b) dentro del menú de configuración, como interruptor** (el usuario lo pide así, 2026-12-11); en la 14, "Quitar ruido" va como otro interruptor en el mismo menú
- [x] **D10** Tras usar "Voz clara" (13), ¿hace falta además quitar el ruido de fondo con RNNoise (14)? Se responde después de probar la 13. Bloquea 14 → **Sí**, tras probar la 13 (2026-12-11)
- [x] **D11** ¿La materia de cada clase se detecta sola por el nombre (corregible a mano) o solo se pone a mano? Afecta a 17 → **Sola por el nombre o la subcarpeta, corregible con clic derecho** (2026-12-20, la recomendada; el usuario pidió generar las tareas sin elegir). Al empezar la 17 conviene ver nombres de archivo reales para afinar la detección
- [x] **D12** Con el filtro por materia puesto, ¿qué viene al terminar una clase? Afecta a 18 → **La siguiente de la misma materia** (Mat. S1 → Mat. S2), no la siguiente del temario (2026-12-20)

## Tablero

| # | Tarea | Fase | Depende de | Estado |
|---|---|---|---|---|
| 01 | [Backend Rust: escaneo y persistencia](done/01_backend_rust.md) | 1 Base | ninguna | ✅ Terminada |
| 02 | [Base del frontend y biblioteca](done/02_biblioteca.md) | 2 Biblioteca | 01 | ✅ Terminada |
| 03 | [Reproductor: temario, visor y progreso](done/03_reproductor.md) | 3 Reproductor | 02 | ✅ Terminada |
| 04 | [Autoplay, velocidad, subtítulos y duraciones](done/04_experiencia_estudio.md) | 4 Experiencia | 03 | ✅ Terminada |
| 05 | [Pestañas: resumen, recursos y notas](done/05_pestanas_recursos_notas.md) | 5 Pestañas | 03 | ✅ Terminada |
| 06 | [Acabado visual e instalador](done/06_acabado_build.md) | 6 Cierre | 04, 05 | ✅ Terminada |
| 07 | [Cursos favoritos](done/07_cursos_favoritos.md) | 7 Personalización | 02 | ✅ Terminada |
| 08 | [Paleta de color de acento y botón "Agregar curso" más compacto](done/08_paleta_color_y_appbar.md) | 7 Personalización | 07 | ✅ Terminada |
| 09 | [Registro de estudio, meta diaria y racha](done/09_meta_diaria_y_racha.md) | 8 Motivación | 08 | ✅ Terminada |
| 10 | [Continuar en un clic, celebraciones y mapa de estudio](done/10_continuar_y_celebraciones.md) | 8 Motivación | 09 | ✅ Terminada |
| 11 | [Bandeja del sistema y recordatorios](done/11_bandeja_y_recordatorios.md) | 8 Motivación | 09 | ✅ Terminada |
| 12 | [Widget de escritorio](done/12_widget_escritorio.md) | 8 Motivación | 11 | ✅ Terminada |
| 13 | [Voz clara: realce de voz en el reproductor](done/13_voz_clara.md) | 9 Reproductor avanzado | 12 | ✅ Terminada |
| 14 | [Supresión de ruido con RNNoise (opcional)](done/14_supresion_ruido.md) | 9 Reproductor avanzado | 13 | ✅ Terminada |
| 15 | [Minijuegos de repaso con datos de prueba](done/15_minijuegos_repaso.md) | 10 Repaso | 14 | ✅ Terminada |
| 16 | [Quizzes por video, copiando y pegando con Claude](done/16_quizzes_por_video.md) | 10 Repaso | 15 | ✅ Terminada |
| 17 | [Materias: detectarlas y etiquetarlas](done/17_materias_detectar_y_etiquetar.md) | 11 Ciclos semanales | 16 | ✅ Terminada (falta probar un ciclo en la ventana real) |
| 18 | [Filtro por materia en el reproductor](done/18_filtro_por_materia.md) | 11 Ciclos semanales | 17 | ✅ Terminada |

## Cobertura del documento fuente

| Requisito del doc | Tarea |
|---|---|
| §1.1 Diálogo y arrastrar carpeta | 02 |
| §1.2–§1.4 Secciones, orden, títulos, tipos | 01 |
| §2.1–§2.2 Biblioteca | 02 |
| §3.1 Barra de progreso | 03 |
| §3.2 Temario lateral | 03 |
| §3.3 Visor por tipo | 03 |
| §3.4 Retomar y completar | 03 |
| §4.1 Siguiente automática | 04 |
| §4.2 Controles, velocidad, subtítulos | 04 |
| §4.3 Duraciones | 04 |
| §4.4 Formatos no soportados | 04 |
| §5.1 Resumen | 05 |
| §5.2 Recursos | 05 |
| §5.3 Notas | 05 |
| §6.1 Persistencia | 01, 03 |
| §7.1 Tema y estados | 06 |
| §7.2 Icono e instalador | 06 |
| Pedido 2026-12-10: cursos favoritos | 07 |
| Pedido 2026-12-10: paleta de color de acento | 08 |
| Pedido 2026-12-10: botón "Agregar curso" más pequeño | 08 |
| Pedido 2026-12-10 (procrastinación): meta diaria y racha | 09 |
| Pedido 2026-12-10 (procrastinación): continuar en un clic y "solo 5 minutos" | 10 |
| Pedido 2026-12-10 (procrastinación): celebraciones, mapa anual y resumen semanal | 10 |
| Pedido 2026-12-10 (procrastinación): recordatorios, bandeja y cursos abandonados | 11 |
| Pedido 2026-12-10: widget en el escritorio (racha, meta, continuar) | 12 |
| Pedido 2026-12-11: mejora de voces (paso alto, realce, compresor) | 13 |
| Pedido 2026-12-11: mejora de voces, fase 2 (supresión de ruido) | 14 |
| Pedido 2026-12-14: minijuegos para repasar las clases | 15 |
| Pedido 2026-12-14: un quiz por video, copiando y pegando con Claude | 16 |
| Pedido 2026-12-20: ciclo con carpetas por semana, sin formato nuevo de carga | 17 |
| Pedido 2026-12-20: etiquetar las clases por materia | 17 |
| Pedido 2026-12-20: filtrar por materia sin perder las demás clases | 18 |

## Diagrama de dependencias

```
01 → 02 → 03 ─┬→ 04 ─┬→ 06
              └→ 05 ─┘
02 → 07 → 08 → 09 ─┬→ 10
                   └→ 11 → 12 → 13 → 14 → 15 → 16 → 17 → 18
```

08 depende de 07 solo porque las dos tocan `Library.tsx` y la barra de la biblioteca; así no chocan.

09 depende de 08 solo para partir de su rama (también toca la `.appbar`). 10 y 11 dependen de 09 porque usan su registro de estudio; entre ellas son independientes. 12 depende de 11 porque usa su bandeja y sus ajustes en segundo plano.

13 depende de 12 solo para partir de su rama, que además lleva sin commitear las notas MD, las marcas de tiempo y los botones ±10 s del reproductor, que la 13 toca. 14 amplía la cadena de audio de la 13.

17 depende de 16 solo para partir de su rama. 18 usa la materia de cada clase que calcula la 17.
