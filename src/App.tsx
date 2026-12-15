import { useCallback, useState } from "react";
import { api, TRAY_HIDDEN_EVENT } from "./api";
import DotField from "./components/DotField";
import DropOverlay from "./components/DropOverlay";
import Library from "./components/library/Library";
import CoursePlayer from "./components/player/CoursePlayer";
import { useAccentColor } from "./hooks/useAccentColor";
import { useFolderDrop } from "./hooks/useFolderDrop";
import { useAppEvent } from "./hooks/useAppEvent";
import { useShadowStyle } from "./hooks/useShadowStyle";
import { useWallpaper } from "./hooks/useWallpaper";
import type { Course, OpenOptions } from "./types";

function pauseAllMedia() {
  document.querySelectorAll("video, audio").forEach((media) => (media as HTMLMediaElement).pause());
}

export default function App() {
  const [course, setCourse] = useState<Course | null>(null);
  const [openOptions, setOpenOptions] = useState<OpenOptions>({});
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [accent, setAccent] = useAccentColor();
  const [shadow, setShadow] = useShadowStyle(accent);
  const [wallpaper, setWallpaper] = useWallpaper();

  const openCourse = useCallback(async (path: string, options: OpenOptions = {}) => {
    setOpening(true);
    setError(null);
    setOpenOptions(options);
    try {
      setCourse(await api.openCourse(path));
    } catch (e) {
      setError(String(e));
      setCourse(null);
    } finally {
      setOpening(false);
    }
  }, []);

  const dragging = useFolderDrop((path) => openCourse(path));
  // Gone to the tray: nothing keeps playing where the user can't see it.
  useAppEvent(TRAY_HIDDEN_EVENT, pauseAllMedia);

  return (
    <>
      {!course && !wallpaper && <DotField />}
      {course ? (
        <CoursePlayer key={course.id} course={course} options={openOptions} onBack={() => setCourse(null)} />
      ) : (
        <Library
          onOpen={openCourse}
          opening={opening}
          error={error}
          onDismissError={() => setError(null)}
          accent={accent}
          onAccentChange={setAccent}
          shadow={shadow}
          onShadowChange={setShadow}
          wallpaper={wallpaper}
          onWallpaperChange={setWallpaper}
        />
      )}
      {dragging && <DropOverlay />}
    </>
  );
}
