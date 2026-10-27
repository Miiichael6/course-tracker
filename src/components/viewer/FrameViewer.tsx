import { fileUrl } from "../../api";
import type { Lecture } from "../../types";

/** Html and pdf lectures, loaded straight from disk so relative links and images resolve. */
export default function FrameViewer({ lecture }: { lecture: Lecture }) {
  return <iframe className="frame-viewer" src={fileUrl(lecture.path)} title={lecture.title} />;
}
