import { Audio, AudioPlayer, AudioSkin } from "@videojs/react/audio";
import { I18nProvider } from "@videojs/react/i18n";
import { Video, VideoPlayer, VideoSkin } from "@videojs/react/video";
import { useEffect, useRef, useState } from "react";
import { mediaUrl } from "../../api";
import { clearActiveMedia, setActiveMedia } from "../../hooks/useActiveMedia";
import { useFullscreenMotion } from "../../hooks/useFullscreenMotion";
import { isHoldingSpeed } from "../../hooks/useHoldSpeed";
import { useSubtitleTracks } from "../../hooks/useSubtitleTracks";
import { useNoiseSuppression } from "../../hooks/useNoiseSuppression";
import { useVoiceBoost } from "../../hooks/useVoiceBoost";
import { useVoiceChain } from "../../hooks/useVoiceChain";
import { language } from "../../i18n";
import type { Lecture } from "../../types";
import { reachedCompletion, resumePosition } from "../../utils/playback";
import { loadVolume, saveVolume } from "../../utils/preferences";
import EndTime from "./EndTime";
import NoteMarkers from "./NoteMarkers";
import NoteOverlay, { type NoteOverlayProps } from "./NoteOverlay";
import SeekControls from "./SeekControls";
import SubtitleOverlay from "./SubtitleOverlay";
import TheaterButton from "./TheaterButton";
import UnsupportedMedia from "./UnsupportedMedia";
import VoiceSwitches from "./VoiceSwitches";
import "@videojs/react/audio/skin.css";
import "@videojs/react/video/skin.css";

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
  /** The media was sent somewhere else, also after having ended. */
  onSeek: () => void;
  onRateChange: (rate: number) => void;
  /** Whether the media is really advancing (not paused, ended or buffering). */
  onPlayingChange: (playing: boolean) => void;
  /** Theater mode state and toggle; videos only. */
  theater?: { active: boolean; onToggle: () => void };
  /** The lecture's note, editable from a panel over the video, fullscreen included; videos only. */
  note?: NoteOverlayProps;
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
  onSeek,
  onRateChange,
  onPlayingChange,
  theater,
  note,
}: Props) {
  const completionReported = useRef(false);
  const [failed, setFailed] = useState(false);
  const [videoElement, setVideoElement] = useState<HTMLVideoElement | null>(null);
  const [audioElement, setAudioElement] = useState<HTMLAudioElement | null>(null);
  const [stage, setStage] = useState<HTMLDivElement | null>(null);
  const [audioStage, setAudioStage] = useState<HTMLDivElement | null>(null);
  const tracks = useSubtitleTracks(lecture.subtitles);
  useFullscreenMotion(stage);

  // Note marks read this player's time and jump it (hooks/useActiveMedia).
  const media = videoElement ?? audioElement;
  useEffect(() => {
    if (!media) return;
    setActiveMedia(media);
    return () => clearActiveMedia(media);
  }, [media]);

  const voiceBoost = useVoiceBoost();
  const noiseSuppression = useNoiseSuppression();
  useVoiceChain(media, { voiceBoost: voiceBoost.enabled, noiseSuppression: noiseSuppression.active });

  const mediaProps = {
    src: mediaUrl(lecture.path),
    // Web Audio ("Voz clara", "Quitar ruido") only hears media loaded with CORS; without it the audio goes silent.
    crossOrigin: "anonymous" as const,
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
    onRateChange: (event: MediaEvent) => {
      if (!isHoldingSpeed(stage)) onRateChange(event.currentTarget.playbackRate);
    },
    onVolumeChange: (event: MediaEvent) => {
      const { volume, muted } = event.currentTarget;
      saveVolume({ volume, muted });
    },
    onPlaying: () => onPlayingChange(true),
    onPause: () => onPlayingChange(false),
    onWaiting: () => onPlayingChange(false),
    onSeeking: onSeek,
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
    <I18nProvider locale={language}>
      {lecture.kind === "audio" ? (
        <div className="media-stage media-stage--audio" ref={setAudioStage}>
          <AudioPlayer>
            <AudioSkin className="media-skin">
              <Audio {...mediaProps} ref={setAudioElement} />
            </AudioSkin>
          </AudioPlayer>
          <EndTime stage={audioStage} media={audioElement} />
          <VoiceSwitches stage={audioStage} />
        </div>
      ) : (
        <div className="media-stage" ref={setStage}>
          <VideoPlayer>
            <VideoSkin className="media-skin media-skin--video">
              <Video {...mediaProps} ref={setVideoElement} playsInline />
              <SubtitleOverlay video={videoElement} />
              {note && <NoteOverlay {...note} />}
              <SeekControls stage={stage} media={videoElement} />
            </VideoSkin>
          </VideoPlayer>
          {note && <NoteMarkers stage={stage} media={videoElement} note={note.text} />}
          <EndTime stage={stage} media={videoElement} />
          <VoiceSwitches stage={stage} />
          {theater && <TheaterButton stage={stage} active={theater.active} onToggle={theater.onToggle} />}
          {failed && <UnsupportedMedia lecture={lecture} />}
        </div>
      )}
    </I18nProvider>
  );
}
