/** What the queue needs from a video element. */
export type SeekableMedia = Pick<
  HTMLMediaElement,
  "currentTime" | "seeking" | "addEventListener" | "removeEventListener"
>;

/** Two times this close are the same place of the video. */
const SAME_PLACE_SECONDS = 0.05;

/**
 * Takes the video to where the user is heading, one seek at a time.
 *
 * Asking for a seek while another is running freezes the picture until the last one ends, so meanwhile
 * the place is only noted down, and the video goes to the latest one when it is free.
 */
export class SeekQueue {
  /** Where the user is heading, until the video gets there. */
  private target: number | null = null;
  /** The last place the video was sent to on the way to the target. */
  private sent: number | null = null;
  private readonly media: SeekableMedia;
  private readonly onTarget: (target: number | null) => void;

  constructor(media: SeekableMedia, onTarget: (target: number | null) => void) {
    this.media = media;
    this.onTarget = onTarget;
    media.addEventListener("seeking", this.onSeeking);
    media.addEventListener("seeked", this.onSeeked);
    media.addEventListener("emptied", this.clear);
  }

  /** Where the next jump starts from: a jump in progress counts as done. */
  get position(): number {
    return this.target ?? this.media.currentTime;
  }

  goTo(seconds: number): void {
    this.target = seconds;
    this.onTarget(seconds);
    if (this.sent === null || !this.media.seeking) this.send(seconds);
  }

  destroy(): void {
    this.media.removeEventListener("seeking", this.onSeeking);
    this.media.removeEventListener("seeked", this.onSeeked);
    this.media.removeEventListener("emptied", this.clear);
    this.clear();
  }

  private send(seconds: number): void {
    this.sent = seconds;
    this.media.currentTime = seconds;
  }

  /** Someone else moved the video (a click on the bar, a note's mark): that wins. */
  private readonly onSeeking = () => {
    if (this.sent !== null && Math.abs(this.media.currentTime - this.sent) > SAME_PLACE_SECONDS) this.clear();
  };

  private readonly onSeeked = () => {
    if (this.target === null || this.media.seeking) return;
    if (this.target === this.sent) this.clear();
    else this.send(this.target);
  };

  private readonly clear = () => {
    if (this.target === null) return;
    this.target = null;
    this.sent = null;
    this.onTarget(null);
  };
}
