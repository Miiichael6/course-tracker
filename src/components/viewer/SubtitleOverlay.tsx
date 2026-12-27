import { useRef, useState, type PointerEvent } from "react";
import { useActiveCues } from "../../hooks/useActiveCues";
import { t } from "../../i18n";
import { loadSubtitlePosition, saveSubtitlePosition } from "../../utils/preferences";
import { DEFAULT_SUBTITLE_POSITION, moveSubtitlePosition, type SubtitlePosition } from "../../utils/subtitlePosition";

interface Drag {
  pointerX: number;
  pointerY: number;
  start: SubtitlePosition;
}

/**
 * Subtitles painted over the video, draggable anywhere on it; the spot is remembered for every
 * video. Double click puts them back at the bottom. `data-interactive` keeps Video.js from
 * treating a drag as a click on the video (play/pause).
 */
export default function SubtitleOverlay({ video }: { video: HTMLVideoElement | null }) {
  const lines = useActiveCues(video);
  const [position, setPosition] = useState(loadSubtitlePosition);
  const stageRef = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);

  const place = (next: SubtitlePosition) => {
    setPosition(next);
    saveSubtitlePosition(next);
  };

  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { pointerX: event.clientX, pointerY: event.clientY, start: position };
  };

  const moveDrag = (event: PointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    if (!drag.current || !stage) return;
    const delta = { x: event.clientX - drag.current.pointerX, y: event.clientY - drag.current.pointerY };
    setPosition(moveSubtitlePosition(drag.current.start, delta, stage.getBoundingClientRect()));
  };

  const endDrag = () => {
    if (!drag.current) return;
    drag.current = null;
    saveSubtitlePosition(position);
  };

  return (
    <div className="subtitle-stage" ref={stageRef}>
      {lines.length > 0 && (
        <div
          className="subtitle-box"
          data-interactive
          style={{ left: `${position.x * 100}%`, top: `${position.y * 100}%` }}
          title={t("Arrastra para mover los subtítulos · doble clic para devolverlos abajo")}
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onDoubleClick={() => place(DEFAULT_SUBTITLE_POSITION)}
        >
          {lines.map((line, index) => (
            <span key={index}>{line}</span>
          ))}
        </div>
      )}
    </div>
  );
}
