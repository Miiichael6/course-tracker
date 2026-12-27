import { useRecentThumbnails, recentKey } from "../../hooks/useRecentThumbnails";
import { t } from "../../i18n";
import type { RecentItem } from "../../types";
import RecentLectureRow from "./RecentLectureRow";

interface Props {
  items: RecentItem[];
  onOpen: (item: RecentItem) => void;
}

/** "Últimos vistos": the lectures opened lately across every course, newest first. */
export default function RecentList({ items, onOpen }: Props) {
  const thumbnails = useRecentThumbnails(items);

  if (items.length === 0) {
    return <p className="tab-empty">{t("Aún no has visto ninguna clase. Las que abras aparecerán aquí.")}</p>;
  }

  return (
    <ul className="recent-list">
      {items.map((item, order) => (
        <RecentLectureRow key={recentKey(item)} item={item} order={order} thumbnail={thumbnails[recentKey(item)]} onOpen={onOpen} />
      ))}
    </ul>
  );
}
