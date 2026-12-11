import { SWITCH_FADE_SECONDS } from "../utils/voiceEnhancer";

/** Glides a gain to `value`, starting after `delaySeconds`, so switching never clicks. */
function fadeGain(node: GainNode, value: number, delaySeconds: number) {
  const now = node.context.currentTime;
  node.gain.cancelScheduledValues(now);
  node.gain.setTargetAtTime(value, now + delaySeconds, SWITCH_FADE_SECONDS);
}

/** Hands the sound over from one path to another: one fades in while the other fades out. */
export function crossfade(fadeIn: GainNode, fadeOut: GainNode, delaySeconds = 0) {
  fadeGain(fadeIn, 1, delaySeconds);
  fadeGain(fadeOut, 0, delaySeconds);
}
