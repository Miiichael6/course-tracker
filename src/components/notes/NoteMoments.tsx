import { useMemo } from "react";
import { noteMoments } from "../../utils/timestamps";
import Icon from "../Icon";

type Props = {
  note: string;
  /** Whether the note's lecture is the one playing, so a mark can move the player. */
  canSeek: boolean;
  onSeek: (seconds: number) => void;
};

/** The note's [mm:ss] marks in time order: a timeline of what was written at each moment. */
export default function NoteMoments({ note, canSeek, onSeek }: Props) {
  const moments = useMemo(() => noteMoments(note), [note]);

  if (moments.length === 0) {
    return (
      <p className="note-moments__empty">
        Aún no hay momentos. Usa <Icon name="clock" size={12} /> Marcar minuto (Ctrl+M) mientras ves el vídeo.
      </p>
    );
  }

  return (
    <ol className="note-moments">
      {moments.map((moment, index) => (
        <li key={`${moment.seconds}-${index}`} className="note-moments__item">
          {canSeek ? (
            <button
              type="button"
              className="note-time"
              onClick={() => onSeek(moment.seconds)}
              title={`Ir a ${moment.label}`}
            >
              <Icon name="clock" size={11} />
              {moment.label}
            </button>
          ) : (
            <span className="note-time">
              <Icon name="clock" size={11} />
              {moment.label}
            </span>
          )}
          <span className="note-moments__text">{moment.text || "Sin texto"}</span>
        </li>
      ))}
    </ol>
  );
}
