import { t } from "../../i18n";
import type { Lecture } from "../../types";
import { isMediaLecture } from "../../utils/course";
import { quizState } from "../../utils/review/quiz";
import type { QuizActions } from "../review/quizActions";
import ContextMenu, { type ContextMenuItem, type MenuPoint } from "./ContextMenu";

export interface LectureMenuTarget extends MenuPoint {
  lecture: Lecture;
}

interface Props {
  target: LectureMenuTarget;
  completed: boolean;
  quiz: QuizActions;
  onToggleComplete: (lecture: Lecture) => void;
  /** Marks every lecture before this one, and this one, as completed. */
  onCompleteUpTo: (lecture: Lecture) => void;
  /** Opens the subject picker for these lectures. */
  onPickSubject: (lectures: Lecture[]) => void;
  onReveal: (path: string) => void;
  onClose: () => void;
}

/** The video's quiz, or why it has none. Documents have no transcript, so they get nothing. */
function quizItems(lecture: Lecture, quiz: QuizActions): ContextMenuItem[] {
  if (!isMediaLecture(lecture)) return [];
  const state = quizState(lecture, quiz.quizzes);
  const create = (label: string): ContextMenuItem => ({ icon: "copy", label, onSelect: () => quiz.onCreate([lecture]) });
  switch (state.status) {
    case "ready":
      return [
        { icon: "gamepad", label: t("Ver quiz"), onSelect: () => quiz.onPlay([lecture]) },
        create(t("Crear el quiz de nuevo")),
        "separator",
      ];
    case "none":
      return [
        { icon: "gamepad", label: t("Este video no tiene quiz"), title: state.reason },
        create(t("Crear el quiz de nuevo")),
        "separator",
      ];
    case "no-transcript":
      return [{ icon: "gamepad", label: t("Sin quiz: falta la transcripción") }, "separator"];
    case "pending":
      return [create(t("Crear quiz")), "separator"];
  }
}

/** Right-click menu of a lecture in the syllabus: its progress, and its files in the file explorer. */
export default function LectureContextMenu({
  target,
  completed,
  quiz,
  onToggleComplete,
  onCompleteUpTo,
  onPickSubject,
  onReveal,
  onClose,
}: Props) {
  const { lecture } = target;
  // A ".txt" can be both the transcript and a subtitle: it is listed once, as the transcript.
  const subtitles = lecture.subtitles.filter((subtitle) => subtitle.path !== lecture.transcript);
  const several = subtitles.length > 1;

  const items: ContextMenuItem[] = [
    {
      icon: completed ? "close" : "check",
      label: completed ? t("Desmarcar como completada") : t("Marcar como completada"),
      onSelect: () => onToggleComplete(lecture),
    },
    { icon: "check", label: t("Marcar como completado hasta aquí"), onSelect: () => onCompleteUpTo(lecture) },
    "separator",
    ...quizItems(lecture, quiz),
    { icon: "tag", label: t("Materia…"), onSelect: () => onPickSubject([lecture]) },
    "separator",
    { icon: "folder", label: t("Mostrar en la carpeta"), onSelect: () => onReveal(lecture.path) },
    ...(lecture.transcript
      ? [{ icon: "file", label: t("Mostrar la transcripción"), title: lecture.transcript, onSelect: () => onReveal(lecture.transcript!) } as const]
      : []),
    ...subtitles.map(
      (subtitle) =>
        ({
          icon: "file",
          label: several ? t("Mostrar los subtítulos ({label})", { label: subtitle.label }) : t("Mostrar los subtítulos"),
          title: subtitle.path,
          onSelect: () => onReveal(subtitle.path),
        }) as const,
    ),
  ];

  return <ContextMenu at={target} label={t("Opciones de {title}", { title: lecture.title })} items={items} onClose={onClose} />;
}
