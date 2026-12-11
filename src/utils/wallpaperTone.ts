/** Whether a wallpaper is mostly light or dark where text sits on it, to pick ink that reads on it. */
export type WallpaperTone = "light" | "dark";

/** Text over the wallpaper (app bar, title, tabs) lives in the top part of the window. */
const SAMPLED_HEIGHT = 0.55;
const SAMPLE_WIDTH = 64;
const SAMPLE_HEIGHT = 36;

const cache = new Map<string, Promise<WallpaperTone>>();

/** Relative luminance (WCAG) of an sRGB channel triple, 0 (black) to 1 (white). */
function luminance(r: number, g: number, b: number): number {
  const linear = (channel: number) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

async function measure(src: string): Promise<WallpaperTone> {
  const image = new Image();
  image.src = src;
  await image.decode();

  // Draw it as CSS paints it: covering a window-shaped box, centered.
  const canvas = document.createElement("canvas");
  canvas.width = SAMPLE_WIDTH;
  canvas.height = SAMPLE_HEIGHT;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return "dark";
  const scale = Math.max(SAMPLE_WIDTH / image.naturalWidth, SAMPLE_HEIGHT / image.naturalHeight);
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  context.drawImage(image, (SAMPLE_WIDTH - width) / 2, (SAMPLE_HEIGHT - height) / 2, width, height);

  const { data } = context.getImageData(0, 0, SAMPLE_WIDTH, Math.round(SAMPLE_HEIGHT * SAMPLED_HEIGHT));
  let total = 0;
  for (let i = 0; i < data.length; i += 4) total += luminance(data[i], data[i + 1], data[i + 2]);
  const average = total / (data.length / 4);
  // 0.18 is where black and white text have about the same contrast on a background.
  return average > 0.18 ? "light" : "dark";
}

/** Tone of the wallpaper at `src`, measured once per image; dark if it cannot be read. */
export function wallpaperTone(src: string): Promise<WallpaperTone> {
  let tone = cache.get(src);
  if (!tone) {
    tone = measure(src).catch((): WallpaperTone => "dark");
    cache.set(src, tone);
  }
  return tone;
}
