import { previewKind, type PreviewKind } from "../utils/fileKinds";
import type { IconName } from "./Icon";

const PREVIEW_ICONS: Record<PreviewKind, IconName> = {
  image: "image",
  text: "code",
  pdf: "file",
};

export function resourceIcon(ext: string): IconName {
  const kind = previewKind(ext);
  return kind ? PREVIEW_ICONS[kind] : "paperclip";
}
