import Icon from "../Icon";

interface Props {
  favorite: boolean;
  onToggle: () => void;
}

/** Star on a course cover that marks or unmarks it as a favorite. */
export default function FavoriteToggle({ favorite, onToggle }: Props) {
  const label = favorite ? "Quitar de favoritos" : "Añadir a favoritos";
  return (
    <button
      className={`favorite-toggle ${favorite ? "is-active" : ""}`}
      onClick={onToggle}
      aria-pressed={favorite}
      aria-label={label}
      title={label}
    >
      <Icon name="star" size={16} />
    </button>
  );
}
