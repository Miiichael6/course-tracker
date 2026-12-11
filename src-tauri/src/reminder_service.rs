//! Checks every minute whether the daily reminder is due and shows it as a system notification.
//! Runs in the Rust side so it works with the window hidden in the tray.

use std::thread;
use std::time::Duration;

use chrono::Local;
use tauri::{AppHandle, Manager};
use tauri_plugin_notification::NotificationExt;

use crate::store::Store;

const CHECK_INTERVAL: Duration = Duration::from_secs(60);

pub fn start(app: AppHandle) {
    thread::spawn(move || loop {
        send_if_due(&app);
        thread::sleep(CHECK_INTERVAL);
    });
}

fn send_if_due(app: &AppHandle) {
    let store = app.state::<Store>();
    let now = Local::now().naive_local();
    let Some(message) = store.due_reminder(now) else { return };
    // Marked as sent only once shown, so a notification that failed is tried again next minute.
    if app.notification().builder().title(&message.title).body(&message.body).show().is_ok() {
        // Best effort: if it can't be saved, at worst one more reminder goes out after a restart.
        let _ = store.mark_reminder_sent(now);
    }
}
