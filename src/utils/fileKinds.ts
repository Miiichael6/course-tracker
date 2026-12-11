/** How a resource can be shown inside the app; anything else opens with the system. */
export type PreviewKind = "image" | "text" | "pdf";

/** Images the user can pick as a course cover or reading background (what every webview shows). */
export const PICKABLE_IMAGE_EXTENSIONS = ["png", "jpg", "jpeg", "webp", "gif", "bmp", "avif"];

const IMAGE_EXTENSIONS = ["png", "jpg", "jpeg", "gif", "webp", "svg", "bmp", "ico", "avif"];

const TEXT_EXTENSIONS = [
  // Plain text and data
  "txt", "md", "markdown", "log", "csv", "tsv", "json", "jsonc", "xml", "yml", "yaml", "toml", "ini", "cfg", "conf", "env",
  // Web
  "html", "htm", "css", "scss", "sass", "less", "js", "mjs", "cjs", "jsx", "ts", "tsx", "vue", "svelte",
  // Other languages
  "py", "rb", "php", "java", "kt", "kts", "swift", "c", "h", "cpp", "hpp", "cc", "cs", "go", "rs", "dart", "lua", "r",
  "sql", "sh", "bash", "zsh", "ps1", "bat", "cmd", "gradle",
];

/** Previewable kind of a file extension (case-insensitive), or null if it must open externally. */
export function previewKind(ext: string): PreviewKind | null {
  const normalized = ext.toLowerCase();
  if (IMAGE_EXTENSIONS.includes(normalized)) return "image";
  if (TEXT_EXTENSIONS.includes(normalized)) return "text";
  if (normalized === "pdf") return "pdf";
  return null;
}
