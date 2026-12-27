//! The tray icon, its menu, and the window hiding there instead of closing.

use tauri::menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{App, AppHandle, Emitter, Manager, Window, WindowEvent, Wry};

use crate::i18n;
use crate::store::Store;
use crate::widget;

pub const MAIN_WINDOW: &str = "main";
/// Tells the library to open the lecture its "Continuar" card shows.
const CONTINUE_EVENT: &str = "tray://continue-studying";
/// Tells the page the window went to the tray, so nothing keeps playing unseen.
const HIDDEN_EVENT: &str = "tray://hidden";
const TOOLTIP: &str = "Pirate Course Tracker";

const OPEN_ID: &str = "open";
const CONTINUE_ID: &str = "continue";
const WIDGET_ID: &str = "widget";
const QUIT_ID: &str = "quit";

/// The menu's items, kept so their texts follow the language, and the widget check follows the
/// widget when the settings show or hide it.
struct TrayItems {
    open: MenuItem<Wry>,
    resume: MenuItem<Wry>,
    widget: CheckMenuItem<Wry>,
    quit: MenuItem<Wry>,
}

pub fn create(app: &App) -> tauri::Result<()> {
    let open = MenuItem::with_id(app, OPEN_ID, "", true, None::<&str>)?;
    let resume = MenuItem::with_id(app, CONTINUE_ID, "", true, None::<&str>)?;
    let widget_shown = app.state::<Store>().widget_settings().visible;
    let widget = CheckMenuItem::with_id(app, WIDGET_ID, "", true, widget_shown, None::<&str>)?;
    let quit = MenuItem::with_id(app, QUIT_ID, "", true, None::<&str>)?;
    let separator = PredefinedMenuItem::separator(app)?;
    let menu = Menu::with_items(app, &[&open, &resume, &widget, &separator, &quit])?;
    app.manage(TrayItems { open, resume, widget, quit });
    translate(app.handle());

    let mut tray = TrayIconBuilder::new()
        .tooltip(TOOLTIP)
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id().as_ref() {
            OPEN_ID => show_main_window(app),
            CONTINUE_ID => continue_studying(app),
            WIDGET_ID => {
                // The check already flipped itself; the widget follows it. Best effort: if the
                // choice can't be saved, the widget still changes for this session.
                let shown = app.state::<TrayItems>().widget.is_checked().unwrap_or(false);
                let _ = widget::set_visible(app, shown);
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

/// Writes the menu in the current language.
pub fn translate(app: &AppHandle) {
    let items = app.state::<TrayItems>();
    // Best effort: an item that can't change keeps its previous text.
    let _ = items.open.set_text(i18n::t("Abrir", &[]));
    let _ = items.resume.set_text(i18n::t("Continuar estudiando", &[]));
    let _ = items.widget.set_text(i18n::t("Widget en el escritorio", &[]));
    let _ = items.quit.set_text(i18n::t("Salir", &[]));
}

/// Opens the main window on the lecture the library's "Continuar" card shows.
pub fn continue_studying(app: &AppHandle) {
    show_main_window(app);
    // Best effort: without the library listening, the window just opens.
    let _ = app.emit(CONTINUE_EVENT, ());
}

/// Keeps the menu's widget check in step with the widget.
pub fn check_widget_item(app: &AppHandle, shown: bool) {
    if let Some(items) = app.try_state::<TrayItems>() {
        // Best effort: a wrong check only means one more click to get the wanted state.
        let _ = items.widget.set_checked(shown);
    }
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
    if window.label() != MAIN_WINDOW {
        return;
    }
    if window.state::<Store>().reminder_settings().close_to_tray {
        api.prevent_close();
        // Best effort: if hiding fails the window stays open; without the event, media keeps playing.
        let _ = window.hide();
        let _ = window.emit(HIDDEN_EVENT, ());
    }
}
