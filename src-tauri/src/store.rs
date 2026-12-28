use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};
use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;
use std::time::{SystemTime, UNIX_EPOCH};

use chrono::{NaiveDate, NaiveDateTime};

use crate::i18n;
use crate::daily_goal::{date_key, goal_summary, DailyGoal, GoalSummary};
use crate::history::{push_recent, RecentLecture};
use crate::json_file;
use crate::reminder::{due_reminder, is_valid_time, ReminderInputs, ReminderMessage, ReminderSettings};
use crate::scanner::Course;
use crate::study_log::{add_study, forget_course, StudyBatch, StudyDay};
use crate::widget_position::{Point, WidgetSettings};

#[derive(Serialize, Deserialize, Default, Clone)]
#[serde(rename_all = "camelCase", default)]
pub struct Progress {
    pub completed: Vec<String>,
    pub positions: HashMap<String, f64>,
    pub durations: HashMap<String, f64>,
    pub notes: HashMap<String, String>,
    pub last_lecture: Option<String>,
    /// Subjects set by hand, by lecture id ("" = no subject); the rest are detected in the UI.
    pub subjects: HashMap<String, String>,
}

#[derive(Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct LibraryEntry {
    pub id: String,
    /// Name taken from the folder, refreshed each time the course opens.
    pub title: String,
    /// Name the user gave the course; it wins over the folder's.
    #[serde(default)]
    pub custom_title: Option<String>,
    pub root: String,
    pub total_lectures: usize,
    pub added_at: u64,
    pub last_opened: u64,
    /// Video the automatic cover frame is taken from.
    #[serde(default)]
    pub cover_video: Option<String>,
    /// The user's own cover, copied into the app data folder.
    #[serde(default)]
    pub cover_image: Option<String>,
    #[serde(default)]
    pub favorite: bool,
    /// Folder where the user keeps their own notes and practice for this course, anywhere on disk.
    #[serde(default)]
    pub work_folder: Option<String>,
}

impl LibraryEntry {
    /// The name shown everywhere.
    fn display_title(&self) -> String {
        self.custom_title.clone().unwrap_or_else(|| self.title.clone())
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LibraryItem {
    #[serde(flatten)]
    pub entry: LibraryEntry,
    pub completed: usize,
    pub exists: bool,
}

/// A history entry with where the user left it, for "Últimos vistos".
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RecentItem {
    #[serde(flatten)]
    pub lecture: RecentLecture,
    pub course_title: String,
    pub root: String,
    pub exists: bool,
    pub position: f64,
    pub duration: f64,
    pub completed: bool,
}

#[derive(Serialize, Deserialize, Default)]
#[serde(default)]
struct Data {
    library: Vec<LibraryEntry>,
    progress: HashMap<String, Progress>,
    recent: Vec<RecentLecture>,
    study: Vec<StudyDay>,
    /// The library's daily goal, kept here so the reminder can check it with the window closed.
    daily_goal: Option<DailyGoal>,
    reminder: ReminderSettings,
    /// Local day ("AAAA-MM-DD") the last reminder went out.
    reminder_sent_on: Option<String>,
    widget: WidgetSettings,
    /// Language of the interface; None until a page first tells it.
    language: Option<String>,
}

pub struct Store {
    path: PathBuf,
    data: Mutex<Data>,
}

fn now() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0)
}

/// Drops completion and history for ids whose file is still on disk but is no longer a
/// lecture (e.g. a ".txt" now read as its video's transcript), so counts stay right.
/// Ids whose file is missing are kept, in case the drive or folder is just unavailable.
fn forget_reclassified(data: &mut Data, course: &Course) {
    let lectures: HashSet<&str> =
        course.sections.iter().flat_map(|s| s.lectures.iter().map(|l| l.id.as_str())).collect();
    let root = PathBuf::from(&course.root);
    let stale = |id: &str| !lectures.contains(id) && root.join(id).is_file();
    if let Some(progress) = data.progress.get_mut(&course.id) {
        progress.completed.retain(|id| !stale(id));
        if progress.last_lecture.as_deref().is_some_and(|id| stale(id)) {
            progress.last_lecture = None;
        }
    }
    data.recent.retain(|r| r.course_id != course.id || !stale(&r.lecture_id));
}

