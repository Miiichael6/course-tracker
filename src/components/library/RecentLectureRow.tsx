import type { CSSProperties } from "react";
import { t } from "../../i18n";
import type { RecentItem } from "../../types";
import { formatRelative } from "../../utils/format";
import { recentFraction } from "../../utils/recent";
import Icon from "../Icon";
import { LECTURE_KIND_ICONS } from "../lectureKindIcons";

interface Props {
  item: RecentItem;
  /** Position in the list, so the rows appear one after another. */
  order: number;
  thumbnail: string | undefined;
  onOpen: (item: RecentItem) => void;
}

/** One lecture in "Últimos vistos": opens its course right on it. */
export default function RecentLectureRow({ item, order, thumbnail, onOpen }: Props) {
  const watched = Math.round(recentFraction(item) * 100);

  return (
    <li style={{ "--stagger": order } as CSSProperties}>
      <button
        className="recent-row"
        onClick={() => onOpen(item)}
        disabled={!item.exists}
        title={item.exists ? t("Seguir con esta clase") : t("La carpeta del curso ya no existe")}
      >
        <span className="recent-row__thumb">
          {thumbnail ? <img src={thumbnail} alt="" /> : <Icon name={LECTURE_KIND_ICONS[item.kind]} size={22} />}
          {item.exists && (
            <span className="recent-row__play">
              <Icon name="play" size={18} />
            </span>
          )}
        </span>
        <span className="recent-row__text">
          <strong className="recent-row__title">{item.title}</strong>
          <span className="recent-row__course">
            {item.courseTitle} · {item.section}
          </span>
          {watched > 0 && (
            <span className="progress recent-row__progress" aria-label={t("{percent} % visto", { percent: watched })}>
              <span className="progress__fill" style={{ width: `${watched}%` }} />
            </span>
          )}
        </span>
        <span className="recent-row__when muted">
          {item.completed ? (
            <span className="recent-row__done">
              <Icon name="check" size={14} /> {t("Completada")}
            </span>
          ) : (
            formatRelative(item.watchedAt)
          )}
        </span>
      </button>
    </li>
  );
}
