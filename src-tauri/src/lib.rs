mod app_icon;
mod background;
mod cover;
mod daily_goal;
mod history;
mod i18n;
mod json_file;
mod media_protocol;
mod quizzes;
mod reminder;
mod reminder_service;
mod scanner;
mod store;
mod study_log;
mod tray;
mod widget;
mod widget_position;
mod work_folder;

use std::fs;
use std::path::{Path, PathBuf};

use scanner::Course;
use history::RecentLecture;
use quizzes::Quizzes;
use store::{LibraryItem, Progress, RecentItem, Store};
use study_log::{StudyBatch, StudyDay};
use tauri::webview::NewWindowResponse;
use tauri::{AppHandle, Manager, State, WebviewWindow, WebviewWindowBuilder};
use tauri_plugin_opener::OpenerExt;

const MAX_TEXT_BYTES: u64 = 5 * 1024 * 1024;

/// The page tells its language on start; it is kept for the next launches, whose tray and reminder
/// come before any page.
#[tauri::command]
fn set_language(app: AppHandle, store: State<Store>, language: String) -> Result<(), String> {
    i18n::set_language(&language)?;
    tray::translate(&app);
    store.set_language(language)
}

#[tauri::command]
fn open_course(app: AppHandle, store: State<Store>, path: String) -> Result<Course, String> {
    let mut course = work_folder::scan_course_at(&store, &path)?;
    allow_files(&app, &path)?;
    store.touch_course(&course, cover::pick_video(&course))?;
    if let Some(title) = store.custom_title(&course.id) {
        course.title = title;
    }
    Ok(course)
}

/// Reads a course's structure without opening it (the library's "Continuar" card needs its sections).
#[tauri::command]
fn scan_course(store: State<Store>, path: String) -> Result<Course, String> {
    work_folder::scan_course_at(&store, &path)
}

/// Lets the webview stream videos/html/pdf/images from this folder through the asset protocol.
fn allow_files(app: &AppHandle, dir: impl AsRef<Path>) -> Result<(), String> {
    app.asset_protocol_scope().allow_directory(dir, true).map_err(|e| e.to_string())
}

fn covers_dir(app: &AppHandle) -> Result<PathBuf, String> {
    Ok(app.path().app_data_dir().map_err(|e| e.to_string())?.join("covers"))
}

fn backgrounds_dir(app: &AppHandle) -> Result<PathBuf, String> {
    Ok(app.path().app_data_dir().map_err(|e| e.to_string())?.join("backgrounds"))
}

fn quizzes_dir(app: &AppHandle) -> Result<PathBuf, String> {
    Ok(app.path().app_data_dir().map_err(|e| e.to_string())?.join("quizzes"))
}

/// Name the reading background is copied under (one at a time, like a course's own cover).
const READING_BACKGROUND: &str = "reading";

/// Copies the user's image as the background of text lectures and returns where it was saved.
#[tauri::command]
fn set_reading_background(app: AppHandle, source: String) -> Result<String, String> {
    let dir = backgrounds_dir(&app)?;
    let saved = cover::save_custom(&dir, READING_BACKGROUND, Path::new(&source))?;
    cover::remove_custom(&dir, READING_BACKGROUND, Some(&saved));
    allow_files(&app, &dir)?;
    Ok(saved.to_string_lossy().into_owned())
}

