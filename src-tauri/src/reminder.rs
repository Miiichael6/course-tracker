//! When the daily reminder is due and what it says. Pure: the clock and the store come in as values.

use chrono::{NaiveDateTime, NaiveTime};
use serde::{Deserialize, Serialize};

use crate::daily_goal::{current_streak, date_key, day_progress, DailyGoal, GoalUnit};
use crate::study_log::StudyDay;

const TIME_FORMAT: &str = "%H:%M";
const DEFAULT_TIME: &str = "19:00";
const TITLE: &str = "Hora de estudiar";

/// What the user chose about the reminder and the window living in the tray.
#[derive(Serialize, Deserialize, Clone, PartialEq, Debug)]
#[serde(rename_all = "camelCase", default)]
pub struct ReminderSettings {
    pub enabled: bool,
    /// Local time, "HH:MM".
    pub time: String,
    /// Closing the window hides it in the tray instead of quitting.
    pub close_to_tray: bool,
}

impl Default for ReminderSettings {
    fn default() -> Self {
        Self { enabled: true, time: DEFAULT_TIME.into(), close_to_tray: true }
    }
}

pub fn is_valid_time(time: &str) -> bool {
    NaiveTime::parse_from_str(time, TIME_FORMAT).is_ok()
}

/// Everything the decision needs, read from the store at one moment.
pub struct ReminderInputs<'a> {
    pub settings: &'a ReminderSettings,
    /// Local day ("AAAA-MM-DD") the last reminder went out.
    pub last_sent: Option<&'a str>,
    /// The goal, with only the courses still in the library; None until the library first sets it.
    pub goal: Option<&'a DailyGoal>,
    pub log: &'a [StudyDay],
}

#[derive(PartialEq, Debug)]
pub struct ReminderMessage {
    pub title: String,
    pub body: String,
}

/// The reminder to send now, if any: at most one a day, from the chosen time on, and only while
/// today's goal is still unmet.
pub fn due_reminder(now: NaiveDateTime, inputs: &ReminderInputs) -> Option<ReminderMessage> {
    let settings = inputs.settings;
    let time = NaiveTime::parse_from_str(&settings.time, TIME_FORMAT).ok()?;
    let goal = inputs.goal.filter(|goal| !goal.course_ids.is_empty())?;
    let today = now.date();
    let already_sent = inputs.last_sent == Some(date_key(today).as_str());
    if !settings.enabled || now.time() < time || already_sent {
        return None;
    }
    let progress = day_progress(inputs.log, goal, today);
    if progress.met() {
        return None;
    }
    let streak = current_streak(inputs.log, goal, today);
    Some(ReminderMessage { title: TITLE.into(), body: reminder_body(streak, progress.remaining(), goal.unit) })
}

/// "1 clase", "3 clases", "20 min".
fn amount_text(amount: u32, unit: GoalUnit) -> String {
    match unit {
        GoalUnit::Lectures if amount == 1 => "1 clase".into(),
        GoalUnit::Lectures => format!("{amount} clases"),
        GoalUnit::Minutes => format!("{amount} min"),
    }
}

/// "Llevas 6 días seguidos 🔥, te falta 1 clase hoy", or without a streak, "Hoy te faltan 3 clases para tu meta".
fn reminder_body(streak: u32, remaining: u32, unit: GoalUnit) -> String {
    let lacks = if remaining == 1 && unit == GoalUnit::Lectures { "falta" } else { "faltan" };
    let amount = amount_text(remaining, unit);
    match streak {
        0 => format!("Hoy te {lacks} {amount} para tu meta"),
        1 => format!("Llevas 1 día de racha 🔥, te {lacks} {amount} hoy"),
        days => format!("Llevas {days} días seguidos 🔥, te {lacks} {amount} hoy"),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn at(stamp: &str) -> NaiveDateTime {
        NaiveDateTime::parse_from_str(stamp, "%Y-%m-%d %H:%M").unwrap()
    }

    fn goal() -> DailyGoal {
        DailyGoal { unit: GoalUnit::Lectures, amount: 3, course_ids: vec!["a".into()] }
    }

    fn day(date: &str, lectures_completed: u32) -> StudyDay {
        StudyDay { date: date.into(), course_id: "a".into(), seconds: 0, lectures_completed }
    }

    fn due(now: &str, settings: &ReminderSettings, last_sent: Option<&str>, log: &[StudyDay]) -> Option<ReminderMessage> {
        let goal = goal();
        due_reminder(at(now), &ReminderInputs { settings, last_sent, goal: Some(&goal), log })
    }

    #[test]
    fn nothing_before_the_chosen_time() {
        assert_eq!(due("2026-12-10 18:59", &ReminderSettings::default(), None, &[]), None);
    }

    #[test]
    fn reminds_from_the_chosen_time_on() {
        let message = due("2026-12-10 19:00", &ReminderSettings::default(), None, &[]).unwrap();
        assert_eq!(message.body, "Hoy te faltan 3 clases para tu meta");
    }

    #[test]
    fn only_once_a_day() {
        let settings = ReminderSettings::default();
        assert_eq!(due("2026-12-10 21:00", &settings, Some("2026-12-10"), &[]), None);
        assert!(due("2026-12-11 19:00", &settings, Some("2026-12-10"), &[]).is_some());
    }

    #[test]
    fn nothing_when_the_goal_is_met() {
        assert_eq!(due("2026-12-10 20:00", &ReminderSettings::default(), None, &[day("2026-12-10", 3)]), None);
    }

    #[test]
    fn nothing_when_disabled() {
        let settings = ReminderSettings { enabled: false, ..Default::default() };
        assert_eq!(due("2026-12-10 20:00", &settings, None, &[]), None);
    }

    #[test]
    fn nothing_without_tracked_courses() {
        let empty = DailyGoal { course_ids: vec![], ..goal() };
        let settings = ReminderSettings::default();
        let inputs = ReminderInputs { settings: &settings, last_sent: None, goal: Some(&empty), log: &[] };
        assert_eq!(due_reminder(at("2026-12-10 20:00"), &inputs), None);
        let inputs = ReminderInputs { goal: None, ..inputs };
        assert_eq!(due_reminder(at("2026-12-10 20:00"), &inputs), None);
    }

    #[test]
    fn the_message_tells_the_streak_and_what_is_left() {
        let log: Vec<StudyDay> = (4..=9).map(|d| day(&format!("2026-12-{d:02}"), 3)).chain([day("2026-12-10", 2)]).collect();
        let message = due("2026-12-10 19:30", &ReminderSettings::default(), None, &log).unwrap();
        assert_eq!(message.body, "Llevas 6 días seguidos 🔥, te falta 1 clase hoy");
    }

    #[test]
    fn validates_the_time() {
        assert!(is_valid_time("07:30"));
        assert!(!is_valid_time("25:00"));
        assert!(!is_valid_time("7pm"));
    }
}
