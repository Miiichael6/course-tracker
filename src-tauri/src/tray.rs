//! The tray icon, its menu, and the window hiding there instead of closing.

use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{App, AppHandle, Emitter, Manager, Window, WindowEvent};

use crate::store::Store;

pub const MAIN_WINDOW: &str = "main";
/// Tells the library to open the lecture its "Continuar" card shows.
const CONTINUE_EVENT: &str = "tray://continue-studying";
/// Tells the page the window went to the tray, so nothing keeps playing unseen.
const HIDDEN_EVENT: &str = "tray://hidden";
const TOOLTIP: &str = "Pirate Course Tracker";

const OPEN_ID: &str = "open";
const CONTINUE_ID: &str = "continue";
const QUIT_ID: &str = "quit";

pub fn create(app: &App) -> tauri::Result<()> {
    let open = MenuItem::with_id(app, OPEN_ID, "Abrir", true, None::<&str>)?;
    let resume = MenuItem::with_id(app, CONTINUE_ID, "Continuar estudiando", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, QUIT_ID, "Salir", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&open, &resume, &PredefinedMenuItem::separator(app)?, &quit])?;

    let mut tray = TrayIconBuilder::new()
        .tooltip(TOOLTIP)
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id().as_ref() {
            OPEN_ID => show_main_window(app),
            CONTINUE_ID => {
                show_main_window(app);
                // Best effort: without the library listening, the window just opens.
                let _ = app.emit(CONTINUE_EVENT, ());
            }
            QUIT_ID => app.exit(0),
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = event {
                show_main_window(tray.app_handle());
            }
        });
    if let Some(icon) = app.default_window_icon() {
        tray = tray.icon(icon.clone());
    }
    tray.build(app)?;
    Ok(())
}

/// Brings the main window back from the tray (or from minimized) and focuses it.
pub fn show_main_window(app: &AppHandle) {
    let Some(window) = app.get_webview_window(MAIN_WINDOW) else { return };
    // Best effort: each step failing only leaves the window where it was.
    let _ = window.unminimize();
    let _ = window.show();
    let _ = window.set_focus();
}

/// Closing the window hides it in the tray when the user chose so; "Salir" quits for real.
pub fn hide_on_close(window: &Window, event: &WindowEvent) {
    let WindowEvent::CloseRequested { api, .. } = event else { return };
    if window.state::<Store>().reminder_settings().close_to_tray {
        api.prevent_close();
        // Best effort: if hiding fails the window stays open; without the event, media keeps playing.
        let _ = window.hide();
        let _ = window.emit(HIDDEN_EVENT, ());
    }
}