#[tauri::command]
fn get_library(app: AppHandle, store: State<Store>) -> Result<Vec<LibraryItem>, String> {
    for root in store.roots_without_cover_video() {
        if let Ok(course) = work_folder::scan_course_at(&store, &root) {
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
    store.remove(&id)?;
    quizzes::remove(&quizzes_dir(&app)?, &id)?;
    widget::notify_changed(&app);
    Ok(())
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

/// Renames a course in the app only (its folder is untouched); None goes back to the folder's name.
#[tauri::command]
fn set_course_title(app: AppHandle, store: State<Store>, id: String, title: Option<String>) -> Result<(), String> {
    store.set_title(&id, title)?;
    widget::notify_changed(&app);
    Ok(())
}

#[tauri::command]
fn get_progress(store: State<Store>, id: String) -> Progress {
    store.progress(&id)
}

/// The course's review quizzes by lecture id.
#[tauri::command]
fn get_quizzes(app: AppHandle, id: String) -> Result<Quizzes, String> {
    quizzes::load(&quizzes_dir(&app)?, &id)
}

#[tauri::command]
fn save_quizzes(app: AppHandle, id: String, quizzes: Quizzes) -> Result<(), String> {
    quizzes::save(&quizzes_dir(&app)?, &id, &quizzes)
}

/// Doesn't refresh the widget: the player saves every few seconds, and finished lectures already
/// reach it through `record_study`.
#[tauri::command]
fn save_progress(store: State<Store>, id: String, progress: Progress) -> Result<(), String> {
    store.save_progress(&id, progress)
}

#[tauri::command]
fn record_watched(app: AppHandle, store: State<Store>, lecture: RecentLecture) -> Result<(), String> {
    store.record_watched(lecture)?;
    widget::notify_changed(&app);
    Ok(())
}

#[tauri::command]
fn get_recent(store: State<Store>) -> Vec<RecentItem> {
    store.recent()
}

/// `date` is the frontend's local day ("AAAA-MM-DD"), so days split at the user's midnight.
#[tauri::command]
fn record_study(
    app: AppHandle,
    store: State<Store>,
    date: String,
    course_id: String,
    seconds: u64,
    lectures_completed: u32,
) -> Result<(), String> {
    store.record_study(StudyBatch { date: &date, course_id: &course_id, seconds, lectures_completed })?;
    widget::notify_changed(&app);
    Ok(())
}

#[tauri::command]
fn get_study_log(store: State<Store>) -> Vec<StudyDay> {
    store.study_log()
}

#[tauri::command]
fn read_text_file(path: String) -> Result<String, String> {
    let size = fs::metadata(&path).map_err(|e| e.to_string())?.len();
    if size > MAX_TEXT_BYTES {
        return Err(i18n::t("El archivo es demasiado grande para previsualizarlo", &[]));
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

/// Links that ask for a new window (target="_blank" in lessons, markdown and html) open in the
/// system browser instead of a bare webview window.
fn open_in_browser(app: AppHandle) -> impl Fn(tauri::Url, tauri::webview::NewWindowFeatures) -> NewWindowResponse<tauri::Wry> {
    move |url, _| {
        if matches!(url.scheme(), "http" | "https" | "mailto") {
            // Best effort: if no browser opens, the click just does nothing.
            let _ = app.opener().open_url(url.as_str(), None::<&str>);
        }
        NewWindowResponse::Deny
    }
}

/// The main window comes from tauri.conf.json (`create: false`) so it can get the link handler.
fn create_main_window(app: &tauri::App) -> tauri::Result<WebviewWindow> {
    let config = app
        .config()
        .app
        .windows
        .iter()
        .find(|window| window.label == tray::MAIN_WINDOW)
        .cloned()
        .expect("tauri.conf.json declares the main window");
    WebviewWindowBuilder::from_config(app.handle(), &config)?
        .on_new_window(open_in_browser(app.handle().clone()))
        .build()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(media_protocol::MediaIndex::default())
        .register_asynchronous_uri_scheme_protocol(media_protocol::SCHEME, media_protocol::handle)
        // First, so a second launch (Start menu, a click on the reminder) shows the running app instead.
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| tray::show_main_window(app)))
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            Some(vec![background::MINIMIZED_ARG]),
        ))
        .on_window_event(|window, event| {
            tray::hide_on_close(window, event);
            widget::on_window_event(window, event);
        })
        .setup(|app| {
            let dir = app.path().app_data_dir()?;
            let store = Store::load(dir.join("data.json"));
            if let Some(language) = store.language() {
                // Best effort: a language no longer available leaves the texts in Spanish.
                let _ = i18n::set_language(&language);
            }
            app.manage(store);
            tray::create(app)?;
            reminder_service::start(app.handle().clone());
            widget::restore(app.handle())?;
            // The text lectures' background image is shown before any command runs.
            allow_files(app.handle(), backgrounds_dir(app.handle())?)?;
            let window = create_main_window(app)?;
            #[cfg(windows)]
            round_corners(&window);
            #[cfg(not(windows))]
            let _ = window;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            set_language,
            open_course,
            scan_course,
            get_library,
            remove_course,
            set_course_cover,
            set_reading_background,
            set_course_favorite,
            set_course_title,
            work_folder::get_work_folder,
            work_folder::set_work_folder,
            work_folder::get_folder_apps,
            work_folder::open_folder_with,
            get_progress,
            save_progress,
            get_quizzes,
            save_quizzes,
            record_watched,
            get_recent,
            record_study,
            get_study_log,
            background::set_daily_goal,
            background::get_background_settings,
            background::set_background_settings,
            background::launched_minimized,
            widget::get_goal_summary,
            widget::save_widget_position,
            widget::continue_studying,
            widget::hide_widget,
            read_text_file,
            read_subtitle,
            open_external,
            reveal_in_folder
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
