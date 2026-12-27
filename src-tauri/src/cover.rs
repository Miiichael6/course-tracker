//! Course covers: the video the automatic cover frame comes from, and the user's own images,
//! copied into the app data folder so they survive the original file being moved or deleted.
//! The reading background of text lectures is copied the same way.

use std::fs;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

use crate::i18n;
use crate::scanner::{Course, LectureKind};

/// Hex digits of the course id used to pick its cover video.
const PICK_DIGITS: usize = 8;

/// Any video of the course, always the same one for the same course; None without videos.
pub fn pick_video(course: &Course) -> Option<String> {
    let videos: Vec<&str> = course
        .sections
        .iter()
        .flat_map(|s| &s.lectures)
        .filter(|l| l.kind == LectureKind::Video)
        .map(|l| l.path.as_str())
        .collect();
    if videos.is_empty() {
        return None;
    }
    let digits = &course.id[..PICK_DIGITS.min(course.id.len())];
    let seed = u64::from_str_radix(digits, 16).unwrap_or(0);
    Some(videos[(seed % videos.len() as u64) as usize].to_string())
}

/// Copies the chosen image as `<id>-<timestamp>.<ext>`; a new name on every change keeps the
/// webview from showing a cached old cover.
pub fn save_custom(dir: &Path, course_id: &str, source: &Path) -> Result<PathBuf, String> {
    fs::create_dir_all(dir).map_err(|e| e.to_string())?;
    let ext = source.extension().map(|e| e.to_string_lossy().to_lowercase()).unwrap_or_default();
    let stamp = SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_millis()).unwrap_or(0);
    let target = dir.join(format!("{course_id}-{stamp}.{ext}"));
    fs::copy(source, &target)
        .map_err(|e| i18n::t("No se pudo copiar la imagen: {error}", &[("error", &e.to_string())]))?;
    Ok(target)
}

/// Deletes the course's copied images except `keep`.
pub fn remove_custom(dir: &Path, course_id: &str, keep: Option<&Path>) {
    let Ok(entries) = fs::read_dir(dir) else { return };
    let prefix = format!("{course_id}-");
    for path in entries.flatten().map(|e| e.path()) {
        let is_course_cover = path.file_name().is_some_and(|n| n.to_string_lossy().starts_with(&prefix));
        if is_course_cover && Some(path.as_path()) != keep {
            let _ = fs::remove_file(&path);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::scanner::{Lecture, Section};

    fn lecture(path: &str, kind: LectureKind) -> Lecture {
        Lecture {
            id: path.into(),
            index: 0,
            title: path.into(),
            kind,
            path: path.into(),
            ext: String::new(),
            subtitles: Vec::new(),
            transcript: None,
            resources: Vec::new(),
        }
    }

    fn course(id: &str, lectures: Vec<Lecture>) -> Course {
        let section = Section { id: "s".into(), index: 1, title: "s".into(), lectures, resources: Vec::new() };
        Course { id: id.into(), title: "c".into(), root: "r".into(), sections: vec![section], total_lectures: 0 }
    }

    #[test]
    fn picks_the_same_video_for_the_same_course() {
        let lectures = vec![
            lecture("a.pdf", LectureKind::Pdf),
            lecture("b.mp4", LectureKind::Video),
            lecture("c.mp4", LectureKind::Video),
        ];
        assert_eq!(pick_video(&course("00000001aaaa", lectures)).as_deref(), Some("c.mp4"));
    }

    #[test]
    fn no_videos_no_cover_video() {
        assert_eq!(pick_video(&course("00000001", vec![lecture("a.pdf", LectureKind::Pdf)])), None);
    }

    #[test]
    fn replacing_a_cover_keeps_only_the_new_one() {
        let dir = std::env::temp_dir().join(format!("pct-covers-{}", std::process::id()));
        let source = dir.join("source.png");
        fs::create_dir_all(&dir).unwrap();
        fs::write(&source, b"png").unwrap();
        let first = save_custom(&dir, "abc", &source).unwrap();
        std::thread::sleep(std::time::Duration::from_millis(2));
        let second = save_custom(&dir, "abc", &source).unwrap();
        remove_custom(&dir, "abc", Some(&second));
        assert!(!first.exists() && second.exists() && source.exists());
        fs::remove_dir_all(&dir).unwrap();
    }
}
