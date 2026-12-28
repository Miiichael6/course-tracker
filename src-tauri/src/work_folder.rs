//! The folder where the user practices and takes notes for a course: the app only keeps the link.

use std::path::{Path, PathBuf};
use std::process::Command;

use serde::Serialize;
use tauri::State;

use crate::app_icon;
use crate::i18n;
use crate::scanner::{self, Course};
use crate::store::Store;

#[derive(Serialize)]
pub struct WorkFolder {
    path: String,
    exists: bool,
}

/// A program that can open the folder.
#[derive(Serialize)]
pub struct FolderApp {
    name: String,
    path: String,
    /// Its own icon, as a data URL.
    icon: Option<String>,
}

/// Reads a course leaving out its work folder.
pub fn scan_course_at(store: &Store, root: &str) -> Result<Course, String> {
    let root = Path::new(root);
    scanner::scan(root, store.work_folder(&scanner::course_id(root)).as_deref())
}

#[tauri::command]
pub fn get_work_folder(store: State<Store>, id: String) -> Option<WorkFolder> {
    store.work_folder(&id).map(|path| WorkFolder { exists: path.is_dir(), path: path.to_string_lossy().into_owned() })
}

/// None forgets the link; the folder itself is never touched.
#[tauri::command]
pub fn set_work_folder(store: State<Store>, id: String, folder: Option<String>) -> Result<(), String> {
    store.set_work_folder(&id, folder)
}

/// The code editors and the terminal installed on this computer, then the programs the user added.
#[tauri::command(async)]
pub fn get_folder_apps(added: Vec<String>) -> Vec<FolderApp> {
    let installed = installed_apps().into_iter().map(|(name, path)| (name.to_string(), path)).collect();
    with_added(installed, added)
        .into_iter()
        .map(|(name, path)| FolderApp { name, icon: app_icon::data_url(&path), path: path.to_string_lossy().into_owned() })
        .collect()
}

/// Leaves out the added programs that are already in the list or no longer exist.
fn with_added(mut apps: Vec<(String, PathBuf)>, added: Vec<String>) -> Vec<(String, PathBuf)> {
    for path in added.into_iter().map(PathBuf::from) {
        let known = apps.iter().any(|(_, other)| other.as_os_str().eq_ignore_ascii_case(&path));
        // Not `exists`: the aliases of Store apps can't be followed.
        if known || path.symlink_metadata().is_err() {
            continue;
        }
        let name = path.file_stem().unwrap_or(path.as_os_str()).to_string_lossy().into_owned();
        apps.push((name, path));
    }
    apps
}

#[tauri::command]
pub fn open_folder_with(app: String, folder: String) -> Result<(), String> {
    let mut command = Command::new(&app);
    // Terminals start in the current folder; the rest take it as an argument.
    command.current_dir(&folder).args(folder_args(Path::new(&app), &folder));
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        /// The app has no console of its own to share with a console program.
        const CREATE_NEW_CONSOLE: u32 = 0x10;
        command.creation_flags(CREATE_NEW_CONSOLE);
    }
    command
        .spawn()
        .map(|_| ())
        .map_err(|e| i18n::t("No se pudo abrir con {app}: {error}", &[("app", &app), ("error", &e.to_string())]))
}

fn folder_args(app: &Path, folder: &str) -> Vec<String> {
    let name = app.file_stem().map(|s| s.to_string_lossy().to_lowercase()).unwrap_or_default();
    match name.as_str() {
        "wt" => vec!["-d".into(), ".".into()],
        "powershell" | "pwsh" | "cmd" => Vec::new(),
        _ => vec![folder.into()],
    }
}

#[cfg(windows)]
fn installed_apps() -> Vec<(&'static str, PathBuf)> {
    /// Editors by the link scheme each one registers when installed, which tells where it is.
    const EDITORS: [(&str, &str); 9] = [
        ("VS Code", "vscode"),
        ("VS Code Insiders", "vscode-insiders"),
        ("VSCodium", "vscodium"),
        ("Cursor", "cursor"),
        ("Windsurf", "windsurf"),
        ("Antigravity", "antigravity"),
        ("Kiro", "kiro"),
        ("Trae", "trae"),
        ("Zed", "zed"),
    ];
    let editor = |scheme: &str| {
        let key = windows_registry::CLASSES_ROOT.open(format!(r"{scheme}\shell\open\command")).ok()?;
        command_program(&key.get_string("").ok()?).filter(|path| path.is_file())
    };
    let mut apps: Vec<_> = EDITORS.iter().filter_map(|(name, scheme)| Some((*name, editor(scheme)?))).collect();

    let from = |variable: &str, rest: &str| std::env::var_os(variable).map(|dir| PathBuf::from(dir).join(rest));
    let terminals = [
        from("LOCALAPPDATA", r"Microsoft\WindowsApps\wt.exe"),
        from("SystemRoot", r"System32\WindowsPowerShell\v1.0\powershell.exe"),
    ];
    // Windows Terminal's is an alias that can't be followed, only seen.
    if let Some(terminal) = terminals.into_iter().flatten().find(|path| path.symlink_metadata().is_ok()) {
        apps.push(("Terminal", terminal));
    }
    apps
}

#[cfg(not(windows))]
fn installed_apps() -> Vec<(&'static str, PathBuf)> {
    Vec::new()
}

/// The program of a registered command: `"C:\Code\Code.exe" "--open-url" "%1"` -> `C:\Code\Code.exe`.
#[cfg(windows)]
fn command_program(command: &str) -> Option<PathBuf> {
    let command = command.trim();
    let program = match command.strip_prefix('"') {
        Some(quoted) => quoted.split('"').next()?,
        // Without quotes the path may have spaces, so it ends at its extension.
        None => &command[..command.to_ascii_lowercase().find(".exe")? + ".exe".len()],
    };
    Some(PathBuf::from(program))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[cfg(windows)]
    #[test]
    fn finds_the_program_of_a_registered_command() {
        let program = |command: &str| command_program(command);
        assert_eq!(program(r#""C:\VS Code\Code.exe" "--open-url" "--" "%1""#), Some(r"C:\VS Code\Code.exe".into()));
        assert_eq!(program(r"C:\Mis programas\Zed.EXE %1"), Some(r"C:\Mis programas\Zed.EXE".into()));
        assert_eq!(program("nada"), None);
    }

    #[test]
    fn added_programs_are_listed_once_and_only_if_they_exist() {
        let program = std::env::current_exe().unwrap();
        let path = program.to_string_lossy().into_owned();
        let missing = format!("{path}.missing");

        let apps = with_added(Vec::new(), vec![path.clone(), path.to_uppercase(), missing]);
        assert_eq!(apps, [(program.file_stem().unwrap().to_string_lossy().into_owned(), program.clone())]);

        let installed = vec![("Editor".to_string(), program)];
        assert_eq!(with_added(installed.clone(), vec![path]), installed);
    }

    #[test]
    fn terminals_do_not_take_the_folder_as_an_argument() {
        let args = |app: &str| folder_args(Path::new(app), "D:/react");
        assert_eq!(args("Code.exe"), ["D:/react"]);
        assert_eq!(args("wt.exe"), ["-d", "."]);
        assert!(args("PowerShell.exe").is_empty());
    }
}
