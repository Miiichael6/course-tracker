//! Commands for what runs in the background: the daily goal the reminder checks, the reminder and
//! tray settings, the desktop widget, and starting with Windows.

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, State};
use tauri_plugin_autostart::ManagerExt;

use crate::daily_goal::DailyGoal;
use crate::reminder::ReminderSettings;
use crate::store::Store;
use crate::widget;

/// Argument the autostart entry launches the app with, so it starts in the tray.
pub const MINIMIZED_ARG: &str = "--minimized";

/// The settings as the library edits them; starting with Windows lives in the system, not the store.
#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BackgroundSettings {
    #[serde(flatten)]
    reminder: ReminderSettings,
    start_with_windows: bool,
    show_widget: bool,
}

#[tauri::command]
pub fn set_daily_goal(app: AppHandle, store: State<Store>, goal: DailyGoal) -> Result<(), String> {
    store.set_daily_goal(goal)?;
    widget::notify_changed(&app);
    Ok(())
}

#[tauri::command]
pub fn get_background_settings(app: AppHandle, store: State<Store>) -> BackgroundSettings {
    BackgroundSettings {
        reminder: store.reminder_settings(),
        start_with_windows: app.autolaunch().is_enabled().unwrap_or(false),
        show_widget: store.widget_settings().visible,
    }
}

#[tauri::command]
pub fn set_background_settings(app: AppHandle, store: State<Store>, settings: BackgroundSettings) -> Result<(), String> {
    store.set_reminder_settings(settings.reminder)?;
    if store.widget_settings().visible != settings.show_widget {
        widget::set_visible(&app, settings.show_widget)?;
    }
    let autostart = app.autolaunch();
    if autostart.is_enabled().unwrap_or(false) == settings.start_with_windows {
        return Ok(());
    }
    let changed = if settings.start_with_windows { autostart.enable() } else { autostart.disable() };
    changed.map_err(|e| e.to_string())
}

/// Whether Windows launched the app at sign-in, so the window stays in the tray.
#[tauri::command]
pub fn launched_minimized() -> bool {
    std::env::args().any(|arg| arg == MINIMIZED_ARG)
}
