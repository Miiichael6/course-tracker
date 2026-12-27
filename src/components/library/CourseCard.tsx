import { useCourseCover } from "../../hooks/useCourseCover";
import { useCallback, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { t, tn } from "../../i18n";
import type { LibraryItem } from "../../types";
import { formatRelative, percent } from "../../utils/format";
import { staleDays } from "../../utils/stale";
import Icon from "../Icon";
import ContextMenu, { type ContextMenuItem, type MenuPoint } from "../player/ContextMenu";
import CourseTitleInput from "./CourseTitleInput";
import FavoriteToggle from "./FavoriteToggle";

interface Props {
  item: LibraryItem;
  /** Position in the grid, so the cards appear one after another. */
  order: number;
  onOpen: (item: LibraryItem) => void;
  onRemove: (item: LibraryItem) => void;
  onPickCover: (item: LibraryItem) => void;
  onResetCover: (item: LibraryItem) => void;
  onToggleFavorite: (item: LibraryItem) => void;
  /** Null goes back to the folder's name. */
  onRename: (item: LibraryItem, title: string | null) => void;
  onReveal: (item: LibraryItem) => void;
}

const HUE_STEPS = 360;
/** Between the options button and its menu. */
const MENU_GAP = 4;

/** Same course, same cover color. */
function coverHue(id: string): number {
  // The blues (200-260) are left out: they clash with the black and the warm light around the cards.
  const hue = (parseInt(id.slice(0, 6), 16) % HUE_STEPS) * (300 / HUE_STEPS);
  return Math.round(hue < 200 ? hue : hue + 60);
}

function initials(title: string): string {
  return title
    .split(/\s+/)
    .filter((word) => /^[\p{L}\p{N}]/u.test(word))
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
}

export default function CourseCard({
  item,
  order,
  onOpen,
  onRemove,
  onPickCover,
  onResetCover,
  onToggleFavorite,
  onRename,
  onReveal,
}: Props) {
  const done = percent(item.completed, item.totalLectures);
  const hue = coverHue(item.id);
  const started = item.completed > 0;
  const finished = started && item.completed === item.totalLectures;
  const cover = useCourseCover(item);
  const idleDays = staleDays(item, Date.now() / 1000);

  const [menu, setMenu] = useState<MenuPoint | null>(null);
  const [renaming, setRenaming] = useState(false);
  const closeMenu = useCallback(() => setMenu(null), []);

  // React moves the cards in the page when they change order, which would replay their entrance.
  const [firstOrder] = useState(order);
  const [settled, setSettled] = useState(false);
  if (!settled && order !== firstOrder) setSettled(true);

  // The star celebrates only when the course becomes a favorite, not when the library opens.
  const [wasFavorite, setWasFavorite] = useState(item.favorite);
  const [justMarked, setJustMarked] = useState(false);
  if (item.favorite !== wasFavorite) {
    setWasFavorite(item.favorite);
    setJustMarked(item.favorite);
  }

  const openMenu = (event: MouseEvent) => {
    // The name field keeps the native menu, with cut, copy and paste.
    if (event.target instanceof HTMLTextAreaElement) return;
    event.preventDefault();
    setMenu({ x: event.clientX, y: event.clientY });
  };

  // Pressing the button already closes an open menu (useDismiss): that click must not open it again.
  const pressedWhileOpen = useRef(false);
  const toggleMenu = (event: MouseEvent<HTMLButtonElement>) => {
    const fromPointer = event.detail > 0;
    if (fromPointer && pressedWhileOpen.current) return;
    const { left, top, bottom } = event.currentTarget.getBoundingClientRect();
    setMenu({ x: left, y: bottom + MENU_GAP, above: top - MENU_GAP });
  };

  const menuItems: ContextMenuItem[] = [
    { icon: "play", label: t("Abrir curso"), onSelect: () => onOpen(item), disabled: !item.exists },
    { icon: "folder", label: t("Mostrar en la carpeta"), onSelect: () => onReveal(item), disabled: !item.exists },
    {
      icon: "star",
      label: item.favorite ? t("Quitar de favoritos") : t("Marcar como favorito"),
      onSelect: () => onToggleFavorite(item),
    },
    "separator",
    { icon: "pencil", label: t("Cambiar nombre"), onSelect: () => setRenaming(true) },
    ...(item.customTitle !== null
      ? [{ icon: "back", label: t("Usar el nombre de la carpeta"), onSelect: () => onRename(item, null) } as const]
      : []),
    { icon: "image", label: t("Elegir una portada…"), onSelect: () => onPickCover(item), disabled: !item.exists },
    ...(item.coverImage !== null
      ? [
          {
            icon: "video",
            label: t("Usar un fotograma del curso"),
            onSelect: () => onResetCover(item),
            disabled: !item.exists,
          } as const,
        ]
      : []),
    "separator",
    { icon: "trash", label: t("Quitar de la biblioteca"), onSelect: () => onRemove(item), danger: true },
  ];

  return (
    <>
      <article
        onContextMenu={openMenu}
        data-flip={item.id}
        className={`course-card ${item.exists ? "" : "course-card--missing"} ${settled ? "is-settled" : ""} ${justMarked ? "is-just-marked" : ""}`}
        style={{ "--stagger": order } as CSSProperties}
      >
        <div className="course-card__media">
          <button
            className="course-card__cover"
            style={{ background: `hsl(${hue} 36% 31%)` }}
            onClick={() => onOpen(item)}
            aria-label={t("Abrir {title}", { title: item.title })}
            disabled={!item.exists}
            title={item.exists ? t("Abrir curso") : t("La carpeta ya no existe")}
          >
            {cover ? (
              <img className="course-card__image" src={cover} alt="" />
            ) : (
              <span className="course-card__initials">{initials(item.title)}</span>
            )}
            {item.exists && (
              <span className="course-card__play">
                <Icon name="play" size={26} />
              </span>
            )}
          </button>
          <FavoriteToggle
            favorite={item.favorite}
            celebrating={justMarked}
            onToggle={() => onToggleFavorite(item)}
            onCelebrated={() => setJustMarked(false)}
          />
        </div>

        <div className="course-card__body">
          <div className="course-card__heading">
            {renaming ? (
              <CourseTitleInput
                title={item.title}
                onSave={(title) => onRename(item, title)}
                onClose={() => setRenaming(false)}
              />
            ) : (
              <h3 className="course-card__title" title={item.title + "\n" + item.root}>
                {item.title}
              </h3>
            )}
            <button
              className="icon-button"
              onPointerDown={() => (pressedWhileOpen.current = menu !== null)}
              onClick={toggleMenu}
              aria-haspopup="menu"
              aria-expanded={menu !== null}
              aria-label={t("Opciones de {title}", { title: item.title })}
              title={t("Opciones")}
            >
              <Icon name="more" size={18} />
            </button>
          </div>
          {!item.exists && <p className="course-card__path" title={item.root}>{item.root}</p>}

          {item.exists ? (
            <>
              <div className="progress" aria-label={t("{percent} % completado", { percent: done })}>
                <div className="progress__fill" style={{ width: `${done}%` }} />
              </div>
              {finished ? (
                <p className="course-card__meta course-card__meta--done">
                  <Icon name="check" size={14} /> {tn("Completado · {n} clases", item.totalLectures)}
                </p>
              ) : (
                <p className="course-card__meta">
                  {tn("{done} de {n} clases · {percent} %", item.totalLectures, { done: item.completed, percent: done })}
                </p>
              )}
            </>
          ) : (
            <p className="course-card__warning">
              <Icon name="alert" size={14} /> {t("Carpeta no encontrada")}
            </p>
          )}

          <footer className="course-card__footer">
            <span className="muted">
              {idleDays !== null
                ? tn("Hace {n} días · ¿lo retomas?", idleDays)
                : t("Abierto {when}", { when: formatRelative(item.lastOpened) })}
            </span>
            {item.exists ? (
              <button className="button button--small button--ghost" onClick={() => onOpen(item)}>
                {finished ? t("Repasar") : started ? t("Continuar") : t("Empezar")}
              </button>
            ) : (
              <button className="button button--small button--ghost" onClick={() => onRemove(item)}>
                {t("Quitar")}
              </button>
            )}
          </footer>
        </div>
      </article>
      {menu && <ContextMenu at={menu} label={t("Opciones de {title}", { title: item.title })} items={menuItems} onClose={closeMenu} />}
    </>
  );
}
