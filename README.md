# Pirate Course Tracker

App de escritorio para estudiar cursos descargados en tu disco con una experiencia parecida a Udemy. Apuntas a una carpeta y la app la convierte en un curso con temario, reproductor, progreso, notas y recursos. No necesita conexión ni cuenta.

## Qué hace

- **Carga cursos desde carpetas.** Eliges la carpeta o la arrastras a la ventana. Cada subcarpeta es una sección y los archivos sueltos van a "General". Ordena de forma natural (`2` antes que `10`) y limpia los títulos (`001 - Bienvenida` → `Bienvenida`).
- **Biblioteca.** Muestra tus cursos con su progreso, portada, favoritos y un botón para continuar donde lo dejaste. Avisa si la carpeta de un curso ya no existe.
- **Guía de inicio.** Un recorrido opcional por la biblioteca la primera vez que se abre y otro al tener cursos. Se repite con el botón "?" de la barra. En desarrollo, "Inicio vacío" muestra la app como la ve alguien nuevo, sin tocar tus cursos.
- **Reproductor.** Temario lateral con buscador y casillas de completada, y un visor para video, audio, HTML, PDF y texto o Markdown. Usa Video.js 10, con velocidad, subtítulos `.vtt`/`.srt`, modo cine y autoplay a la siguiente clase. Retoma el video donde lo dejaste, y la clase cuenta como completada al 90 %.
- **Audio.** "Voz clara" realza la voz y "Quitar ruido" suprime el ruido de fondo con RNNoise. Los dos interruptores están en el menú de ajustes del reproductor.
- **Pestañas bajo el visor:** resumen, recursos de la clase o la sección (con vista previa) y notas por clase con marcas de tiempo.
- **Motivación.** Meta diaria de clases, racha, mapa de estudio, celebraciones e historial.
- **Escritorio.** La app vive en la bandeja del sistema: al cerrar la ventana se oculta. Hay recordatorio diario (por defecto a las 19:00), widget de escritorio e inicio con Windows opcional, que arranca minimizada con `--minimized`.
- **Personalización:** color de acento y fondos para las clases de texto.
- **Ocho idiomas:** español, inglés, portugués (Brasil), francés, italiano, ruso, indonesio y vietnamita. La primera vez usa el de tu sistema y se cambia desde la biblioteca.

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
| `npm run i18n` | Pone al día los diccionarios con los textos del código y dice cuáles faltan traducir. Con `-- --check` solo revisa. |
| `npm test` | Ejecuta las pruebas del frontend, incluida la que comprueba que no falte ninguna traducción. |
| `npm run preview` | Sirve `dist/` para revisar el build del frontend. |
| `npm run tauri -- <cmd>` | Ejecuta la CLI de Tauri, por ejemplo `npm run tauri dev`, `npm run tauri build` o `npm run tauri icon`. |
| `npm run build:app` | Hace `tauri build` en release y luego ejecuta [scripts/copy-to-app.mjs](scripts/copy-to-app.mjs), que copia el `.exe` portable y el instalador NSIS (`*-setup.exe`) a `app/`. |

### Generar el ejecutable

```bash
npm run build:app
```

El resultado queda en `app/`, que no se versiona:

- `pirate-course-tracker.exe` es el ejecutable portable.
- `Pirate Course Tracker_<versión>_x64-setup.exe` es el instalador NSIS. Está en los mismos idiomas que la app y se instala solo para el usuario actual.

Los artefactos originales también quedan en `src-tauri/target/release/` y `src-tauri/target/release/bundle/nsis/`.

## Idiomas

Los textos se escriben en español en el código, y ese mismo texto es la clave de su traducción. Los diccionarios de `src/i18n/locales/` los comparten la interfaz y Rust.

### Añadir un texto

1. Escríbelo dentro de la función que corresponda:

   | Caso | Código |
   |---|---|
   | Texto normal | `t("Abrir {title}", { title })` |
   | Cambia con un número | `tn("{n} clases", total)` |
   | Lleva elementos de React | `rich("Hoy llevas {done}", { done: <strong>2</strong> })` |
   | En Rust | `i18n::t("Hora de estudiar", &[])`, `i18n::tn("{n} clases", n)` |

2. Ejecuta `npm run i18n`: lo añade vacío a cada diccionario y quita los que ya no se usan.
3. Rellena los vacíos. `npm test` falla si queda alguno o si una traducción pierde un parámetro. Mientras tanto, la app muestra el texto en español.

El texto tiene que ir escrito dentro de la llamada, no en una variable, para que el script lo encuentre.

El idioma cambia sin recargar la app. Por eso, en una constante fuera de un componente el texto se guarda como función, `label: () => t("Azul")`, y un formato de fecha o número se crea con `perLanguage`. `npm test` avisa si un texto se queda fijo.

### Añadir un idioma

1. Crea `src/i18n/locales/<código>.json` con `{}` y ejecuta `npm run i18n` para llenarlo de textos por traducir.
2. Añade su fila en [src/i18n/languages.ts](src/i18n/languages.ts) y en `LOCALES` de [src-tauri/src/i18n.rs](src-tauri/src/i18n.rs). Si sus plurales no siguen la regla de uno y varios, ajusta también `plural_category` ahí.
3. Añádelo a `nsis.languages` en [src-tauri/tauri.conf.json](src-tauri/tauri.conf.json) para el instalador.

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
  i18n/               Traducciones: t(), tn(), rich() y un diccionario por idioma en locales/
  api.ts              Llamadas a los comandos de Tauri
src-tauri/            Backend Rust y configuración de Tauri
  src/scanner.rs      Convierte una carpeta en curso (secciones, clases, recursos, subtítulos)
  src/store.rs        Persistencia en data.json
  src/i18n.rs         Textos de Rust, con los mismos diccionarios
  src/tray.rs         Bandeja del sistema
  src/reminder*.rs    Recordatorio diario
  src/widget*.rs      Widget de escritorio
  tauri.conf.json     Ventana, permisos y empaquetado
scripts/              Utilidades (copy-to-app.mjs, i18n.mjs)
public/               Icono y fondos
docs/concepto.md      Concepto original de la app
tasks/                Tablero de tareas del desarrollo (ver tasks/00_README.md)
```

## IDE recomendado

VS Code con las extensiones [Tauri](https://marketplace.visualstudio.com/items?itemName=tauri-apps.tauri-vscode) y [rust-analyzer](https://marketplace.visualstudio.com/items?itemName=rust-lang.rust-analyzer).
