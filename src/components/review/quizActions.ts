import type { Lecture } from "../../types";
import type { CourseQuizzes } from "../../utils/review/quiz";

/** What the syllabus needs to show the quizzes and open their dialogs. */
export interface QuizActions {
  quizzes: CourseQuizzes;
  onPlay: (lectures: Lecture[]) => void;
  /** Opens the creation dialog with these lectures already chosen. */
  onCreate: (lectures: Lecture[]) => void;
}
