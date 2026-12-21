import { useCallback, useMemo, useState } from "react";
import { loadSubjectFilter, saveSubjectFilter } from "../utils/preferences";
import { knownSubjects, type SubjectCount } from "../utils/subjects";

export interface SubjectFilterState {
  /** Subjects whose lectures show; empty shows every lecture. */
  selected: string[];
  onChange: (subjects: string[]) => void;
}

/** The subjects the user chose to see in this course, remembered between sessions. */
export function useSubjectFilter(courseId: string, list: SubjectCount[]): SubjectFilterState {
  const [saved, setSaved] = useState(() => loadSubjectFilter(courseId));
  // A saved subject may be gone (its lectures were relabeled): it must not leave the list empty.
  const selected = useMemo(() => knownSubjects(saved, list), [saved, list]);
  const onChange = useCallback(
    (subjects: string[]) => {
      setSaved(subjects);
      saveSubjectFilter(courseId, subjects);
    },
    [courseId],
  );
  return useMemo(() => ({ selected, onChange }), [selected, onChange]);
}
