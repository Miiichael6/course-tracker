//! The daily goal as the reminder needs it: today's progress and the current streak. Mirrors
//! `src/utils/streak.ts`, which the library uses to draw the ring; both must count the same way.

use std::collections::{HashMap, HashSet};

use chrono::{Datelike, Days, NaiveDate};
use serde::{Deserialize, Serialize};

use crate::study_log::StudyDay;

const SECONDS_PER_MINUTE: u64 = 60;
/// Days per ISO week that may go unmet without breaking the streak.
const REST_DAYS_PER_WEEK: u32 = 1;
const DATE_FORMAT: &str = "%Y-%m-%d";

#[derive(Serialize, Deserialize, Clone, Copy, PartialEq, Debug)]
#[serde(rename_all = "camelCase")]
pub enum GoalUnit {
    Lectures,
    Minutes,
}

/// How much to study each day and in which courses, as the library last set it.
#[derive(Serialize, Deserialize, Clone, PartialEq, Debug)]
#[serde(rename_all = "camelCase")]
pub struct DailyGoal {
    pub unit: GoalUnit,
    pub amount: u32,
    pub course_ids: Vec<String>,
}

#[derive(Clone, Copy, PartialEq, Debug)]
pub struct DayProgress {
    /// In the goal's unit: lectures, or whole minutes.
    pub done: u32,
    pub goal: u32,
}

impl DayProgress {
    pub fn met(&self) -> bool {
        self.done >= self.goal
    }

    pub fn remaining(&self) -> u32 {
        self.goal.saturating_sub(self.done)
    }
}

/// Today's goal at a glance, as the desktop widget shows it.
#[derive(Serialize, Clone, PartialEq, Debug)]
#[serde(rename_all = "camelCase")]
pub struct GoalSummary {
    pub unit: GoalUnit,
    pub done: u32,
    pub goal: u32,
    pub streak: u32,
    /// Whether any course counts toward the goal; without one there is nothing to show yet.
    pub has_courses: bool,
}

/// What the widget shows for `today`; without a goal (never set) it is an empty default goal.
pub fn goal_summary(log: &[StudyDay], goal: Option<&DailyGoal>, today: NaiveDate) -> GoalSummary {
    let Some(goal) = goal.filter(|goal| !goal.course_ids.is_empty()) else {
        let unit = goal.map_or(GoalUnit::Lectures, |goal| goal.unit);
        let amount = goal.map_or(0, |goal| goal.amount);
        return GoalSummary { unit, done: 0, goal: amount, streak: 0, has_courses: false };
    };
    let progress = day_progress(log, goal, today);
    GoalSummary {
        unit: goal.unit,
        done: progress.done,
        goal: progress.goal,
        streak: current_streak(log, goal, today),
        has_courses: true,
    }
}

pub fn parse_date(key: &str) -> Option<NaiveDate> {
    NaiveDate::parse_from_str(key, DATE_FORMAT).ok()
}

/// The day as the study log writes it, "AAAA-MM-DD".
pub fn date_key(date: NaiveDate) -> String {
    date.format(DATE_FORMAT).to_string()
}

/// What the goal's courses added up to on each studied day, in the goal's unit.
fn amounts_by_day(log: &[StudyDay], goal: &DailyGoal) -> HashMap<NaiveDate, u32> {
    let counted: HashSet<&str> = goal.course_ids.iter().map(String::as_str).collect();
    let mut totals: HashMap<NaiveDate, (u64, u32)> = HashMap::new();
    for day in log.iter().filter(|day| counted.contains(day.course_id.as_str())) {
        let Some(date) = parse_date(&day.date) else { continue };
        let total = totals.entry(date).or_default();
        total.0 += day.seconds;
        total.1 += day.lectures_completed;
    }
    totals
        .into_iter()
        .map(|(date, (secs, lectures))| {
            let amount = match goal.unit {
                GoalUnit::Lectures => lectures,
                GoalUnit::Minutes => u32::try_from(secs / SECONDS_PER_MINUTE).unwrap_or(u32::MAX),
            };
            (date, amount)
        })
        .collect()
}

pub fn day_progress(log: &[StudyDay], goal: &DailyGoal, date: NaiveDate) -> DayProgress {
    let done = amounts_by_day(log, goal).get(&date).copied().unwrap_or(0);
    DayProgress { done, goal: goal.amount }
}

