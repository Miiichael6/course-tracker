mod cover;
mod history;
mod scanner;
mod store;

use std::fs;
use std::path::{Path, PathBuf};

use scanner::Course;
use history::RecentLecture;
use store::{LibraryItem, Progress, RecentItem, Store};
use tauri::{AppHandle, Manager, State};
use tauri_plugin_opener::OpenerExt;

const MAX_TEXT_BYTES: u64 = 5 * 1024 * 1024;

#[tauri::command]
fn open_course(app: AppHandle, store: State<Store>, path: String) -> Result<Course, String> {
    let course = scanner::scan(Path::new(&path))?;
    allow_files(&app, &path)?;
    store.touch_course(&course, cover::pick_video(&course))?;
    Ok(course)
}

/// Lets the webview stream videos/html/pdf/images from this folder through the asset protocol.
fn allow_files(app: &AppHandle, dir: impl AsRef<Path>) -> Result<(), String> {
    app.asset_protocol_scope().allow_directory(dir, true).map_err(|e| e.to_string())
}

fn covers_dir(app: &AppHandle) -> Result<PathBuf, String> {
    Ok(app.path().app_data_dir().map_err(|e| e.to_string())?.join("covers"))
}

#[tauri::command]
fn get_library(app: AppHandle, store: State<Store>) -> Result<Vec<LibraryItem>, String> {
    for root in store.roots_without_cover_video() {
        if let Ok(course) = scanner::scan(Path::new(&root)) {
            store.set_cover_video(&course.id, cover::pick_video(&course))?;
        }
    }
    let items = store.library();
    // The library shows covers before any course is opened.
    allow_files(&app, covers_dir(&app)?)?;
    for item in items.iter().filter(|i| i.exists) {
        allow_files(&app, &item.entry.root)?;
    }
    Ok(items)
}

#[tauri::command]
fn remove_course(app: AppHandle, store: State<Store>, id: String) -> Result<(), String> {
    cover::remove_custom(&covers_dir(&app)?, &id, None);
    store.remove(&id)
}

/// Sets the user's own cover image, or goes back to the automatic one with None.
#[tauri::command]
fn set_course_cover(app: AppHandle, store: State<Store>, id: String, image: Option<String>) -> Result<(), String> {
    let dir = covers_dir(&app)?;
    let saved = image.map(|source| cover::save_custom(&dir, &id, Path::new(&source))).transpose()?;
    cover::remove_custom(&dir, &id, saved.as_deref());
    store.set_cover_image(&id, saved.map(|p| p.to_string_lossy().into_owned()))
}

#[tauri::command]
fn set_course_favorite(store: State<Store>, id: String, favorite: bool) -> Result<(), String> {
    store.set_favorite(&id, favorite)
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
fn record_watched(store: State<Store>, lecture: RecentLecture) -> Result<(), String> {
    store.record_watched(lecture)
}

#[tauri::command]
fn get_recent(store: State<Store>) -> Vec<RecentItem> {
    store.recent()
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

/// Returns the subtitle as WebVTT, converting from SRT when needed. The format is told by the
/// content, since subtitles also come as ".txt".
#[tauri::command]
fn read_subtitle(path: String) -> Result<String, String> {
    let text = read_text_file(path)?;
    if text.trim_start().starts_with("WEBVTT") {
        return Ok(text);
    }
    let body: Vec<String> = text
        .replace("\r\n", "\n")
        .lines()
        .map(|line| if scanner::is_cue_timing(line) { line.replace(',', ".") } else { line.to_string() })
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

/// Without decorations Windows 11 may draw the window with square corners; ask DWM to round them.
/// Windows 10 doesn't support it and keeps square corners.
#[cfg(windows)]
fn round_corners(window: &tauri::WebviewWindow) {
    use windows::Win32::Graphics::Dwm::{DWMWA_WINDOW_CORNER_PREFERENCE, DWMWCP_ROUND, DwmSetWindowAttribute};

    let Ok(hwnd) = window.hwnd() else { return };
    let preference = DWMWCP_ROUND;
    // Best effort: a failure only leaves the corners square.
    let _ = unsafe {
        DwmSetWindowAttribute(
            hwnd,
            DWMWA_WINDOW_CORNER_PREFERENCE,
            std::ptr::from_ref(&preference).cast(),
            size_of_val(&preference) as u32,
        )
    };
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let dir = app.path().app_data_dir()?;
            app.manage(Store::load(dir.join("data.json")));
            #[cfg(windows)]
            if let Some(window) = app.get_webview_window("main") {
                round_corners(&window);
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            open_course,
            get_library,
            remove_course,
            set_course_cover,
            set_course_favorite,
            get_progress,
            save_progress,
            record_watched,
            get_recent,
            read_text_file,
            read_subtitle,
            open_external,
            reveal_in_folder
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
