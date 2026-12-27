import { useEffect, useState } from "react";
import { t } from "../../i18n";
import type { Lecture } from "../../types";
import Icon from "../Icon";

const COUNTDOWN_SECONDS = 5;
const TICK_MS = 1000;

interface Props {
  next: Lecture;
  /** With autoplay on it counts down and moves on by itself; otherwise it waits for a click. */
  countdown: boolean;
  onPlay: () => void;
  onCancel: () => void;
}

export default function NextUpOverlay({ next, countdown, onPlay, onCancel }: Props) {
  const [remaining, setRemaining] = useState(COUNTDOWN_SECONDS);

  useEffect(() => {
    if (!countdown) return;
    if (remaining === 0) {
      onPlay();
      return;
    }
    const timer = setTimeout(() => setRemaining(remaining - 1), TICK_MS);
    return () => clearTimeout(timer);
  }, [countdown, remaining, onPlay]);

  return (
    <div className="next-up" role="dialog" aria-label={t("Siguiente clase")}>
      <span className="next-up__label">{countdown ? t("Siguiente en {seconds} s", { seconds: remaining }) : t("Siguiente clase")}</span>
      <strong className="next-up__title">
        {next.index}. {next.title}
      </strong>
      <div className="next-up__actions">
        <button className="button" onClick={onPlay}>
          <Icon name="play" /> {t("Reproducir ahora")}
        </button>
        <button className="button button--ghost" onClick={onCancel}>
          {t("Cancelar")}
        </button>
      </div>
    </div>
  );
}
