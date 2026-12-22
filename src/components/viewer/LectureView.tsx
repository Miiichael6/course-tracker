import { useEffect } from "react";
import type { Lecture } from "../../types";
import { isMediaLecture } from "../../utils/course";
import FrameViewer from "./FrameViewer";
import HtmlViewer from "./HtmlViewer";
import MediaPlayer from "./MediaPlayer";
import type { NoteOverlayProps } from "./NoteOverlay";
import TextViewer from "./TextViewer";

interface Props {
  lecture: Lecture;
  startAt: number | undefined;
  autoPlay: boolean;
  playbackRate: number;
  onPosition: (seconds: number) => void;
  onDuration: (seconds: number) => void;
  onComplete: () => void;
  onEnded: () => void;
  onSeek: () => void;
  onRateChange: (rate: number) => void;
  onPlayingChange: (playing: boolean) => void;
  theater?: { active: boolean; onToggle: () => void };
  /** The lecture's note, editable from a panel over the video (videos only). */
  note?: NoteOverlayProps;
}

/** Picks the viewer for the lecture's kind. Documents count as completed once opened. */
export default function LectureView({ lecture, onComplete, ...mediaProps }: Props) {
  const media = isMediaLecture(lecture);

  useEffect(() => {
    if (!media) onComplete();
    // Only when the lecture changes; onComplete is a fresh closure each render.
  }, [lecture.id, media]);

  if (media) return <MediaPlayer key={lecture.id} lecture={lecture} onComplete={onComplete} {...mediaProps} />;
  if (lecture.kind === "text") return <TextViewer lecture={lecture} />;
  if (lecture.kind === "html") return <HtmlViewer key={lecture.id} lecture={lecture} />;
  return <FrameViewer key={lecture.id} lecture={lecture} />;
}
