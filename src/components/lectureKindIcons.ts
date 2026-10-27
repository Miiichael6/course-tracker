import type { LectureKind } from "../types";
import type { IconName } from "./Icon";

/** Icon that stands for each kind of lecture. */
export const LECTURE_KIND_ICONS: Record<LectureKind, IconName> = {
  video: "video",
  audio: "audio",
  html: "globe",
  pdf: "file",
  text: "file",
};