/// Days in a row the goal was met, counting back from today. Today still unmet doesn't break the
/// streak (the day isn't over); one unmet day per ISO week is a rest day that doesn't break it
/// either, nor adds to it.
pub fn current_streak(log: &[StudyDay], goal: &DailyGoal, today: NaiveDate) -> u32 {
    let amounts = amounts_by_day(log, goal);
    let Some(first_day) = amounts.keys().min().copied() else { return 0 };
    let met = |date: NaiveDate| amounts.get(&date).is_some_and(|amount| *amount >= goal.amount);
    let mut rest_days_used: HashMap<(i32, u32), u32> = HashMap::new();

    let mut streak = 0;
    let mut date = if met(today) { today } else { today - Days::new(1) };
    while date >= first_day {
        if met(date) {
            streak += 1;
        } else {
            let week = date.iso_week();
            let used = rest_days_used.entry((week.year(), week.week())).or_default();
            if *used >= REST_DAYS_PER_WEEK {
                break;
            }
            *used += 1;
        }
        date = date - Days::new(1);
    }
    streak
}

#[cfg(test)]
mod tests {
    use super::*;

    fn goal(amount: u32) -> DailyGoal {
        DailyGoal { unit: GoalUnit::Lectures, amount, course_ids: vec!["a".into()] }
    }

    fn day(date: &str, course_id: &str, lectures_completed: u32) -> StudyDay {
        StudyDay { date: date.into(), course_id: course_id.into(), seconds: 0, lectures_completed }
    }

    fn date(key: &str) -> NaiveDate {
        parse_date(key).unwrap()
    }

    #[test]
    fn progress_counts_only_the_tracked_courses_of_that_day() {
        let log = [day("2026-12-10", "a", 1), day("2026-12-10", "b", 5), day("2026-12-09", "a", 4)];
        assert_eq!(day_progress(&log, &goal(3), date("2026-12-10")), DayProgress { done: 1, goal: 3 });
    }

    #[test]
    fn minutes_are_whole_minutes_of_study() {
        let minutes = DailyGoal { unit: GoalUnit::Minutes, amount: 30, course_ids: vec!["a".into()] };
        let log = [StudyDay { date: "2026-12-10".into(), course_id: "a".into(), seconds: 125, lectures_completed: 0 }];
        assert_eq!(day_progress(&log, &minutes, date("2026-12-10")).done, 2);
    }

    #[test]
    fn today_unmet_does_not_break_the_streak() {
        let log = [day("2026-12-08", "a", 3), day("2026-12-09", "a", 3), day("2026-12-10", "a", 1)];
        assert_eq!(current_streak(&log, &goal(3), date("2026-12-10")), 2);
    }

    #[test]
    fn one_rest_day_per_week_keeps_the_streak() {
        // 2026-12-07 is a Monday: the 9th is the week's rest day.
        let log = [day("2026-12-07", "a", 3), day("2026-12-08", "a", 3), day("2026-12-10", "a", 3)];
        assert_eq!(current_streak(&log, &goal(3), date("2026-12-10")), 3);
    }

    #[test]
    fn a_second_unmet_day_in_the_week_ends_the_streak() {
        let log = [day("2026-12-07", "a", 3), day("2026-12-10", "a", 3)];
        assert_eq!(current_streak(&log, &goal(3), date("2026-12-10")), 1);
    }

    #[test]
    fn the_summary_tells_today_and_the_streak() {
        let log = [day("2026-12-09", "a", 3), day("2026-12-10", "a", 1)];
        let summary = goal_summary(&log, Some(&goal(3)), date("2026-12-10"));
        assert_eq!(summary, GoalSummary { unit: GoalUnit::Lectures, done: 1, goal: 3, streak: 1, has_courses: true });
    }

    #[test]
    fn the_summary_without_tracked_courses_is_empty() {
        let empty = DailyGoal { course_ids: vec![], ..goal(3) };
        assert!(!goal_summary(&[day("2026-12-10", "a", 3)], Some(&empty), date("2026-12-10")).has_courses);
        assert!(!goal_summary(&[], None, date("2026-12-10")).has_courses);
    }

    #[test]
    fn no_study_means_no_streak() {
        assert_eq!(current_streak(&[], &goal(3), date("2026-12-10")), 0);
    }
}
