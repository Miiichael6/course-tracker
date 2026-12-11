import { useCallback, useState } from "react";
import { api } from "./api";
import DropOverlay from "./components/DropOverlay";
import Library from "./components/library/Library";
import CoursePlayer from "./components/player/CoursePlayer";
import { useAccentColor } from "./hooks/useAccentColor";
import { useFolderDrop } from "./hooks/useFolderDrop";
import { useWallpaper } from "./hooks/useWallpaper";
import type { Course, OpenOptions } from "./types";

export default function App() {
  const [course, setCourse] = useState<Course | null>(null);
  const [openOptions, setOpenOptions] = useState<OpenOptions>({});
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [accent, setAccent] = useAccentColor();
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

  return (
    <>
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
          wallpaper={wallpaper}
          onWallpaperChange={setWallpaper}
        />
      )}
      {dragging && <DropOverlay />}
    </>
  );
}
