import type { CSSProperties } from "react";
import { t } from "../../i18n";
import Icon from "../Icon";

const SPARKS = 8;

interface Props {
  favorite: boolean;
  /** Just marked: the star pops and throws sparks once. */
  celebrating: boolean;
  onToggle: () => void;
  onCelebrated: () => void;
}

/** Star on a course cover that marks or unmarks it as a favorite. */
export default function FavoriteToggle({ favorite, celebrating, onToggle, onCelebrated }: Props) {
  const label = favorite ? t("Quitar de favoritos") : t("Añadir a favoritos");
  return (
    <button
      className={`favorite-toggle ${favorite ? "is-active" : ""} ${celebrating ? "is-celebrating" : ""}`}
      onClick={onToggle}
      aria-pressed={favorite}
      aria-label={label}
      title={label}
    >
      <Icon name="star" size={16} />
      {celebrating && (
        <span
          className="favorite-toggle__sparks"
          aria-hidden="true"
          onAnimationEnd={onCelebrated}
        >
          {Array.from({ length: SPARKS }, (_, piece) => (
            <span key={piece} style={{ "--piece": piece, "--pieces": SPARKS } as CSSProperties} />
          ))}
        </span>
      )}
    </button>
  );
}
