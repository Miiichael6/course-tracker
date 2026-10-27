use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;
use std::time::{SystemTime, UNIX_EPOCH};

use crate::scanner::Course;

#[derive(Serialize, Deserialize, Default, Clone)]
#[serde(rename_all = "camelCase", default)]
pub struct Progress {
    pub completed: Vec<String>,
    pub positions: HashMap<String, f64>,
    pub durations: HashMap<String, f64>,
    pub notes: HashMap<String, String>,
    pub last_lecture: Option<String>,
}

#[derive(Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct LibraryEntry {
    pub id: String,
    pub title: String,
    pub root: String,
    pub total_lectures: usize,
    pub added_at: u64,
    pub last_opened: u64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LibraryItem {
    #[serde(flatten)]
    pub entry: LibraryEntry,
    pub completed: usize,
    pub exists: bool,
}

#[derive(Serialize, Deserialize, Default)]
#[serde(default)]
struct Data {
    library: Vec<LibraryEntry>,
    progress: HashMap<String, Progress>,
}

pub struct Store {
    path: PathBuf,
    data: Mutex<Data>,
}

fn now() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0)
}

impl Store {
    pub fn load(path: PathBuf) -> Self {
        let data = fs::read_to_string(&path)
            .ok()
            .and_then(|s| serde_json::from_str(&s).ok())
            .unwrap_or_default();
        Self { path, data: Mutex::new(data) }
    }

    fn persist(&self, data: &Data) -> Result<(), String> {
        if let Some(dir) = self.path.parent() {
            fs::create_dir_all(dir).map_err(|e| e.to_string())?;
        }
        let json = serde_json::to_string(data).map_err(|e| e.to_string())?;
        let tmp = self.path.with_extension("json.tmp");
        fs::write(&tmp, json).map_err(|e| e.to_string())?;
        fs::rename(&tmp, &self.path).map_err(|e| e.to_string())
    }

    pub fn touch_course(&self, course: &Course) -> Result<(), String> {
        let mut data = self.data.lock().unwrap();
        let ts = now();
        match data.library.iter_mut().find(|e| e.id == course.id) {
            Some(e) => {
                e.title = course.title.clone();
                e.total_lectures = course.total_lectures;
                e.last_opened = ts;
            }
            None => data.library.push(LibraryEntry {
                id: course.id.clone(),
                title: course.title.clone(),
                root: course.root.clone(),
                total_lectures: course.total_lectures,
                added_at: ts,
                last_opened: ts,
            }),
        }
        self.persist(&data)
    }

    pub fn library(&self) -> Vec<LibraryItem> {
        let data = self.data.lock().unwrap();
        let mut items: Vec<LibraryItem> = data
            .library
            .iter()
            .map(|e| LibraryItem {
                entry: e.clone(),
                completed: data.progress.get(&e.id).map(|p| p.completed.len()).unwrap_or(0),
                exists: PathBuf::from(&e.root).is_dir(),
            })
            .collect();
        items.sort_by(|a, b| b.entry.last_opened.cmp(&a.entry.last_opened));
        items
    }

    pub fn remove(&self, id: &str) -> Result<(), String> {
        let mut data = self.data.lock().unwrap();
        data.library.retain(|e| e.id != id);
        data.progress.remove(id);
        self.persist(&data)
    }

    pub fn progress(&self, id: &str) -> Progress {
        self.data.lock().unwrap().progress.get(id).cloned().unwrap_or_default()
    }

    pub fn save_progress(&self, id: &str, progress: Progress) -> Result<(), String> {
        let mut data = self.data.lock().unwrap();
        data.progress.insert(id.to_string(), progress);
        self.persist(&data)
    }
}
