import { ask, open } from "@tauri-apps/plugin-dialog";
import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { api, TRAY_CONTINUE_EVENT } from "../../api";
import { useContinueTarget, type ContinueTarget } from "../../hooks/useContinueTarget";
import { useAppEvent } from "../../hooks/useAppEvent";
import { useDarkScheme } from "../../hooks/useDarkScheme";
import { useFlip } from "../../hooks/useFlip";
import { useTour } from "../../hooks/useTour";
import { t } from "../../i18n";
import type { LibraryItem, OpenOptions, RecentItem } from "../../types";
import type { AccentId } from "../../utils/accentPalette";
import type { ShadowStyle } from "../../utils/shadowPattern";
import type { WallpaperId } from "../../utils/wallpapers";
import { PICKABLE_IMAGE_EXTENSIONS } from "../../utils/fileKinds";
import { arrangeLibrary, countFavorites, withFavorite } from "../../utils/library";
import {
  LIBRARY_VIEWS,
  loadFavoritesOnly,
  loadLibraryView,
  saveFavoritesOnly,
  saveLibraryView,
  type LibraryView,
} from "../../utils/preferences";
import Icon from "../Icon";
import WindowControls from "../window/WindowControls";
import LanguagePicker from "./LanguagePicker";
import ThemePicker from "./ThemePicker";
import ContinueHero, { SHORT_SESSION_MINUTES } from "./ContinueHero";
import CourseCard from "./CourseCard";
import DailyGoal from "./DailyGoal";
import RecentList from "./RecentList";

/** Minigame gallery, only in development: the build drops the import and everything behind it. */
const MiniGamesDevButton = import.meta.env.DEV ? lazy(() => import("../review/MiniGamesDevButton")) : null;

/** Switch to see the library as a new user does, only in development too. */
const EmptyStartDevButton = import.meta.env.DEV ? lazy(() => import("./EmptyStartDevButton")) : null;

/** The streak button of the bar, which opens the daily goal, the reminder and the tray settings. Hidden for now. */
const SHOW_DAILY_GOAL: boolean = false;

const VIEW_LABELS: Record<LibraryView, () => string> = {
  courses: () => t("Cursos"),
  recent: () => t("Últimos vistos"),
};

interface Props {
  /** Opens a course folder, optionally right on one of its lectures. */
  onOpen: (path: string, options?: OpenOptions) => void;
  opening: boolean;
  error: string | null;
  onDismissError: () => void;
  accent: AccentId;
  onAccentChange: (accent: AccentId) => void;
  shadow: ShadowStyle;
  onShadowChange: (shadow: ShadowStyle) => void;
  wallpaper: WallpaperId | null;
  onWallpaperChange: (wallpaper: WallpaperId | null) => void;
}

