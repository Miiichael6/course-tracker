import { useMemo } from "react";
import type { Course } from "../types";
import { courseSubjects, type CourseSubjects, type SubjectOverrides } from "../utils/subjects";

const NO_OVERRIDES: SubjectOverrides = {};

/**
 * The subject of each lecture: set by hand (saved in the progress, see useCourseProgress.setSubject)
 * or detected from its name or subfolder.
 */
export function useSubjects(course: Course, overrides: SubjectOverrides | undefined): CourseSubjects {
  return useMemo(() => courseSubjects(course, overrides ?? NO_OVERRIDES), [course, overrides]);
}
