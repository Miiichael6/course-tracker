import { useMemo, useState } from "react";
import { useCopySkill } from "../../hooks/useCopySkill";
import { t } from "../../i18n";
import type { Course, Lecture } from "../../types";
import { isMediaLecture } from "../../utils/course";
import { quizState, transcriptPath, type CourseQuizzes } from "../../utils/review/quiz";
import CopySkillStep from "./CopySkillStep";
import PasteReplyStep from "./PasteReplyStep";
import ReviewDialog from "./ReviewDialog";
import VideoPicker from "./VideoPicker";

interface Props {
  course: Course;
  durations: Record<string, number>;
  quizzes: CourseQuizzes;
  /** Lectures the user asked the quizzes for. */
  suggested: Lecture[];
  onSave: (quizzes: CourseQuizzes) => Promise<void>;
  onPlay: (lectures: Lecture[]) => void;
  onClose: () => void;
}

/** The suggested lectures still without a quiz; all of them when each already has its own. */
function initialSelection(suggested: Lecture[], quizzes: CourseQuizzes): Set<string> {
  const usable = suggested.filter((lecture) => transcriptPath(lecture) !== null);
  const pending = usable.filter((lecture) => quizState(lecture, quizzes).status === "pending");
  return new Set((pending.length > 0 ? pending : usable).map((lecture) => lecture.id));
}

/** Makes quizzes by hand with Claude: choose videos, copy the skill, paste the reply. Nothing is sent from here. */
export default function QuizCreateDialog({ course, durations, quizzes, suggested, onSave, onPlay, onClose }: Props) {
  const sections = useMemo(
    () =>
      course.sections
        .map((section) => ({ ...section, lectures: section.lectures.filter(isMediaLecture) }))
        .filter((section) => section.lectures.length > 0),
    [course],
  );
  const lectures = useMemo(() => sections.flatMap((section) => section.lectures), [sections]);
  const [selected, setSelected] = useState(() => initialSelection(suggested, quizzes));
  const { state: copyState, copy } = useCopySkill(durations);
  const chosen = lectures.filter((lecture) => selected.has(lecture.id));

  return (
    <ReviewDialog title={t("Crear quizzes con Claude")} className="review-dialog--create" onClose={onClose}>
      <VideoPicker sections={sections} quizzes={quizzes} selected={selected} onChange={setSelected} />
      <div className="quiz-steps">
        <CopySkillStep chosen={chosen} state={copyState} onCopy={() => copy(chosen)} />
        <PasteReplyStep
          lectures={lectures}
          copied={copyState.status === "copied" ? copyState.lectures : []}
          onSave={onSave}
          onPlay={onPlay}
        />
      </div>
    </ReviewDialog>
  );
}
