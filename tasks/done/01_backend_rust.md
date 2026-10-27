# 01 · Backend Rust: escaneo de cursos y persistencia

**Estado:** ✅ Terminada
**Fase:** 1 Base · **Depende de:** ninguna · **Doc:** §1.2–§1.4, §6.1

## Objetivo
Proyecto Tauri 2 creado y un backend en Rust que lee la carpeta de un curso, guarda biblioteca y progreso, y expone comandos para la interfaz.

## Pasos

### Paso 1: Proyecto
- [x] Plantilla `create-tauri-app` react-ts en `C:\dev\mi-udemy`; plugins opener y dialog; feature `protocol-asset` en `src-tauri/Cargo.toml`
- [x] `tauri.conf.json`: nombre "Mi Udemy", ventana 1400×860, `assetProtocol` activo; capability `dialog:default`

### Paso 2: Escaneo y persistencia
- [x] `src-tauri/src/scanner.rs`: secciones, clases, subtítulos, recursos, orden natural, `clean_title`, id estable FNV-1a (§1.2–§1.4)
- [x] `src-tauri/src/store.rs`: `Store` con biblioteca y `Progress` en `data.json`, escritura atómica (§6.1)
- [x] `src-tauri/src/lib.rs`: comandos `open_course` (abre el scope del asset protocol a la carpeta), `get_library`, `remove_course`, `get_progress`, `save_progress`, `read_text_file`, `read_subtitle` (SRT→VTT), `open_external`, `reveal_in_folder`

### Paso 3: Verificación
- [x] `cargo test`: tests de `clean_title` y `natural_cmp` pasan
- [x] Código organizado: escaneo, persistencia y comandos en archivos separados
- [x] Commit: `feat(backend): escaneo de cursos y persistencia de progreso` (commit inicial en `main`, D1)

## Criterios de aceptación
- [x] El backend compila y los tests pasan
- [x] Los comandos están registrados en `generate_handler!`

## Bitácora
- 2026-10-26: `tauri dev` no encontraba cargo por una comilla suelta en el PATH del sistema (`C:\Program Files\GitHub CLI"`); se esquiva con `$env:Path = $env:Path -replace '"',''`.
- 2026-10-26: Scope del asset protocol vacío en config; se abre por curso con `allow_directory` en vez de `**`.