export default function Library({
  onOpen,
  opening,
  error,
  onDismissError,
  accent,
  onAccentChange,
  shadow,
  onShadowChange,
  wallpaper,
  onWallpaperChange,
}: Props) {
  const [savedItems, setItems] = useState<LibraryItem[] | null>(null);
  const [previewEmpty, setPreviewEmpty] = useState(false);
  /** The courses to show: the user's own, or none while a developer looks at the first opening. */
  const items = previewEmpty ? savedItems && [] : savedItems;
  const [recent, setRecent] = useState<RecentItem[]>([]);
  const [view, setView] = useState(loadLibraryView);
  const [favoritesOnly, setFavoritesOnly] = useState(loadFavoritesOnly);
  const [loadError, setLoadError] = useState<string | null>(null);
  const continueTarget = useContinueTarget(recent[0]);
  /** Favorites go first: the cards glide to their new place instead of jumping. */
  const { boardRef: gridRef, capture: captureGrid } = useFlip<HTMLElement>();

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
  useEffect(() => saveFavoritesOnly(favoritesOnly), [favoritesOnly]);

  const tour = !items || opening ? null : items.length === 0 ? "welcome" : "library";
  const showTour = useTour(tour, () => {
    setView("courses");
    // With no favorites the filter leaves no course to point at.
    if (items && countFavorites(items) === 0) setFavoritesOnly(false);
  });

  const pickFolder = async () => {
    const dir = await open({ directory: true, title: t("Elige la carpeta del curso") });
    if (typeof dir === "string") onOpen(dir);
  };

  const removeCourse = async (item: LibraryItem) => {
    const confirmed = await ask(
      `${t('¿Quitar "{title}" de tu biblioteca?', { title: item.title })}\n${t("Se borran su progreso y sus quizzes; los archivos del curso no se tocan.")}`,
      { title: t("Quitar curso"), kind: "warning", okLabel: t("Quitar"), cancelLabel: t("Cancelar") },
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

  const renameCourse = async (item: LibraryItem, title: string | null) => {
    try {
      await api.setCourseTitle(item.id, title);
      reload();
    } catch (e) {
      setLoadError(String(e));
    }
  };

  const toggleFavorite = async (item: LibraryItem) => {
    try {
      await api.setCourseFavorite(item.id, !item.favorite);
      captureGrid();
      setItems((current) => current && withFavorite(current, item.id, !item.favorite));
    } catch (e) {
      setLoadError(String(e));
    }
  };

  const pickCover = async (item: LibraryItem) => {
    const image = await open({
      title: t('Portada de "{title}"', { title: item.title }),
      filters: [{ name: t("Imágenes"), extensions: PICKABLE_IMAGE_EXTENSIONS }],
    });
    if (typeof image === "string") changeCover(item, image);
  };

  const continueWith = (target: ContinueTarget, options: OpenOptions = {}) =>
    onOpen(target.root, { lectureId: target.entry.lecture.id, autoPlay: true, ...options });
  // The tray's "Continuar estudiando" does what the "Continuar" card does, when there is one.
  useAppEvent(TRAY_CONTINUE_EVENT, () => continueTarget && continueWith(continueTarget));

  /** The logo contrasts with the bar: the white one on dark, the black one on light. */
  const dark = useDarkScheme();
  const shownError = error ?? loadError;
  const shownCourses = items ? arrangeLibrary(items, favoritesOnly) : [];
  const favoriteCount = items ? countFavorites(items) : 0;

  return (
    <div className="library">
      <header className="appbar" data-tauri-drag-region>
        <div className="appbar__brand" data-tauri-drag-region>
          <img src={dark ? "/icon-light.svg" : "/icon.svg"} alt="" width={28} height={28} />
          <span data-tauri-drag-region>Pirate Course Tracker</span>
        </div>
        <div className="appbar__actions">
          {MiniGamesDevButton && (
            <Suspense>
              <MiniGamesDevButton />
            </Suspense>
          )}
          {EmptyStartDevButton && (
            <Suspense>
              <EmptyStartDevButton active={previewEmpty} onChange={setPreviewEmpty} />
            </Suspense>
          )}
          {SHOW_DAILY_GOAL && <DailyGoal courses={items ?? []} />}
          <LanguagePicker />
          <ThemePicker
            accent={accent}
            onAccentChange={onAccentChange}
            shadow={shadow}
            onShadowChange={onShadowChange}
            wallpaper={wallpaper}
            onWallpaperChange={onWallpaperChange}
          />
          <button
            className="accent-picker__toggle"
            data-tour="help"
            onClick={showTour}
            disabled={!tour}
            aria-label={t("Ver la guía")}
            title={t("Ver la guía")}
          >
            <Icon name="help" size={16} />
          </button>
          <button className="button button--small" data-tour="add" onClick={pickFolder} disabled={opening}>
            <Icon name="plus" size={16} /> {t("Agregar curso")}
          </button>
        </div>
        <WindowControls />
      </header>

      <main className="library__main">
        <h1 className="library__title">{t("Mi aprendizaje")}</h1>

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
              title={t("Cerrar")}
            >
              <Icon name="close" size={16} />
            </button>
          </div>
        )}

        {!items && !loadError && <p className="library__loading muted">{t("Cargando tu biblioteca…")}</p>}

        {items && items.length === 0 && (
          <button className="empty-drop" onClick={pickFolder} disabled={opening}>
            <Icon name="folder" size={48} />
            <strong>{t("Agrega tu primer curso")}</strong>
            <span>{t("Arrastra aquí la carpeta del curso o elígela en tu equipo.")}</span>
            <span className="button">{t("Elegir carpeta")}</span>
            <span className="muted">{t("Cada subcarpeta se convierte en una sección y cada video en una clase.")}</span>
          </button>
        )}

        {items && items.length > 0 && continueTarget && (
          <ContinueHero
            target={continueTarget}
            onContinue={(target) => continueWith(target)}
            onShortSession={(target) => continueWith(target, { checkInMinutes: SHORT_SESSION_MINUTES })}
            onOpenLecture={(target, lectureId) => onOpen(target.root, { lectureId, autoPlay: true })}
          />
        )}

        {items && items.length > 0 && (
          <div className="library__navigation">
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
                  {VIEW_LABELS[option]()}
                  {option === "recent" && recent.length > 0 && <span className="tab-strip__count">{recent.length}</span>}
                </button>
              ))}
            </div>
            {view === "courses" && (
              <div className="library__filters">
                <button
                  data-tour="favorites"
                  className={`chip ${favoritesOnly ? "is-selected" : ""}`}
                  aria-pressed={favoritesOnly}
                  onClick={() => setFavoritesOnly(!favoritesOnly)}
                >
                  <Icon name="star" size={14} /> {t("Favoritos")}
                  <span className="chip__count">{favoriteCount}</span>
                </button>
              </div>
            )}
          </div>
        )}

        {items && items.length > 0 && view === "recent" && (
          <section key="recent" id="library-tab-panel" role="tabpanel" aria-labelledby="library-tab-recent">
            <RecentList items={recent} onOpen={(item) => onOpen(item.root, { lectureId: item.lectureId })} />
          </section>
        )}

        {items && items.length > 0 && view === "courses" && shownCourses.length === 0 && (
          <p className="library__empty-filter muted">
            {t("Aún no tienes favoritos. Marca la estrella de un curso para encontrarlo aquí.")}
          </p>
        )}

        {items && items.length > 0 && view === "courses" && shownCourses.length > 0 && (
          <section
            ref={gridRef}
            className="course-grid"
            id="library-tab-panel"
            role="tabpanel"
            aria-labelledby="library-tab-courses"
          >
            {shownCourses.map((item, order) => (
              <CourseCard
                key={item.id}
                item={item}
                order={order}
                onOpen={(i) => onOpen(i.root)}
                onRemove={removeCourse}
                onPickCover={pickCover}
                onResetCover={(i) => changeCover(i, null)}
                onToggleFavorite={toggleFavorite}
                onRename={renameCourse}
                onReveal={(i) => api.revealInFolder(i.root).catch((e) => setLoadError(String(e)))}
              />
            ))}
          </section>
        )}
      </main>

      {opening && (
        <div className="busy-overlay">
          <div className="spinner" />
          <p>{t("Leyendo el curso…")}</p>
        </div>
      )}
    </div>
  );
}
