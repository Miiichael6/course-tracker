import { useCallback, useState } from "react";
import { api } from "./api";
import DropOverlay from "./components/DropOverlay";
import Library from "./components/library/Library";
import CoursePlayer from "./components/player/CoursePlayer";
import { useFolderDrop } from "./hooks/useFolderDrop";
import type { Course } from "./types";

export default function App() {
  const [course, setCourse] = useState<Course | null>(null);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openCourse = useCallback(async (path: string) => {
    setOpening(true);
    setError(null);
    try {
      setCourse(await api.openCourse(path));
    } catch (e) {
      setError(String(e));
      setCourse(null);
    } finally {
      setOpening(false);
    }
  }, []);

  const dragging = useFolderDrop(openCourse);

  return (
    <>
      {course ? (
        <CoursePlayer key={course.id} course={course} onBack={() => setCourse(null)} />
      ) : (
        <Library onOpen={openCourse} opening={opening} error={error} onDismissError={() => setError(null)} />
      )}
      {dragging && <DropOverlay />}
    </>
  );
}
