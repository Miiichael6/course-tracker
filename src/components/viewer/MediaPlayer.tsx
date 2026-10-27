import { Audio, AudioPlayer, AudioSkin } from "@videojs/react/audio";
import { I18nProvider } from "@videojs/react/i18n";
import { Video, VideoPlayer, VideoSkin } from "@videojs/react/video";
import { useRef } from "react";
import { fileUrl } from "../../api";
import type { Lecture } from "../../types";
import { reachedCompletion, resumePosition } from "../../utils/playback";
import "@videojs/react/audio/skin.css";
import "@videojs/react/video/skin.css";

const PLAYER_LOCALE = "es";

interface Props {
  lecture: Lecture;
  /** Saved position in seconds, if any. */
  startAt: number | undefined;
  onPosition: (seconds: number) => void;
  onDuration: (seconds: number) => void;
  onComplete: () => void;
}

/** Video.js player for video and audio lectures. Remount it (key) to change lecture. */
export default function MediaPlayer({ lecture, startAt, onPosition, onDuration, onComplete }: Props) {
  const completionReported = useRef(false);

  const mediaProps = {
    src: fileUrl(lecture.path),
    preload: "metadata" as const,
    onLoadedMetadata: (event: React.SyntheticEvent<HTMLMediaElement>) => {
      const media = event.currentTarget;
      onDuration(media.duration);
      media.currentTime = resumePosition(startAt, media.duration);
    },
    onTimeUpdate: (event: React.SyntheticEvent<HTMLMediaElement>) => {
      const { currentTime, duration } = event.currentTarget;
      onPosition(currentTime);
      if (!completionReported.current && reachedCompletion(currentTime, duration)) {
        completionReported.current = true;
        onComplete();
      }
    },
  };

  return (
    <I18nProvider locale={PLAYER_LOCALE}>
      {lecture.kind === "audio" ? (
        <div className="media-stage media-stage--audio">
          <AudioPlayer>
            <AudioSkin className="media-skin">
              <Audio {...mediaProps} />
            </AudioSkin>
          </AudioPlayer>
        </div>
      ) : (
        <div className="media-stage">
          <VideoPlayer>
            <VideoSkin className="media-skin media-skin--video">
              <Video {...mediaProps} playsInline />
            </VideoSkin>
          </VideoPlayer>
        </div>
      )}
    </I18nProvider>
  );
}
