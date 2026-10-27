import { ask, open } from "@tauri-apps/plugin-dialog";
import { useCallback, useEffect, useState } from "react";
import { api } from "../../api";
import type { LibraryItem } from "../../types";
import Icon from "../Icon";
import CourseCard from "./CourseCard";

const COVER_EXTENSIONS = ["png", "jpg", "jpeg", "webp", "gif", "bmp", "avif"];

interface Props {
  onOpen: (path: string) => void;
  opening: boolean;
  error: string | null;
  onDismissError: () => void;
}

export default function Library({ onOpen, opening, error, onDismissError }: Props) {
  const [items, setItems] = useState<LibraryItem[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const reload = useCallback(() => {
    api
      .getLibrary()
      .then(setItems)
      .catch((e) => setLoadError(String(e)));
  }, []);

  useEffect(reload, [reload]);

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
    await api.removeCourse(item.id);
    reload();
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
      <header className="appbar">
        <div className="appbar__brand">
          <img src="/icon.svg" alt="" width={28} height={28} />
          <span>Pirate Course Tracker</span>
        </div>
        <button className="button" onClick={pickFolder} disabled={opening}>
          <Icon name="plus" /> Agregar curso
        </button>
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

        {items && items.length === 0 && (
          <button className="empty-drop" onClick={pickFolder} disabled={opening}>
            <Icon name="folder" size={48} />
            <strong>Aún no tienes cursos</strong>
            <span>Arrastra aquí la carpeta de un curso o haz clic para elegirla.</span>
            <span className="muted">Cada subcarpeta se convierte en una sección y cada video en una clase.</span>
          </button>
        )}

        {items && items.length > 0 && (
          <section className="course-grid">
            {items.map((item) => (
              <CourseCard
                key={item.id}
                item={item}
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
