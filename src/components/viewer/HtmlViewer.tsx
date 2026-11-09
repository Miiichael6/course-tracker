import { useTextDocument } from "../../hooks/useTextDocument";
import type { Lecture } from "../../types";
import TextFrame from "./TextFrame";

/** Html lectures, read as utf-8 and given a default stylesheet (see utils/htmlDocument). */
export default function HtmlViewer({ lecture }: { lecture: Lecture }) {
  const { page, error } = useTextDocument(lecture.path, lecture.ext, "html");
  return <TextFrame page={page} error={error} title={lecture.title} scripts />;
}
