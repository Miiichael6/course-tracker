mod scanner;
mod store;

use std::fs;
use std::path::Path;

use scanner::Course;
use store::{LibraryItem, Progress, Store};
use tauri::{AppHandle, Manager, State};
use tauri_plugin_opener::OpenerExt;

const MAX_TEXT_BYTES: u64 = 5 * 1024 * 1024;

#[tauri::command]
fn open_course(app: AppHandle, store: State<Store>, path: String) -> Result<Course, String> {
    let course = scanner::scan(Path::new(&path))?;
    // Let the webview stream videos/html/pdf from this folder through the asset protocol.
    app.asset_protocol_scope()
        .allow_directory(&path, true)
        .map_err(|e| e.to_string())?;
    store.touch_course(&course)?;
    Ok(course)
}

#[tauri::command]
fn get_library(store: State<Store>) -> Vec<LibraryItem> {
    store.library()
}

#[tauri::command]
fn remove_course(store: State<Store>, id: String) -> Result<(), String> {
    store.remove(&id)
}

#[tauri::command]
fn get_progress(store: State<Store>, id: String) -> Progress {
    store.progress(&id)
}

#[tauri::command]
fn save_progress(store: State<Store>, id: String, progress: Progress) -> Result<(), String> {
    store.save_progress(&id, progress)
}

#[tauri::command]
fn read_text_file(path: String) -> Result<String, String> {
    let size = fs::metadata(&path).map_err(|e| e.to_string())?.len();
    if size > MAX_TEXT_BYTES {
        return Err("El archivo es demasiado grande para previsualizarlo".into());
    }
    let bytes = fs::read(&path).map_err(|e| e.to_string())?;
    let text = String::from_utf8_lossy(&bytes);
    Ok(text.trim_start_matches('\u{feff}').to_string())
}

/// Returns the subtitle as WebVTT, converting from SRT when needed.
#[tauri::command]
fn read_subtitle(path: String) -> Result<String, String> {
    let text = read_text_file(path.clone())?;
    if path.to_lowercase().ends_with(".vtt") {
        return Ok(text);
    }
    let body: Vec<String> = text
        .replace("\r\n", "\n")
        .lines()
        .map(|line| if line.contains("-->") { line.replace(',', ".") } else { line.to_string() })
        .collect();
    Ok(format!("WEBVTT\n\n{}", body.join("\n")))
}

#[tauri::command]
fn open_external(app: AppHandle, path: String) -> Result<(), String> {
    app.opener().open_path(path, None::<&str>).map_err(|e| e.to_string())
}

#[tauri::command]
fn reveal_in_folder(app: AppHandle, path: String) -> Result<(), String> {
    app.opener().reveal_item_in_dir(path).map_err(|e| e.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let dir = app.path().app_data_dir()?;
            app.manage(Store::load(dir.join("data.json")));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            open_course,
            get_library,
            remove_course,
            get_progress,
            save_progress,
            read_text_file,
            read_subtitle,
            open_external,
            reveal_in_folder
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
