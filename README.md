# Pirate Course Tracker

App de escritorio para estudiar cursos descargados en tu disco con una experiencia parecida a Udemy. Apuntas a una carpeta y la app la convierte en un curso con temario, reproductor, progreso, notas y recursos. No necesita conexión ni cuenta.

## Qué hace

- **Carga cursos desde carpetas.** Eliges la carpeta o la arrastras a la ventana. Cada subcarpeta es una sección y los archivos sueltos van a "General". Ordena de forma natural (`2` antes que `10`) y limpia los títulos (`001 - Bienvenida` → `Bienvenida`).
- **Biblioteca.** Muestra tus cursos con su progreso, portada, favoritos y un botón para continuar donde lo dejaste. Avisa si la carpeta de un curso ya no existe.
- **Reproductor.** Temario lateral con buscador y casillas de completada, y un visor para video, audio, HTML, PDF y texto o Markdown. Usa Video.js 10, con velocidad, subtítulos `.vtt`/`.srt`, modo cine y autoplay a la siguiente clase. Retoma el video donde lo dejaste, y la clase cuenta como completada al 90 %.
- **Audio.** "Voz clara" realza la voz y "Quitar ruido" suprime el ruido de fondo con RNNoise. Los dos interruptores están en el menú de ajustes del reproductor.
- **Pestañas bajo el visor:** resumen, recursos de la clase o la sección (con vista previa) y notas por clase con marcas de tiempo.
- **Motivación.** Meta diaria de clases, racha, mapa de estudio, celebraciones e historial.
- **Escritorio.** La app vive en la bandeja del sistema: al cerrar la ventana se oculta. Hay recordatorio diario (por defecto a las 19:00), widget de escritorio e inicio con Windows opcional, que arranca minimizada con `--minimized`.
- **Personalización:** color de acento y fondos para las clases de texto.

Los formatos que WebView2 no puede reproducir (avi y algunos mkv) se pueden abrir con el reproductor del sistema.

## Stack

| Capa | Tecnología |
|---|---|
| Shell de escritorio | [Tauri 2](https://tauri.app/) (WebView2 en Windows) |
| Frontend | React 19 + TypeScript + Vite |
| Reproductor | `@videojs/react` (Video.js 10) |
| Audio | Web Audio API + `@sapphi-red/web-noise-suppressor` (RNNoise) |
| Markdown / código | `marked` + `highlight.js` |
| Backend | Rust (escaneo de carpetas, persistencia, bandeja, recordatorios, widget) |

## Requisitos

- **Node.js** 20.19 o superior (lo pide Vite 8), con npm.
- **Rust** estable, instalado con [rustup](https://rustup.rs/). El crate usa `edition = "2024"`, así que necesitas Rust 1.85 o superior.
- **Prerrequisitos de Tauri para Windows:** Microsoft C++ Build Tools ("Desktop development with C++") y WebView2, que ya viene con Windows 11. Más detalles en la [guía oficial](https://tauri.app/start/prerequisites/).

## Cómo levantar el proyecto

```bash
npm install          # dependencias del frontend y la CLI de Tauri
npm run tauri dev    # abre la app de escritorio en modo desarrollo
```

`npm run tauri dev` arranca Vite en `http://localhost:1420` (puerto fijo, falla si está ocupado), compila el backend Rust y abre la ventana con recarga en caliente del frontend. La primera compilación de Rust tarda varios minutos y las siguientes son incrementales.

> `npm run dev` levanta solo el frontend en el navegador. Sirve para revisar estilos, pero los comandos de Tauri (escanear carpetas, guardar progreso, diálogos) no funcionan fuera de la app.

## Scripts

| Script | Qué hace |
|---|---|
| `npm run dev` | Levanta el servidor de Vite en el puerto 1420. Tauri lo lanza solo al hacer `tauri dev`. |
| `npm run build` | Revisa los tipos con `tsc` y genera el frontend en `dist/`. Tauri lo lanza solo antes de `tauri build`. |
| `npm run preview` | Sirve `dist/` para revisar el build del frontend. |
| `npm run tauri -- <cmd>` | Ejecuta la CLI de Tauri, por ejemplo `npm run tauri dev`, `npm run tauri build` o `npm run tauri icon`. |
| `npm run build:app` | Hace `tauri build` en release y luego ejecuta [scripts/copy-to-app.mjs](scripts/copy-to-app.mjs), que copia el `.exe` portable y el instalador NSIS (`*-setup.exe`) a `app/`. |

### Generar el ejecutable

```bash
npm run build:app
```

El resultado queda en `app/`, que no se versiona:

- `pirate-course-tracker.exe` es el ejecutable portable.
- `Pirate Course Tracker_<versión>_x64-setup.exe` es el instalador NSIS. Está en español y se instala solo para el usuario actual.

Los artefactos originales también quedan en `src-tauri/target/release/` y `src-tauri/target/release/bundle/nsis/`.

## Dónde guarda los datos

En la carpeta de datos de la app: `%APPDATA%\com.michael.miudemy\` en Windows.

- `data.json` guarda la biblioteca, el progreso, las posiciones, las duraciones, las notas, el registro de estudio y los ajustes.
- `covers/` guarda las portadas de los cursos.
- `backgrounds/` guarda los fondos para las clases de texto.

Borrar esa carpeta deja la app como recién instalada. Los cursos en sí nunca se tocan.

## Estructura

```
src/                  Frontend React
  components/         library/, player/, viewer/, tabs/, notes/, widget/, window/
  hooks/              Estado y lógica (progreso, meta diaria, atajos, preferencias…)
  audio/              Cadena de "Voz clara" y supresión de ruido (RNNoise)
  api.ts              Llamadas a los comandos de Tauri
src-tauri/            Backend Rust y configuración de Tauri
  src/scanner.rs      Convierte una carpeta en curso (secciones, clases, recursos, subtítulos)
  src/store.rs        Persistencia en data.json
  src/tray.rs         Bandeja del sistema
  src/reminder*.rs    Recordatorio diario
  src/widget*.rs      Widget de escritorio
  tauri.conf.json     Ventana, permisos y empaquetado
scripts/              Utilidades de build (copy-to-app.mjs)
public/               Icono y fondos
docs/concepto.md      Concepto original de la app
tasks/                Tablero de tareas del desarrollo (ver tasks/00_README.md)
```

## IDE recomendado

VS Code con las extensiones [Tauri](https://marketplace.visualstudio.com/items?itemName=tauri-apps.tauri-vscode) y [rust-analyzer](https://marketplace.visualstudio.com/items?itemName=rust-lang.rust-analyzer).
