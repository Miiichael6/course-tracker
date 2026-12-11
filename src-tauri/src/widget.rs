//! The desktop widget window: shown and hidden, placed on the desktop, and told when study changes.

use chrono::Local;
use tauri::{AppHandle, Emitter, Manager, PhysicalPosition, State, WebviewUrl, WebviewWindow, WebviewWindowBuilder, Window, WindowEvent};

use crate::daily_goal::GoalSummary;
use crate::store::Store;
use crate::tray;
use crate::widget_position::{widget_position, Area, Point, Size};

pub const WIDGET_WINDOW: &str = "widget";
/// Tells the widget to read the goal and the lecture to continue again.
const REFRESH_EVENT: &str = "widget://refresh";
const TITLE: &str = "Pirate Course Tracker · Widget";
/// Logical size: the card plus room for its shadow, which is drawn by the page.
const WIDTH: f64 = 340.0;
const HEIGHT: f64 = 168.0;

/// Opens the widget at startup when the user left it shown.
pub fn restore(app: &AppHandle) -> tauri::Result<()> {
    if app.state::<Store>().widget_settings().visible {
        open(app)?;
    }
    Ok(())
}

/// Shows or hides the widget and remembers the choice. Hiding closes its window, so the
/// widget's webview doesn't use memory while it isn't shown.
pub fn set_visible(app: &AppHandle, visible: bool) -> Result<(), String> {
    app.state::<Store>().set_widget_visible(visible)?;
    tray::check_widget_item(app, visible);
    match app.get_webview_window(WIDGET_WINDOW) {
        Some(window) if !visible => window.destroy().map_err(|e| e.to_string()),
        None if visible => open(app).map_err(|e| e.to_string()),
        _ => Ok(()),
    }
}

/// The page shows the window once painted (src/main.tsx), so it never flashes empty.
fn open(app: &AppHandle) -> tauri::Result<()> {
    if app.get_webview_window(WIDGET_WINDOW).is_some() {
        return Ok(());
    }
    let window = WebviewWindowBuilder::new(app, WIDGET_WINDOW, WebviewUrl::App("index.html".into()))
        .title(TITLE)
        .inner_size(WIDTH, HEIGHT)
        .resizable(false)
        .maximizable(false)
        .minimizable(false)
        .decorations(false)
        .transparent(true)
        .shadow(false)
        .always_on_bottom(true)
        .skip_taskbar(true)
        .focused(false)
        .visible(false)
        .build()?;
    place(&window, app.state::<Store>().widget_settings().position);
    Ok(())
}

/// Puts the window where the user left it, or in its default corner.
fn place(window: &WebviewWindow, saved: Option<Point>) {
    let Ok(size) = window.outer_size() else { return };
    let size = Size { width: size.width as i32, height: size.height as i32 };
    let Some(place) = widget_position(saved, size, &work_areas(window)) else { return };
    // Best effort: if it can't move, the widget stays where Windows put it.
    let _ = window.set_position(PhysicalPosition::new(place.x, place.y));
}

/// Every screen's work area, the main screen first.
fn work_areas(window: &WebviewWindow) -> Vec<Area> {
    let primary = window.primary_monitor().ok().flatten();
    let mut monitors = window.available_monitors().unwrap_or_default();
    if let Some(primary) = &primary {
        monitors.sort_by_key(|monitor| monitor.name() != primary.name());
    }
    monitors
        .iter()
        .map(|monitor| {
            let rect = monitor.work_area();
            Area {
                origin: Point { x: rect.position.x, y: rect.position.y },
                size: Size { width: rect.size.width as i32, height: rect.size.height as i32 },
            }
        })
        .collect()
}

/// Tells the widget, if shown, that what it displays may have changed.
pub fn notify_changed(app: &AppHandle) {
    // Best effort: without the event the widget catches up on its next periodic refresh.
    let _ = app.emit_to(WIDGET_WINDOW, REFRESH_EVENT, ());
}

/// Closing the widget some other way (Alt+F4) counts as hiding it.
pub fn on_window_event(window: &Window, event: &WindowEvent) {
    if window.label() != WIDGET_WINDOW || !matches!(event, WindowEvent::CloseRequested { .. }) {
        return;
    }
    let app = window.app_handle();
    // Best effort: if it can't be saved, the widget shows again on the next start.
    let _ = app.state::<Store>().set_widget_visible(false);
    tray::check_widget_item(app, false);
}

#[tauri::command]
pub fn get_goal_summary(store: State<Store>) -> GoalSummary {
    store.goal_summary(Local::now().date_naive())
}

/// `x` and `y` in physical pixels, as the window reports them when moved.
#[tauri::command]
pub fn save_widget_position(store: State<Store>, x: i32, y: i32) -> Result<(), String> {
    store.set_widget_position(Point { x, y })
}

/// The widget's own close button.
#[tauri::command]
pub fn hide_widget(app: AppHandle) -> Result<(), String> {
    set_visible(&app, false)
}

/// The widget's "Continuar": opens the app on the lecture the library's card shows.
#[tauri::command]
pub fn continue_studying(app: AppHandle) {
    tray::continue_studying(&app);
}
