import type { KeyboardEvent } from "react";
import Icon, { type IconName } from "../Icon";

interface Props {
  icon: IconName;
  label: string;
  /** What switching it on does; shown as the row's tooltip. */
  description: string;
  checked: boolean;
  onToggle: () => void;
}

/**
 * A row with an on/off switch inside the player's settings menu. It isn't one of the menu's own
 * items (the skin can't take them), so it handles its own click and Enter/Space.
 */
export default function MenuSwitchItem({ icon, label, description, checked, onToggle }: Props) {
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    onToggle();
  };

  return (
    <div
      role="menuitemcheckbox"
      aria-checked={checked}
      tabIndex={0}
      className="media-menu-trigger-item menu-switch-item"
      title={description}
      onClick={onToggle}
      onKeyDown={onKeyDown}
    >
      <Icon name={icon} className="media-menu-trigger-item-icon" />
      <span>{label}</span>
      <span className="media-menu-hint">
        <span className="menu-switch" aria-hidden="true" />
      </span>
    </div>
  );
}
