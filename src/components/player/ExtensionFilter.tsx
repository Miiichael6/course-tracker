import { useEffect, useRef, useState } from "react";
import { t } from "../../i18n";
import Icon from "../Icon";

interface Props {
  /** File extensions to choose from; with fewer than two there is nothing to filter and the row folds away. */
  extensions: string[];
  expanded: boolean;
  active: string | null;
  onChange: (extension: string | null) => void;
}

/** How much of the visible width each arrow moves. */
const PAGE = 0.8;

/** One-line carousel of file type chips. The row, and each chip, animate in and out. */
export default function ExtensionFilter({ extensions, expanded, active, onChange }: Props) {
  const open = expanded && extensions.length > 1;
  // What is drawn: the current chips plus the ones still playing their exit.
  const [chips, setChips] = useState(open ? extensions : []);
  const next = open ? withLeaving(chips, extensions) : chips;
  if (next.join() !== chips.join()) setChips(next);

  const stripRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ left: false, right: false });

  useEffect(() => {
    const strip = stripRef.current;
    const track = trackRef.current;
    if (!strip || !track) return;
    const update = () => {
      const left = strip.scrollLeft > 1;
      const right = strip.scrollLeft + strip.clientWidth < strip.scrollWidth - 1;
      setMore((current) => (current.left === left && current.right === right ? current : { left, right }));
    };
    // A mouse wheel only turns vertically; not passive, so the page doesn't scroll as well.
    const onWheel = (event: WheelEvent) => {
      if (strip.scrollWidth <= strip.clientWidth || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      event.preventDefault();
      strip.scrollLeft += event.deltaY;
    };
    // The track too: its chips grow and shrink while they come and go.
    const observer = new ResizeObserver(update);
    observer.observe(strip);
    observer.observe(track);
    strip.addEventListener("scroll", update, { passive: true });
    strip.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      observer.disconnect();
      strip.removeEventListener("scroll", update);
      strip.removeEventListener("wheel", onWheel);
    };
  }, []);

  const page = (direction: 1 | -1) => {
    const strip = stripRef.current;
    strip?.scrollBy({ left: direction * strip.clientWidth * PAGE, behavior: "smooth" });
  };

  return (
    <div
      className={`extension-filter${open ? " is-open" : ""}`}
      inert={!open}
      onTransitionEnd={(event) => {
        if (!open && event.target === event.currentTarget && event.propertyName === "grid-template-rows") setChips([]);
      }}
    >
      <div className="extension-filter__fold">
        <div className="extension-filter__carousel" data-more-left={more.left} data-more-right={more.right}>
          <div className="extension-filter__strip" ref={stripRef}>
            <div className="extension-filter__track" ref={trackRef} role="group" aria-label={t("Filtrar por tipo de archivo")}>
              {chips.map((ext) => {
                const leaving = open && !extensions.includes(ext);
                return (
                  <button
                    key={ext}
                    type="button"
                    className={`filter-chip${active === ext ? " filter-chip--active" : ""}${leaving ? " is-leaving" : ""}`}
                    aria-pressed={active === ext}
                    disabled={leaving}
                    onClick={(event) => {
                      onChange(active === ext ? null : ext);
                      event.currentTarget.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
                    }}
                    onAnimationEnd={() => {
                      if (leaving) setChips((current) => current.filter((other) => other !== ext));
                    }}
                  >
                    {ext}
                  </button>
                );
              })}
            </div>
          </div>
          <button
            type="button"
            className="icon-button extension-filter__arrow extension-filter__arrow--left"
            disabled={!more.left}
            onClick={() => page(-1)}
            title={t("Tipos anteriores")}
          >
            <Icon name="back" size={14} />
          </button>
          <button
            type="button"
            className="icon-button extension-filter__arrow extension-filter__arrow--right"
            disabled={!more.right}
            onClick={() => page(1)}
            title={t("Más tipos")}
          >
            <Icon name="forward" size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}

/** The current extensions in order, with the ones that are gone kept where they were. */
function withLeaving(drawn: string[], current: string[]): string[] {
  const result = [...current];
  drawn.forEach((ext, index) => {
    if (!current.includes(ext)) result.splice(Math.min(index, result.length), 0, ext);
  });
  return result;
}
