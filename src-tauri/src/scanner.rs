use serde::Serialize;
use std::cmp::Ordering;
use std::fs;
use std::io::Read;
use std::path::{Path, PathBuf};

use crate::i18n;

#[derive(Serialize, Clone, Copy, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum LectureKind {
    Video,
    Audio,
    Html,
    Pdf,
    Text,
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct Resource {
    pub name: String,
    pub path: String,
    pub ext: String,
    pub size: u64,
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct Subtitle {
    pub label: String,
    pub path: String,
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct Lecture {
    pub id: String,
    pub index: usize,
    pub title: String,
    pub kind: LectureKind,
    pub path: String,
    pub ext: String,
    pub subtitles: Vec<Subtitle>,
    /// A ".txt" named like this video or audio: its transcript, not a lecture of its own.
    pub transcript: Option<String>,
    pub resources: Vec<Resource>,
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct Section {
    pub id: String,
    pub index: usize,
    pub title: String,
    pub lectures: Vec<Lecture>,
    pub resources: Vec<Resource>,
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct Course {
    pub id: String,
    pub title: String,
    pub root: String,
    pub sections: Vec<Section>,
    pub total_lectures: usize,
}

enum FileClass {
    Lecture(LectureKind),
    Subtitle,
    Resource,
    Ignore,
}

fn classify(path: &Path) -> FileClass {
    let name = file_name(path);
    if name.starts_with('.') || name.eq_ignore_ascii_case("desktop.ini") || name.eq_ignore_ascii_case("thumbs.db") {
        return FileClass::Ignore;
    }
    match ext_of(path).as_str() {
        "mp4" | "webm" | "mkv" | "mov" | "m4v" | "avi" | "ogv" | "ts" => FileClass::Lecture(LectureKind::Video),
        "mp3" | "m4a" | "wav" | "ogg" | "flac" | "aac" | "opus" => FileClass::Lecture(LectureKind::Audio),
        "html" | "htm" => FileClass::Lecture(LectureKind::Html),
        "pdf" => FileClass::Lecture(LectureKind::Pdf),
        "md" | "txt" => FileClass::Lecture(LectureKind::Text),
        "vtt" | "srt" => FileClass::Subtitle,
        _ => FileClass::Resource,
    }
}

/// Stable FNV-1a hash so the course id survives restarts and Rust upgrades.
pub fn course_id(root: &Path) -> String {
    let normalized = root.to_string_lossy().replace('\\', "/").to_lowercase();
    let mut hash: u64 = 0xcbf29ce484222325;
    for b in normalized.trim_end_matches('/').bytes() {
        hash ^= b as u64;
        hash = hash.wrapping_mul(0x100000001b3);
    }
    format!("{hash:016x}")
}

/// Reads the course in `root`. The user's work folder, when it is inside the course, isn't part of it.
pub fn scan(root: &Path, work_folder: Option<&Path>) -> Result<Course, String> {
    if !root.is_dir() {
        return Err(i18n::t("No es una carpeta: {path}", &[("path", &root.to_string_lossy())]));
    }

    let skip = work_folder.filter(|folder| *folder != root && folder.starts_with(root) && !has_videos(folder));

    // Skip wrapper folders like "Curso/Curso/<secciones>".
    let mut base = root.to_path_buf();
    loop {
        let (dirs, files) = list_dir(&base, skip)?;
        let has_lectures = files.iter().any(|f| matches!(classify(f), FileClass::Lecture(_)));
        if !has_lectures && dirs.len() == 1 {
            base = dirs[0].clone();
        } else {
            break;
        }
    }

    let (dirs, root_files) = list_dir(&base, skip)?;
    let mut sections = Vec::new();
    let mut counter = 0usize;

    if let Some(section) = build_section(i18n::t("General", &[]), "__root__".into(), root_files, root, &mut counter) {
        sections.push(section);
    }
    for dir in dirs {
        let mut files = Vec::new();
        walk(&dir, skip, &mut files)?;
        files.sort_by(|a, b| natural_cmp(&rel(&dir, a), &rel(&dir, b)));
        let title = clean_title(&file_name(&dir));
        if let Some(section) = build_section(title, rel(root, &dir), files, root, &mut counter) {
            sections.push(section);
        }
    }
    for (i, s) in sections.iter_mut().enumerate() {
        s.index = i + 1;
    }

    Ok(Course {
        id: course_id(root),
        title: clean_title(&file_name(&base)),
        root: root.to_string_lossy().into_owned(),
        sections,
        total_lectures: counter,
    })
}

fn build_section(
    title: String,
    id: String,
    files: Vec<PathBuf>,
    root: &Path,
    counter: &mut usize,
) -> Option<Section> {
    let mut lectures: Vec<(PathBuf, Lecture)> = Vec::new();
    let mut subtitles = Vec::new();
    let mut transcripts = Vec::new();
    let mut resources = Vec::new();

    let media: Vec<PathBuf> = files
        .iter()
        .filter(|f| matches!(classify(f), FileClass::Lecture(LectureKind::Video | LectureKind::Audio)))
        .cloned()
        .collect();

    for f in files {
        if ext_of(&f) == "txt" && media_owner(&media, &f).is_some() {
            // A ".txt" with cue timings is shown over the video too, not only as its transcript.
            if looks_like_subtitles(&f) {
                subtitles.push(f.clone());
            }
            transcripts.push(f);
            continue;
        }
        match classify(&f) {
            FileClass::Lecture(kind) => {
                *counter += 1;
                let lecture = Lecture {
                    id: rel(root, &f),
                    index: *counter,
                    title: clean_title(&stem(&f)),
                    kind,
                    path: f.to_string_lossy().into_owned(),
                    ext: ext_of(&f),
                    subtitles: Vec::new(),
                    transcript: None,
                    resources: Vec::new(),
                };
                lectures.push((f, lecture));
            }
            FileClass::Subtitle => subtitles.push(f),
            FileClass::Resource => resources.push(f),
            FileClass::Ignore => {}
        }
    }

    // Subtitles and transcripts go to the media lecture whose file stem is the longest prefix of theirs.
    for sub in subtitles {
        let Some(owner) = media_owner(&media, &sub) else { continue };
        if let Some((p, lecture)) = lectures.iter_mut().find(|(p, _)| p == owner) {
            let rest = stem(&sub).to_lowercase()[stem(p).to_lowercase().len()..]
                .trim_matches(|c: char| !c.is_alphanumeric())
                .to_string();
            let label = if rest.is_empty() { i18n::t("Subtítulos", &[]) } else { rest };
            lecture.subtitles.push(Subtitle { label, path: sub.to_string_lossy().into_owned() });
        }
    }
    for text in transcripts {
        let owner = media_owner(&media, &text);
        if let Some((_, lecture)) = lectures.iter_mut().find(|(p, _)| Some(p) == owner) {
            // An exact name match ("003 Intro.txt") wins over a suffixed one ("003 Intro.en.txt").
            if lecture.transcript.is_none() || stem(&text).len() == stem(Path::new(&lecture.path)).len() {
                lecture.transcript = Some(text.to_string_lossy().into_owned());
            }
        }
    }

    // Resources sharing a lecture's number prefix ("003 codigo.zip" ~ "003 Intro.mp4") belong to it.
    let mut section_resources = Vec::new();
    for res in resources {
        let resource = to_resource(&res);
        let num = leading_number(&file_name(&res));
        let target = num.and_then(|n| {
            lectures
                .iter_mut()
                .find(|(p, _)| p.parent() == res.parent() && leading_number(&file_name(p)) == Some(n))
        });
        match target {
            Some((_, lecture)) => lecture.resources.push(resource),
            None => section_resources.push(resource),
        }
    }

    if lectures.is_empty() && section_resources.is_empty() {
        return None;
    }
    Some(Section {
        id,
        index: 0,
        title,
        lectures: lectures.into_iter().map(|(_, l)| l).collect(),
        resources: section_resources,
    })
}

/// How much of a ".txt" is read to tell subtitles from plain text.
const SNIFF_BYTES: u64 = 4096;

/// Whether a text file is SRT or WebVTT under another extension: it starts with "WEBVTT"
/// or has a cue timing line such as "00:01:02,500 --> 00:01:05,000".
fn looks_like_subtitles(path: &Path) -> bool {
    let mut head = Vec::new();
    let Ok(file) = fs::File::open(path) else { return false };
    if file.take(SNIFF_BYTES).read_to_end(&mut head).is_err() {
        return false;
    }
    let text = String::from_utf8_lossy(&head);
    let text = text.trim_start_matches('\u{feff}').trim_start();
    text.starts_with("WEBVTT") || text.lines().any(is_cue_timing)
}

/// "00:01:02,500 --> 00:01:05,000" (SRT) or "01:02.500 --> 01:05.000 align:start" (WebVTT).
pub fn is_cue_timing(line: &str) -> bool {
    let Some((start, end)) = line.split_once("-->") else { return false };
    let end = end.trim_start().split_whitespace().next().unwrap_or("");
    is_timestamp(start.trim()) && is_timestamp(end)
}

/// "00:01:02,500", "1:02:03.000" or "01:02.500".
fn is_timestamp(text: &str) -> bool {
    let Some((clock, millis)) = text.split_once([',', '.']) else { return false };
    let parts: Vec<&str> = clock.split(':').collect();
    millis.len() == 3
        && millis.chars().all(|c| c.is_ascii_digit())
        && (2..=3).contains(&parts.len())
        && parts.iter().all(|p| !p.is_empty() && p.len() <= 2 && p.chars().all(|c| c.is_ascii_digit()))
}

/// The video or audio whose stem is the longest prefix of `file`'s stem
/// ("003 Intro.mp4" owns "003 Intro.srt", "003 Intro.es.vtt" and "003 Intro.txt").
/// It is looked for in the file's own folder first, then in the one above, for courses
/// that keep them in a subfolder ("003 Intro.mp4" owns "Transcriptions/003 Intro.txt").
fn media_owner<'a>(media: &'a [PathBuf], file: &Path) -> Option<&'a PathBuf> {
    let file_stem = stem(file).to_lowercase();
    let folder = file.parent();
    let owner_in = |dir: Option<&Path>| {
        media
            .iter()
            .filter(|m| dir.is_some() && m.parent() == dir && file_stem.starts_with(&stem(m).to_lowercase()))
            .max_by_key(|m| stem(m).len())
    };
    owner_in(folder).or_else(|| owner_in(folder.and_then(Path::parent)))
}

fn to_resource(path: &Path) -> Resource {
    Resource {
        name: file_name(path),
        path: path.to_string_lossy().into_owned(),
        ext: ext_of(path),
        size: fs::metadata(path).map(|m| m.len()).unwrap_or(0),
    }
}

/// Whether a folder holds course videos: linking one as the work folder must not hide its lectures.
/// ".ts" doesn't count, since in a work folder it is TypeScript.
fn has_videos(dir: &Path) -> bool {
    let mut files = Vec::new();
    // An unreadable folder has nothing to show anyway.
    let _ = walk(dir, None, &mut files);
    files.iter().any(|f| ext_of(f) != "ts" && matches!(classify(f), FileClass::Lecture(LectureKind::Video)))
}

/// The folders (without `skip`) and files directly inside `dir`, in natural order.
fn list_dir(dir: &Path, skip: Option<&Path>) -> Result<(Vec<PathBuf>, Vec<PathBuf>), String> {
    let mut dirs = Vec::new();
    let mut files = Vec::new();
    let entries = fs::read_dir(dir).map_err(|e| {
        i18n::t("No se pudo leer {path}: {error}", &[("path", &dir.to_string_lossy()), ("error", &e.to_string())])
    })?;
    for entry in entries.flatten() {
        let path = entry.path();
        if file_name(&path).starts_with('.') || skip == Some(path.as_path()) {
            continue;
        }
        if path.is_dir() {
            dirs.push(path);
        } else {
            files.push(path);
        }
    }
    dirs.sort_by(|a, b| natural_cmp(&file_name(a), &file_name(b)));
    files.sort_by(|a, b| natural_cmp(&file_name(a), &file_name(b)));
    Ok((dirs, files))
}

fn walk(dir: &Path, skip: Option<&Path>, out: &mut Vec<PathBuf>) -> Result<(), String> {
    let (dirs, files) = list_dir(dir, skip)?;
    out.extend(files);
    for d in dirs {
        walk(&d, skip, out)?;
    }
    Ok(())
}

fn rel(root: &Path, path: &Path) -> String {
    path.strip_prefix(root).unwrap_or(path).to_string_lossy().replace('\\', "/")
}

fn file_name(path: &Path) -> String {
    path.file_name().map(|s| s.to_string_lossy().into_owned()).unwrap_or_default()
}

fn stem(path: &Path) -> String {
    path.file_stem().map(|s| s.to_string_lossy().into_owned()).unwrap_or_default()
}

fn ext_of(path: &Path) -> String {
    path.extension().map(|s| s.to_string_lossy().to_lowercase()).unwrap_or_default()
}

fn leading_number(s: &str) -> Option<u64> {
    let digits: String = s.chars().take_while(|c| c.is_ascii_digit()).collect();
    digits.parse().ok()
}

/// "001 - Bienvenida_al curso" -> "Bienvenida al curso". Keeps names like "2D Art".
pub fn clean_title(raw: &str) -> String {
    let digits = raw.chars().take_while(|c| c.is_ascii_digit()).count();
    let rest = &raw[digits..];
    let stripped = if digits > 0 && rest.starts_with([' ', '.', '_', '-', ')']) {
        rest.trim_start_matches([' ', '.', '_', '-', ')'])
    } else {
        raw
    };
    let title = stripped.replace('_', " ").trim().to_string();
    if title.is_empty() { raw.to_string() } else { title }
}

/// Compares strings so that "2 intro" < "10 intro".
pub fn natural_cmp(a: &str, b: &str) -> Ordering {
    let (a, b) = (a.to_lowercase(), b.to_lowercase());
    let mut ai = a.chars().peekable();
    let mut bi = b.chars().peekable();
    loop {
        match (ai.peek().copied(), bi.peek().copied()) {
            (None, None) => return Ordering::Equal,
            (None, _) => return Ordering::Less,
            (_, None) => return Ordering::Greater,
            (Some(x), Some(y)) if x.is_ascii_digit() && y.is_ascii_digit() => {
                let mut na = String::new();
                while let Some(c) = ai.peek().copied().filter(|c| c.is_ascii_digit()) {
                    na.push(c);
                    ai.next();
                }
                let mut nb = String::new();
                while let Some(c) = bi.peek().copied().filter(|c| c.is_ascii_digit()) {
                    nb.push(c);
                    bi.next();
                }
                let (ta, tb) = (na.trim_start_matches('0'), nb.trim_start_matches('0'));
                let ord = ta.len().cmp(&tb.len()).then_with(|| ta.cmp(tb));
                if ord != Ordering::Equal {
                    return ord;
                }
            }
            (Some(x), Some(y)) => {
                if x != y {
                    return x.cmp(&y);
                }
                ai.next();
                bi.next();
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn titles() {
        assert_eq!(clean_title("001 Bienvenida"), "Bienvenida");
        assert_eq!(clean_title("1. Introducción"), "Introducción");
        assert_eq!(clean_title("01 - Setup_del_entorno"), "Setup del entorno");
        assert_eq!(clean_title("2D Art"), "2D Art");
        assert_eq!(clean_title("42"), "42");
    }

    #[test]
    fn the_work_folder_is_not_a_section_unless_it_has_videos() {
        let dir = std::env::temp_dir().join(format!("pct-scan-work-{}", std::process::id()));
        let (section, extra, work) = (dir.join("01 Intro"), dir.join("02 Hooks"), dir.join("practica"));
        for folder in [&section, &extra, &work] {
            fs::create_dir_all(folder).unwrap();
        }
        for file in [section.join("001 Hola.mp4"), extra.join("002 Hooks.mp4"), work.join("app.ts"), work.join("README.md")] {
            fs::write(file, "x").unwrap();
        }
        let total = |folder: Option<&Path>| scan(&dir, folder).unwrap().total_lectures;
        let (unlinked, linked, with_videos, whole_course) = (total(None), total(Some(&work)), total(Some(&extra)), total(Some(&dir)));
        fs::remove_dir_all(&dir).ok();

        assert_eq!((unlinked, linked, with_videos, whole_course), (4, 2, 4, 4));
    }

    #[test]
    fn transcripts_attach_to_their_video() {
        let dir = std::env::temp_dir().join(format!("pct-scan-{}", std::process::id()));
        let section = dir.join("01 Intro");
        fs::create_dir_all(&section).unwrap();
        for name in ["001 Hola.mp4", "001 Hola.txt", "002 Notas.txt", "003 Video.mp4", "003 Video.es.txt"] {
            fs::write(section.join(name), "x").unwrap();
        }
        let course = scan(&dir, None).unwrap();
        fs::remove_dir_all(&dir).ok();

        let lectures = &course.sections[0].lectures;
        let titles: Vec<&str> = lectures.iter().map(|l| l.title.as_str()).collect();
        assert_eq!(titles, vec!["Hola", "Notas", "Video"]);
        assert!(lectures[0].transcript.as_deref().unwrap().ends_with("001 Hola.txt"));
        assert!(lectures[1].transcript.is_none());
        assert!(lectures[2].transcript.as_deref().unwrap().ends_with("003 Video.es.txt"));
        assert_eq!(course.total_lectures, 3);
    }

    #[test]
    fn transcripts_in_a_subfolder_attach_to_their_video() {
        let dir = std::env::temp_dir().join(format!("pct-scan-sub-{}", std::process::id()));
        let section = dir.join("06 Regresión");
        fs::create_dir_all(section.join("Transcriptions")).unwrap();
        fs::create_dir_all(dir.join("07 Otra")).unwrap();
        fs::write(dir.join("07 Otra/001 Otra.mp4"), "x").unwrap();
        for name in ["001 Intro.mp4", "002 Lineal.mp4", "Transcriptions/001 Intro.txt", "Transcriptions/002 Lineal.txt"] {
            fs::write(section.join(name), "x").unwrap();
        }
        let course = scan(&dir, None).unwrap();
        fs::remove_dir_all(&dir).ok();

        let lectures = &course.sections[0].lectures;
        assert_eq!(lectures.len(), 2);
        assert!(lectures[0].transcript.as_deref().unwrap().ends_with("001 Intro.txt"));
        assert!(lectures[1].transcript.as_deref().unwrap().ends_with("002 Lineal.txt"));
    }

    #[test]
    fn subtitle_text_files_become_subtitles_and_transcripts() {
        let dir = std::env::temp_dir().join(format!("pct-scan-srt-{}", std::process::id()));
        let section = dir.join("01 Intro");
        fs::create_dir_all(&section).unwrap();
        fs::create_dir_all(dir.join("02 Otra")).unwrap();
        fs::write(dir.join("02 Otra/001 Otra.mp4"), "x").unwrap();
        fs::write(section.join("001 Hola.mp4"), "x").unwrap();
        fs::write(section.join("001 Hola.txt"), "1\r\n00:00:01,000 --> 00:00:03,500\r\nHola a todos\r\n").unwrap();
        fs::write(section.join("002 Video.mp4"), "x").unwrap();
        fs::write(section.join("002 Video.txt"), "Hola a todos, hoy veremos --> flechas en el texto.").unwrap();
        let course = scan(&dir, None).unwrap();
        fs::remove_dir_all(&dir).ok();

        let lectures = &course.sections[0].lectures;
        assert_eq!(lectures.len(), 2);
        assert_eq!(lectures[0].subtitles.len(), 1);
        assert_eq!(lectures[0].subtitles[0].label, "Subtítulos");
        assert!(lectures[0].transcript.is_some());
        assert!(lectures[1].subtitles.is_empty());
        assert!(lectures[1].transcript.is_some());
    }

    #[test]
    fn cue_timings() {
        assert!(is_cue_timing("00:01:02,500 --> 00:01:05,000"));
        assert!(is_cue_timing("01:02.500 --> 01:05.000 align:start position:10%"));
        assert!(is_cue_timing("1:02:03.000-->1:02:04.000"));
        assert!(!is_cue_timing("a --> b"));
        assert!(!is_cue_timing("00:01:02 --> 00:01:05"));
    }

    #[test]
    fn natural_order() {
        let mut v = vec!["10 b", "2 a", "1 c", "01 d"];
        v.sort_by(|a, b| natural_cmp(a, b));
        assert_eq!(v, vec!["1 c", "01 d", "2 a", "10 b"]);
    }
}
