use serde::{Deserialize, Serialize};

/// Entries kept in "Últimos vistos"; older ones drop off.
pub const MAX_RECENT: usize = 30;

/// A lecture the user opened, with what the library needs to show it without scanning the course.
#[derive(Serialize, Deserialize, Clone, PartialEq, Debug)]
#[serde(rename_all = "camelCase")]
pub struct RecentLecture {
    pub course_id: String,
    pub lecture_id: String,
    pub title: String,
    pub section: String,
    pub kind: String,
    /// Set by the store when the visit is recorded.
    #[serde(default)]
    pub watched_at: u64,
}

/// Puts the lecture first, dropping its previous visit and whatever no longer fits.
pub fn push_recent(history: &mut Vec<RecentLecture>, lecture: RecentLecture) {
    history.retain(|r| !(r.course_id == lecture.course_id && r.lecture_id == lecture.lecture_id));
    history.insert(0, lecture);
    history.truncate(MAX_RECENT);
}

#[cfg(test)]
mod tests {
    use super::*;

    fn lecture(course: &str, id: &str, at: u64) -> RecentLecture {
        RecentLecture {
            course_id: course.into(),
            lecture_id: id.into(),
            title: id.into(),
            section: "s".into(),
            kind: "video".into(),
            watched_at: at,
        }
    }

    #[test]
    fn newest_goes_first() {
        let mut history = vec![lecture("c", "a", 1)];
        push_recent(&mut history, lecture("c", "b", 2));
        assert_eq!(history.iter().map(|r| r.lecture_id.as_str()).collect::<Vec<_>>(), ["b", "a"]);
    }

    #[test]
    fn revisit_moves_instead_of_duplicating() {
        let mut history = vec![lecture("c", "b", 2), lecture("c", "a", 1)];
        push_recent(&mut history, lecture("c", "a", 3));
        assert_eq!(history, [lecture("c", "a", 3), lecture("c", "b", 2)]);
    }

    #[test]
    fn same_lecture_id_in_another_course_is_kept() {
        let mut history = vec![lecture("x", "a", 1)];
        push_recent(&mut history, lecture("y", "a", 2));
        assert_eq!(history.len(), 2);
    }

    #[test]
    fn keeps_at_most_the_limit() {
        let mut history = Vec::new();
        for i in 0..MAX_RECENT as u64 + 5 {
            push_recent(&mut history, lecture("c", &i.to_string(), i));
        }
        assert_eq!(history.len(), MAX_RECENT);
        assert_eq!(history[0].lecture_id, (MAX_RECENT + 4).to_string());
    }
}
