import { useTextDocument } from "../../hooks/useTextDocument";
import type { Lecture } from "../../types";
import TextFrame from "./TextFrame";

/** Txt and markdown lectures. */
export default function TextViewer({ lecture }: { lecture: Lecture }) {
  const { page, error } = useTextDocument(lecture.path, lecture.ext);
  return <TextFrame page={page} error={error} title={lecture.title} />;
}
