import { useEffect } from "react";
import type { Lecture } from "../../types";
import FrameViewer from "./FrameViewer";
import MediaPlayer from "./MediaPlayer";
import TextViewer from "./TextViewer";

interface Props {
  lecture: Lecture;
  startAt: number | undefined;
  onPosition: (seconds: number) => void;
  onDuration: (seconds: number) => void;
  onComplete: () => void;
}

function isMedia(lecture: Lecture): boolean {
  return lecture.kind === "video" || lecture.kind === "audio";
}

/** Picks the viewer for the lecture's kind. Documents count as completed once opened. */
export default function LectureView({ lecture, startAt, onPosition, onDuration, onComplete }: Props) {
  const media = isMedia(lecture);

  useEffect(() => {
    if (!media) onComplete();
    // Only when the lecture changes; onComplete is a fresh closure each render.
  }, [lecture.id, media]);

  if (media) {
    return (
      <MediaPlayer
        key={lecture.id}
        lecture={lecture}
        startAt={startAt}
        onPosition={onPosition}
        onDuration={onDuration}
        onComplete={onComplete}
      />
    );
  }
  if (lecture.kind === "text") return <TextViewer lecture={lecture} />;
  return <FrameViewer key={lecture.id} lecture={lecture} />;
}
