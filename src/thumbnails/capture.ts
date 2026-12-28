import { mediaUrl } from "../api";
import { THUMBNAIL_WIDTH, thumbnailCaptureTime, thumbnailSize } from "../utils/thumbnail";

const CAPTURE_TIMEOUT_MS = 15_000;
const JPEG_QUALITY = 0.75;

function drawFrame(video: HTMLVideoElement, width: number): Promise<Blob | null> {
  const size = thumbnailSize(video.videoWidth, video.videoHeight, width);
  if (!size) return Promise.resolve(null);
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  canvas.getContext("2d")?.drawImage(video, 0, 0, size.width, size.height);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY));
}

/**
 * Takes a jpeg frame of a video, `width` pixels wide, at second `at` (by default a frame past the intro),
 * through a detached element; null if the file can't be
 * decoded (or has no picture) in time. CORS mode keeps the canvas readable: the asset
 * protocol answers with the app's origin.
 */
export function captureThumbnail(
  path: string,
  width = THUMBNAIL_WIDTH,
  at?: number,
): { result: Promise<Blob | null>; cancel: () => void } {
  const video = document.createElement("video");
  let timer: ReturnType<typeof setTimeout>;

  const release = () => {
    clearTimeout(timer);
    video.onloadedmetadata = video.onseeked = video.onerror = null;
    video.removeAttribute("src");
    video.load();
  };

  const result = new Promise<Blob | null>((resolve) => {
    timer = setTimeout(() => resolve(null), CAPTURE_TIMEOUT_MS);
    video.onloadedmetadata = () => {
      video.currentTime = at && at < video.duration ? at : thumbnailCaptureTime(video.duration);
    };
    video.onseeked = () => drawFrame(video, width).then(resolve, () => resolve(null));
    video.onerror = () => resolve(null);
    video.crossOrigin = "anonymous";
    video.muted = true;
    video.preload = "auto";
    video.src = mediaUrl(path);
  }).finally(release);

  return { result, cancel: release };
}
