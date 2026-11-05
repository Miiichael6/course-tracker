import { ask, open } from "@tauri-apps/plugin-dialog";
import { useCallback, useEffect, useState } from "react";
import { api } from "../../api";
import type { LibraryItem, RecentItem } from "../../types";
import { LIBRARY_VIEWS, loadLibraryView, saveLibraryView, type LibraryView } from "../../utils/preferences";
import Icon from "../Icon";
import WindowControls from "../window/WindowControls";
import CourseCard from "./CourseCard";
import RecentList from "./RecentList";

const COVER_EXTENSIONS = ["png", "jpg", "jpeg", "webp", "gif", "bmp", "avif"];

const VIEW_LABELS: Record<LibraryView, string> = {
  courses: "Cursos",
  recent: "Últimos vistos",
};

interface Props {
  /** Opens a course folder, optionally right on one of its lectures. */
  onOpen: (path: string, lectureId?: string) => void;
  opening: boolean;
  error: string | null;
  onDismissError: () => void;
}

export default function Library({ onOpen, opening, error, onDismissError }: Props) {
  const [items, setItems] = useState<LibraryItem[] | null>(null);
  const [recent, setRecent] = useState<RecentItem[]>([]);
  const [view, setView] = useState(loadLibraryView);
  const [loadError, setLoadError] = useState<string | null>(null);

  const reload = useCallback(() => {
    // The library goes first: it opens file access for the covers and the recent thumbnails' courses.
    api
      .getLibrary()
      .then((library) => {
        setItems(library);
        return api.getRecent();
      })
      .then(setRecent)
      .catch((e) => setLoadError(String(e)));
  }, []);

  useEffect(reload, [reload]);
  useEffect(() => saveLibraryView(view), [view]);

  const pickFolder = async () => {
    const dir = await open({ directory: true, title: "Elige la carpeta del curso" });
    if (typeof dir === "string") onOpen(dir);
  };

  const removeCourse = async (item: LibraryItem) => {
    const confirmed = await ask(
      `¿Quitar "${item.title}" de tu biblioteca?\nSe borra su progreso; los archivos del curso no se tocan.`,
      { title: "Quitar curso", kind: "warning", okLabel: "Quitar", cancelLabel: "Cancelar" },
    );
    if (!confirmed) return;
    try {
      await api.removeCourse(item.id);
      reload();
    } catch (e) {
      setLoadError(String(e));
    }
  };

  const changeCover = async (item: LibraryItem, image: string | null) => {
    try {
      await api.setCourseCover(item.id, image);
      reload();
    } catch (e) {
      setLoadError(String(e));
    }
  };

  const pickCover = async (item: LibraryItem) => {
    const image = await open({
      title: `Portada de "${item.title}"`,
      filters: [{ name: "Imágenes", extensions: COVER_EXTENSIONS }],
    });
    if (typeof image === "string") changeCover(item, image);
  };

  const shownError = error ?? loadError;

  return (
    <div className="library">
      <header className="appbar" data-tauri-drag-region>
        <div className="appbar__brand" data-tauri-drag-region>
          <img src="/icon.svg" alt="" width={28} height={28} />
          <span data-tauri-drag-region>Pirate Course Tracker</span>
        </div>
        <button className="button" onClick={pickFolder} disabled={opening}>
          <Icon name="plus" /> Agregar curso
        </button>
        <WindowControls />
      </header>

      <main className="library__main">
        <h1 className="library__title">Mi aprendizaje</h1>

        {shownError && (
          <div className="alert" role="alert">
            <Icon name="alert" />
            <span>{shownError}</span>
            <button
              className="icon-button"
              onClick={() => {
                onDismissError();
                setLoadError(null);
              }}
              title="Cerrar"
            >
              <Icon name="close" size={16} />
            </button>
          </div>
        )}

        {!items && !loadError && <p className="library__loading muted">Cargando tu biblioteca…</p>}

        {items && items.length === 0 && (
          <button className="empty-drop" onClick={pickFolder} disabled={opening}>
            <Icon name="folder" size={48} />
            <strong>Aún no tienes cursos</strong>
            <span>Arrastra aquí la carpeta de un curso o haz clic para elegirla.</span>
            <span className="muted">Cada subcarpeta se convierte en una sección y cada video en una clase.</span>
          </button>
        )}

        {items && items.length > 0 && (
          <div className="tab-strip library__tabs" role="tablist">
            {LIBRARY_VIEWS.map((option) => (
              <button
                key={option}
                role="tab"
                id={`library-tab-${option}`}
                aria-selected={option === view}
                aria-controls="library-tab-panel"
                className={`tab-strip__tab ${option === view ? "is-selected" : ""}`}
                onClick={() => setView(option)}
              >
                {VIEW_LABELS[option]}
                {option === "recent" && recent.length > 0 && <span className="tab-strip__count">{recent.length}</span>}
              </button>
            ))}
          </div>
        )}

        {items && items.length > 0 && view === "recent" && (
          <section key="recent" id="library-tab-panel" role="tabpanel" aria-labelledby="library-tab-recent">
            <RecentList items={recent} onOpen={(item) => onOpen(item.root, item.lectureId)} />
          </section>
        )}

        {items && items.length > 0 && view === "courses" && (
          <section className="course-grid" id="library-tab-panel" role="tabpanel" aria-labelledby="library-tab-courses">
            {items.map((item, order) => (
              <CourseCard
                key={item.id}
                item={item}
                order={order}
                onOpen={(i) => onOpen(i.root)}
                onRemove={removeCourse}
                onPickCover={pickCover}
                onResetCover={(i) => changeCover(i, null)}
              />
            ))}
          </section>
        )}
      </main>

      {opening && (
        <div className="busy-overlay">
          <div className="spinner" />
          <p>Leyendo el curso…</p>
        </div>
      )}
    </div>
  );
}
