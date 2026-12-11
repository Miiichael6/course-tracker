import { Audio, AudioPlayer, AudioSkin } from "@videojs/react/audio";
import { I18nProvider } from "@videojs/react/i18n";
import { Video, VideoPlayer, VideoSkin } from "@videojs/react/video";
import { useRef, useState } from "react";
import { fileUrl } from "../../api";
import { useFullscreenMotion } from "../../hooks/useFullscreenMotion";
import { useSubtitleTracks } from "../../hooks/useSubtitleTracks";
import type { Lecture } from "../../types";
import { reachedCompletion, resumePosition } from "../../utils/playback";
import { loadVolume, saveVolume } from "../../utils/preferences";
import SubtitleOverlay from "./SubtitleOverlay";
import TheaterButton from "./TheaterButton";
import UnsupportedMedia from "./UnsupportedMedia";
import "@videojs/react/audio/skin.css";
import "@videojs/react/video/skin.css";

const PLAYER_LOCALE = "es";

interface Props {
  lecture: Lecture;
  /** Saved position in seconds, if any. */
  startAt: number | undefined;
  autoPlay: boolean;
  playbackRate: number;
  onPosition: (seconds: number) => void;
  onDuration: (seconds: number) => void;
  onComplete: () => void;
  onEnded: () => void;
  onRateChange: (rate: number) => void;
  /** Whether the media is really advancing (not paused, ended or buffering). */
  onPlayingChange: (playing: boolean) => void;
  /** Theater mode state and toggle; videos only. */
  theater?: { active: boolean; onToggle: () => void };
}

type MediaEvent = React.SyntheticEvent<HTMLMediaElement>;

/** Video.js player for video and audio lectures. Remount it (key) to change lecture. */
export default function MediaPlayer({
  lecture,
  startAt,
  autoPlay,
  playbackRate,
  onPosition,
  onDuration,
  onComplete,
  onEnded,
  onRateChange,
  onPlayingChange,
  theater,
}: Props) {
  const completionReported = useRef(false);
  const [failed, setFailed] = useState(false);
  const [videoElement, setVideoElement] = useState<HTMLVideoElement | null>(null);
  const [stage, setStage] = useState<HTMLDivElement | null>(null);
  const tracks = useSubtitleTracks(lecture.subtitles);
  useFullscreenMotion(stage);

  const mediaProps = {
    src: fileUrl(lecture.path),
    preload: "metadata" as const,
    autoPlay,
    onLoadedMetadata: (event: MediaEvent) => {
      const media = event.currentTarget;
      onDuration(media.duration);
      media.currentTime = resumePosition(startAt, media.duration);
      // A new source resets the speed, so the remembered one is applied on every load.
      media.defaultPlaybackRate = playbackRate;
      media.playbackRate = playbackRate;
      // Same for the volume: every lecture starts where the user last left it.
      const { volume, muted } = loadVolume();
      media.volume = volume;
      media.muted = muted;
    },
    onTimeUpdate: (event: MediaEvent) => {
      const { currentTime, duration } = event.currentTarget;
      onPosition(currentTime);
      if (!completionReported.current && reachedCompletion(currentTime, duration)) {
        completionReported.current = true;
        onComplete();
      }
    },
    onRateChange: (event: MediaEvent) => onRateChange(event.currentTarget.playbackRate),
    onVolumeChange: (event: MediaEvent) => {
      const { volume, muted } = event.currentTarget;
      saveVolume({ volume, muted });
    },
    onPlaying: () => onPlayingChange(true),
    onPause: () => onPlayingChange(false),
    onWaiting: () => onPlayingChange(false),
    onEnded: () => {
      onPlayingChange(false);
      onEnded();
    },
    onError: () => {
      onPlayingChange(false);
      setFailed(true);
    },
    children: tracks.map((track) => (
      <track key={track.src} kind="subtitles" src={track.src} label={track.label} srcLang={track.language} />
    )),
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
        <div className="media-stage" ref={setStage}>
          <VideoPlayer>
            <VideoSkin className="media-skin media-skin--video">
              <Video {...mediaProps} ref={setVideoElement} playsInline />
              <SubtitleOverlay video={videoElement} />
            </VideoSkin>
          </VideoPlayer>
          {theater && <TheaterButton stage={stage} active={theater.active} onToggle={theater.onToggle} />}
          {failed && <UnsupportedMedia lecture={lecture} />}
        </div>
      )}
    </I18nProvider>
  );
}