/// The daily goal with only the courses still in the library; a removed one just drops out.
fn tracked_goal(data: &Data) -> Option<DailyGoal> {
    data.daily_goal.as_ref().map(|goal| DailyGoal {
        course_ids: goal.course_ids.iter().filter(|id| data.library.iter().any(|e| &e.id == *id)).cloned().collect(),
        ..goal.clone()
    })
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
        json_file::write(&self.path, data)
    }

    pub fn touch_course(&self, course: &Course, cover_video: Option<String>) -> Result<(), String> {
        let mut data = self.data.lock().unwrap();
        let ts = now();
        match data.library.iter_mut().find(|e| e.id == course.id) {
            Some(e) => {
                e.title = course.title.clone();
                e.total_lectures = course.total_lectures;
                e.last_opened = ts;
                e.cover_video = cover_video;
            }
            None => data.library.push(LibraryEntry {
                id: course.id.clone(),
                title: course.title.clone(),
                custom_title: None,
                root: course.root.clone(),
                total_lectures: course.total_lectures,
                added_at: ts,
                last_opened: ts,
                cover_video,
                cover_image: None,
                favorite: false,
                work_folder: None,
            }),
        }
        forget_reclassified(&mut data, course);
        self.persist(&data)
    }

    pub fn library(&self) -> Vec<LibraryItem> {
        let data = self.data.lock().unwrap();
        let mut items: Vec<LibraryItem> = data
            .library
            .iter()
            .map(|e| LibraryItem {
                entry: LibraryEntry { title: e.display_title(), ..e.clone() },
                completed: data.progress.get(&e.id).map(|p| p.completed.len()).unwrap_or(0),
                exists: PathBuf::from(&e.root).is_dir(),
            })
            .collect();
        items.sort_by(|a, b| b.entry.last_opened.cmp(&a.entry.last_opened));
        items
    }

    /// Folders of courses saved before covers existed, to pick their cover video.
    pub fn roots_without_cover_video(&self) -> Vec<String> {
        let data = self.data.lock().unwrap();
        data.library
            .iter()
            .filter(|e| e.cover_video.is_none() && PathBuf::from(&e.root).is_dir())
            .map(|e| e.root.clone())
            .collect()
    }

    pub fn set_cover_video(&self, id: &str, video: Option<String>) -> Result<(), String> {
        self.update_entry(id, |e| e.cover_video = video)
    }

    pub fn set_cover_image(&self, id: &str, image: Option<String>) -> Result<(), String> {
        self.update_entry(id, |e| e.cover_image = image)
    }

    pub fn set_favorite(&self, id: &str, favorite: bool) -> Result<(), String> {
        self.update_entry(id, |e| e.favorite = favorite)
    }

    /// Names the course; None, a blank name or the folder's own name go back to the folder's.
    pub fn set_title(&self, id: &str, title: Option<String>) -> Result<(), String> {
        self.update_entry(id, |e| {
            e.custom_title = title.map(|t| t.trim().to_string()).filter(|t| !t.is_empty() && *t != e.title);
        })
    }

    /// The user's own name for a course, if it has one.
    pub fn custom_title(&self, id: &str) -> Option<String> {
        self.data.lock().unwrap().library.iter().find(|e| e.id == id)?.custom_title.clone()
    }

    /// Links the course to the user's own folder; None only forgets the link.
    pub fn set_work_folder(&self, id: &str, folder: Option<String>) -> Result<(), String> {
        self.update_entry(id, |e| e.work_folder = folder)
    }

    pub fn work_folder(&self, id: &str) -> Option<PathBuf> {
        self.data.lock().unwrap().library.iter().find(|e| e.id == id)?.work_folder.as_ref().map(PathBuf::from)
    }

    fn update_entry(&self, id: &str, change: impl FnOnce(&mut LibraryEntry)) -> Result<(), String> {
        let mut data = self.data.lock().unwrap();
        let entry = data.library.iter_mut().find(|e| e.id == id).ok_or_else(|| i18n::t("El curso no está en la biblioteca", &[]))?;
        change(entry);
        self.persist(&data)
    }

    pub fn remove(&self, id: &str) -> Result<(), String> {
        let mut data = self.data.lock().unwrap();
        data.library.retain(|e| e.id != id);
        data.progress.remove(id);
        data.recent.retain(|r| r.course_id != id);
        forget_course(&mut data.study, id);
        self.persist(&data)
    }

    pub fn record_watched(&self, mut lecture: RecentLecture) -> Result<(), String> {
        let mut data = self.data.lock().unwrap();
        lecture.watched_at = now();
        push_recent(&mut data.recent, lecture);
        self.persist(&data)
    }

    /// Latest lectures first, only of courses still in the library.
    pub fn recent(&self) -> Vec<RecentItem> {
        let data = self.data.lock().unwrap();
        data.recent
            .iter()
            .filter_map(|r| {
                let course = data.library.iter().find(|e| e.id == r.course_id)?;
                let progress = data.progress.get(&r.course_id);
                let lookup = |map: fn(&Progress) -> &HashMap<String, f64>| {
                    progress.and_then(|p| map(p).get(&r.lecture_id).copied()).unwrap_or(0.0)
                };
                Some(RecentItem {
                    lecture: r.clone(),
                    course_title: course.display_title(),
                    root: course.root.clone(),
                    exists: PathBuf::from(&course.root).is_dir(),
                    position: lookup(|p| &p.positions),
                    duration: lookup(|p| &p.durations),
                    completed: progress.is_some_and(|p| p.completed.contains(&r.lecture_id)),
                })
            })
            .collect()
    }

    /// Adds a batch of real study time (and lectures completed) to its course and local day.
    pub fn record_study(&self, batch: StudyBatch) -> Result<(), String> {
        let mut data = self.data.lock().unwrap();
        add_study(&mut data.study, batch)?;
        self.persist(&data)
    }

    /// Every studied day, oldest first.
    pub fn study_log(&self) -> Vec<StudyDay> {
        self.data.lock().unwrap().study.clone()
    }

    pub fn set_daily_goal(&self, goal: DailyGoal) -> Result<(), String> {
        let mut data = self.data.lock().unwrap();
        data.daily_goal = Some(goal);
        self.persist(&data)
    }

    pub fn language(&self) -> Option<String> {
        self.data.lock().unwrap().language.clone()
    }

    pub fn set_language(&self, language: String) -> Result<(), String> {
        let mut data = self.data.lock().unwrap();
        if data.language.as_ref() == Some(&language) {
            return Ok(());
        }
        data.language = Some(language);
        self.persist(&data)
    }

    pub fn reminder_settings(&self) -> ReminderSettings {
        self.data.lock().unwrap().reminder.clone()
    }

    pub fn set_reminder_settings(&self, settings: ReminderSettings) -> Result<(), String> {
        if !is_valid_time(&settings.time) {
            return Err(i18n::t("Hora de recordatorio no válida: {time}", &[("time", &settings.time)]));
        }
        let mut data = self.data.lock().unwrap();
        data.reminder = settings;
        self.persist(&data)
    }

    /// The reminder due at `now` (local time), counting only the goal's courses still in the library.
    pub fn due_reminder(&self, now: NaiveDateTime) -> Option<ReminderMessage> {
        let data = self.data.lock().unwrap();
        let goal = tracked_goal(&data);
        let inputs = ReminderInputs {
            settings: &data.reminder,
            last_sent: data.reminder_sent_on.as_deref(),
            goal: goal.as_ref(),
            log: &data.study,
        };
        due_reminder(now, &inputs)
    }

    /// Today's goal and streak, counting only the goal's courses still in the library.
    pub fn goal_summary(&self, today: NaiveDate) -> GoalSummary {
        let data = self.data.lock().unwrap();
        goal_summary(&data.study, tracked_goal(&data).as_ref(), today)
    }

    pub fn widget_settings(&self) -> WidgetSettings {
        self.data.lock().unwrap().widget
    }

    pub fn set_widget_visible(&self, visible: bool) -> Result<(), String> {
        let mut data = self.data.lock().unwrap();
        data.widget.visible = visible;
        self.persist(&data)
    }

    pub fn set_widget_position(&self, position: Point) -> Result<(), String> {
        let mut data = self.data.lock().unwrap();
        data.widget.position = Some(position);
        self.persist(&data)
    }

    pub fn mark_reminder_sent(&self, now: NaiveDateTime) -> Result<(), String> {
        let mut data = self.data.lock().unwrap();
        data.reminder_sent_on = Some(date_key(now.date()));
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

#[cfg(test)]
mod tests {
    use super::*;

    fn entry(id: &str) -> LibraryEntry {
        LibraryEntry {
            id: id.into(),
            title: "Curso".into(),
            custom_title: None,
            root: "C:/no/existe".into(),
            total_lectures: 1,
            added_at: 0,
            last_opened: 0,
            cover_video: None,
            cover_image: None,
            favorite: false,
            work_folder: None,
        }
    }

    fn store_with(id: &str) -> (Store, PathBuf) {
        let path = std::env::temp_dir().join(format!("pct-store-test-{id}-{}.json", std::process::id()));
        let store = Store { path: path.clone(), data: Mutex::new(Data { library: vec![entry(id)], ..Default::default() }) };
        (store, path)
    }

    fn is_favorite(store: &Store, id: &str) -> bool {
        store.data.lock().unwrap().library.iter().find(|e| e.id == id).unwrap().favorite
    }

    #[test]
    fn marks_and_unmarks_a_favorite_and_persists_it() {
        let (store, path) = store_with("fav");
        store.set_favorite("fav", true).unwrap();
        assert!(is_favorite(&store, "fav"));
        assert!(is_favorite(&Store::load(path.clone()), "fav"));
        store.set_favorite("fav", false).unwrap();
        assert!(!is_favorite(&store, "fav"));
        let _ = fs::remove_file(path);
    }

    #[test]
    fn remembers_and_forgets_the_work_folder() {
        let (store, path) = store_with("work");
        assert_eq!(store.work_folder("work"), None);
        store.set_work_folder("work", Some("D:/practicas/react".into())).unwrap();
        assert_eq!(Store::load(path.clone()).work_folder("work"), Some(PathBuf::from("D:/practicas/react")));
        store.set_work_folder("work", None).unwrap();
        assert_eq!(store.work_folder("work"), None);
        let _ = fs::remove_file(path);
    }

    #[test]
    fn favorite_of_an_unknown_course_is_an_error() {
        let (store, path) = store_with("known");
        assert!(store.set_favorite("missing", true).is_err());
        let _ = fs::remove_file(path);
    }

    #[test]
    fn a_renamed_course_keeps_its_name_when_opened_again() {
        let (store, path) = store_with("rename");
        store.set_title("rename", Some("  Seguridad  ".into())).unwrap();
        let course = Course {
            id: "rename".into(),
            title: "Grabaciones".into(),
            root: "C:/no/existe".into(),
            sections: Vec::new(),
            total_lectures: 1,
        };
        store.touch_course(&course, None).unwrap();
        let reloaded = Store::load(path.clone());
        assert_eq!(reloaded.library()[0].entry.title, "Seguridad");
        assert_eq!(reloaded.custom_title("rename").as_deref(), Some("Seguridad"));
        reloaded.set_title("rename", None).unwrap();
        assert_eq!(reloaded.library()[0].entry.title, "Grabaciones");
        let _ = fs::remove_file(path);
    }

    #[test]
    fn a_blank_name_or_the_folders_own_is_not_a_custom_title() {
        let (store, path) = store_with("blank");
        for name in ["   ", "Curso"] {
            store.set_title("blank", Some(name.into())).unwrap();
            assert_eq!(store.custom_title("blank"), None);
        }
        let _ = fs::remove_file(path);
    }

    #[test]
    fn study_batches_persist_across_loads() {
        let (store, path) = store_with("study");
        let batch = |lectures_completed| StudyBatch { date: "2026-12-10", course_id: "study", seconds: 30, lectures_completed };
        store.record_study(batch(0)).unwrap();
        store.record_study(batch(1)).unwrap();
        let log = Store::load(path.clone()).study_log();
        assert_eq!((log.len(), log[0].seconds, log[0].lectures_completed), (1, 60, 1));
        let _ = fs::remove_file(path);
    }

    #[test]
    fn data_saved_before_the_study_log_loads_with_an_empty_log() {
        let data: Data = serde_json::from_str(r#"{"library":[],"progress":{},"recent":[]}"#).unwrap();
        assert!(data.study.is_empty());
    }

    #[test]
    fn data_saved_before_reminders_loads_with_the_defaults() {
        let data: Data = serde_json::from_str(r#"{"library":[],"progress":{},"recent":[],"study":[]}"#).unwrap();
        assert_eq!(data.reminder, ReminderSettings::default());
        assert!(data.daily_goal.is_none() && data.reminder_sent_on.is_none());
    }

    #[test]
    fn a_sent_reminder_is_not_due_again_that_day_nor_for_removed_courses() {
        let (store, path) = store_with("goal");
        store.set_daily_goal(DailyGoal { unit: crate::daily_goal::GoalUnit::Lectures, amount: 1, course_ids: vec!["goal".into(), "gone".into()] }).unwrap();
        let evening = NaiveDateTime::parse_from_str("2026-12-10 20:00", "%Y-%m-%d %H:%M").unwrap();
        assert!(store.due_reminder(evening).is_some());
        store.mark_reminder_sent(evening).unwrap();
        assert!(Store::load(path.clone()).due_reminder(evening).is_none());
        let _ = fs::remove_file(path);
    }

    #[test]
    fn rejects_an_invalid_reminder_time() {
        let (store, path) = store_with("time");
        let settings = ReminderSettings { time: "19h".into(), ..Default::default() };
        assert!(store.set_reminder_settings(settings).is_err());
        let _ = fs::remove_file(path);
    }

    #[test]
    fn progress_saved_before_subjects_loads_without_manual_subjects() {
        let json = r#"{"completed":["a"],"positions":{},"durations":{},"notes":{},"lastLecture":"a"}"#;
        let progress: Progress = serde_json::from_str(json).unwrap();
        assert!(progress.subjects.is_empty());
        assert_eq!(progress.completed, vec!["a".to_string()]);
    }

    #[test]
    fn entries_saved_before_favorites_load_as_not_favorite() {
        let json = r#"{"id":"a","title":"T","root":"r","totalLectures":1,"addedAt":0,"lastOpened":0}"#;
        let entry: LibraryEntry = serde_json::from_str(json).unwrap();
        assert!(!entry.favorite);
        assert_eq!(entry.display_title(), "T");
    }
}
