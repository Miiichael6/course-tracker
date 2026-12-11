import type { Lecture } from "../../types";
import ReadableText from "./ReadableText";

/** Txt and markdown lectures. */
export default function TextViewer({ lecture }: { lecture: Lecture }) {
  return <ReadableText path={lecture.path} ext={lecture.ext} title={lecture.title} />;
}
