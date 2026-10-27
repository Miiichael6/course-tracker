# Pirate Course Tracker: concepto

App de escritorio para estudiar cursos guardados en disco con la experiencia de Udemy.
Stack: Tauri 2 + Vite + TypeScript + React (frontend) y Rust (backend).

## §1 Cargar un curso desde una carpeta
- §1.1 Elegir la carpeta con un diálogo o arrastrándola a la ventana.
- §1.2 Cada subcarpeta es una sección; los archivos sueltos en la raíz forman la sección "General". Se salta una carpeta envoltorio (`Curso/Curso/...`).
- §1.3 Orden natural (`2` antes que `10`) y títulos limpios (`001 - Bienvenida` → `Bienvenida`).
- §1.4 Clases: video, audio, html, pdf, texto (md/txt). Subtítulos `.vtt`/`.srt` asociados a su video. El resto de archivos son recursos de la clase (mismo número inicial) o de la sección.

## §2 Biblioteca
- §2.1 Lista de cursos agregados con su progreso, último abierto primero.
- §2.2 Continuar un curso, quitarlo de la biblioteca, avisar si la carpeta ya no existe.

## §3 Reproductor
- §3.1 Barra superior con el título y una barra de progreso del curso (X de Y clases, %).
- §3.2 Temario lateral: secciones plegables con progreso y duración, clases con casilla de completada, la clase actual resaltada, buscador.
- §3.3 Visor por tipo: video/audio, html, pdf, texto/markdown.
- §3.4 Retomar el video donde se dejó; la clase cuenta como completada al 90 % (documentos: al abrirlos); marcar/desmarcar a mano.

## §4 Experiencia de estudio
- §4.1 Al terminar, pasar a la siguiente con cuenta atrás cancelable (reproducción automática activable).
- §4.2 Anterior/siguiente, velocidad de reproducción, subtítulos. Reproductor: Video.js 10 (personalizable).
- §4.3 Duración de cada video, calculada en segundo plano.
- §4.4 Si el formato no se puede reproducir (mkv, avi…), ofrecer abrirlo con el reproductor del sistema.

## §5 Pestañas bajo el visor
- §5.1 Resumen: estadísticas del curso y datos de la clase actual.
- §5.2 Recursos: de la clase y de la sección; previsualizar (imagen, código, pdf), abrir con el sistema o mostrar en la carpeta.
- §5.3 Notas por clase, guardadas, con la lista de todas las notas del curso.

## §6 Persistencia
- §6.1 Biblioteca y progreso (completadas, posiciones, duraciones, notas, última clase) en `data.json` dentro de la carpeta de datos de la app.

## §7 Acabado
- §7.1 Tema claro estilo Udemy y oscuro automático; estados vacíos y de error.
- §7.2 Nombre e icono de la app; instalador con `tauri build`.
