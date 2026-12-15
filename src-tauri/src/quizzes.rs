use std::fs;
use std::io::ErrorKind;
use std::path::{Path, PathBuf};

use serde_json::{Map, Value};

use crate::json_file;

/// Quizzes of a course by lecture id. Their shape belongs to the frontend (utils/review/quiz.ts).
pub type Quizzes = Map<String, Value>;

/// One file per course. Course ids are hexadecimal, so anything else can't name a file.
fn file(dir: &Path, course_id: &str) -> Result<PathBuf, String> {
    if course_id.is_empty() || !course_id.chars().all(|c| c.is_ascii_hexdigit()) {
        return Err("El identificador del curso no es válido".into());
    }
    Ok(dir.join(format!("{course_id}.json")))
}

/// An unreadable file is an error, not an empty list: saving over it would lose the quizzes.
pub fn load(dir: &Path, course_id: &str) -> Result<Quizzes, String> {
    match fs::read_to_string(file(dir, course_id)?) {
        Ok(json) => serde_json::from_str(&json).map_err(|e| format!("No se pudieron leer los quizzes guardados: {e}")),
        Err(e) if e.kind() == ErrorKind::NotFound => Ok(Quizzes::new()),
        Err(e) => Err(format!("No se pudieron leer los quizzes guardados: {e}")),
    }
}

pub fn save(dir: &Path, course_id: &str, quizzes: &Quizzes) -> Result<(), String> {
    json_file::write(&file(dir, course_id)?, quizzes)
}

pub fn remove(dir: &Path, course_id: &str) -> Result<(), String> {
    match fs::remove_file(file(dir, course_id)?) {
        Err(e) if e.kind() != ErrorKind::NotFound => Err(e.to_string()),
        _ => Ok(()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn temp_dir(name: &str) -> PathBuf {
        std::env::temp_dir().join(format!("pct-quizzes-{name}-{}", std::process::id()))
    }

    #[test]
    fn keeps_the_quizzes_of_each_course_apart_until_removed() {
        let dir = temp_dir("apart");
        let quizzes = Quizzes::from_iter([("a.mp4".to_string(), json!({ "status": "none", "reason": "Bienvenida" }))]);
        assert!(load(&dir, "00aa").unwrap().is_empty());
        save(&dir, "00aa", &quizzes).unwrap();
        assert_eq!(load(&dir, "00aa").unwrap(), quizzes);
        assert!(load(&dir, "00bb").unwrap().is_empty());
        remove(&dir, "00aa").unwrap();
        remove(&dir, "00aa").unwrap();
        assert!(load(&dir, "00aa").unwrap().is_empty());
        fs::remove_dir_all(&dir).unwrap();
    }

    #[test]
    fn a_broken_file_is_an_error() {
        let dir = temp_dir("broken");
        fs::create_dir_all(&dir).unwrap();
        fs::write(dir.join("00aa.json"), "{").unwrap();
        assert!(load(&dir, "00aa").is_err());
        fs::remove_dir_all(&dir).unwrap();
    }

    #[test]
    fn rejects_ids_that_are_not_a_course() {
        assert!(load(&temp_dir("ids"), "../data").is_err());
    }
}
