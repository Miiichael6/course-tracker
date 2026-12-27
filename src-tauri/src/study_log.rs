use serde::{Deserialize, Serialize};

use crate::i18n;

/// What was studied of one course on one local day ("AAAA-MM-DD", as the frontend's clock says).
#[derive(Serialize, Deserialize, Clone, PartialEq, Debug)]
#[serde(rename_all = "camelCase")]
pub struct StudyDay {
    pub date: String,
    pub course_id: String,
    pub seconds: u64,
    pub lectures_completed: u32,
}

/// A batch of study to add to the log.
pub struct StudyBatch<'a> {
    pub date: &'a str,
    pub course_id: &'a str,
    pub seconds: u64,
    pub lectures_completed: u32,
}

/// Whether `date` looks like "AAAA-MM-DD", so a bad value can't corrupt the order of the log.
fn is_date_key(date: &str) -> bool {
    let bytes = date.as_bytes();
    bytes.len() == 10
        && bytes.iter().enumerate().all(|(i, b)| if i == 4 || i == 7 { *b == b'-' } else { b.is_ascii_digit() })
}

/// Adds the batch to its day and course, creating the entry if needed. Entries stay sorted by
/// date ("AAAA-MM-DD" sorts like the calendar) and then by course.
pub fn add_study(log: &mut Vec<StudyDay>, batch: StudyBatch) -> Result<(), String> {
    if !is_date_key(batch.date) {
        return Err(i18n::t("Fecha de estudio no válida: {date}", &[("date", batch.date)]));
    }
    let key = (batch.date, batch.course_id);
    match log.binary_search_by(|day| (day.date.as_str(), day.course_id.as_str()).cmp(&key)) {
        Ok(i) => {
            log[i].seconds += batch.seconds;
            log[i].lectures_completed += batch.lectures_completed;
        }
        Err(i) => log.insert(
            i,
            StudyDay {
                date: batch.date.to_string(),
                course_id: batch.course_id.to_string(),
                seconds: batch.seconds,
                lectures_completed: batch.lectures_completed,
            },
        ),
    }
    Ok(())
}

/// Drops the study of a course removed from the library.
pub fn forget_course(log: &mut Vec<StudyDay>, course_id: &str) {
    log.retain(|day| day.course_id != course_id);
}

#[cfg(test)]
mod tests {
    use super::*;

    fn day(date: &str, course_id: &str, seconds: u64, lectures_completed: u32) -> StudyDay {
        StudyDay { date: date.into(), course_id: course_id.into(), seconds, lectures_completed }
    }

    fn add(log: &mut Vec<StudyDay>, date: &str, course_id: &str, seconds: u64, lectures_completed: u32) -> Result<(), String> {
        add_study(log, StudyBatch { date, course_id, seconds, lectures_completed })
    }

    #[test]
    fn accumulates_within_the_same_day_and_course() {
        let mut log = Vec::new();
        add(&mut log, "2026-12-10", "a", 30, 0).unwrap();
        add(&mut log, "2026-12-10", "a", 45, 1).unwrap();
        assert_eq!(log, [day("2026-12-10", "a", 75, 1)]);
    }

    #[test]
    fn another_course_on_the_same_day_gets_its_own_entry() {
        let mut log = vec![day("2026-12-10", "b", 10, 0)];
        add(&mut log, "2026-12-10", "a", 20, 1).unwrap();
        assert_eq!(log, [day("2026-12-10", "a", 20, 1), day("2026-12-10", "b", 10, 0)]);
    }

    #[test]
    fn a_new_day_starts_its_own_entry() {
        let mut log = vec![day("2026-12-10", "a", 600, 2)];
        add(&mut log, "2026-12-11", "a", 30, 0).unwrap();
        assert_eq!(log, [day("2026-12-10", "a", 600, 2), day("2026-12-11", "a", 30, 0)]);
    }

    #[test]
    fn a_late_batch_for_an_earlier_day_keeps_the_order() {
        let mut log = vec![day("2026-12-09", "a", 10, 0), day("2026-12-11", "a", 10, 0)];
        add(&mut log, "2026-12-10", "a", 5, 1).unwrap();
        let dates: Vec<&str> = log.iter().map(|d| d.date.as_str()).collect();
        assert_eq!(dates, ["2026-12-09", "2026-12-10", "2026-12-11"]);
    }

    #[test]
    fn rejects_a_date_that_is_not_a_day_key() {
        let mut log = Vec::new();
        assert!(add(&mut log, "10/12/2026", "a", 30, 0).is_err());
        assert!(add(&mut log, "2026-12-1", "a", 30, 0).is_err());
        assert!(log.is_empty());
    }

    #[test]
    fn forgetting_a_course_keeps_the_others() {
        let mut log = vec![day("2026-12-10", "a", 10, 0), day("2026-12-10", "b", 10, 0)];
        forget_course(&mut log, "a");
        assert_eq!(log, [day("2026-12-10", "b", 10, 0)]);
    }
}
