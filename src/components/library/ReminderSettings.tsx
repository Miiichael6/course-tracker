import { useBackgroundSettings } from "../../hooks/useBackgroundSettings";
import { t } from "../../i18n";
import type { BackgroundSettings } from "../../types";

type Toggle = keyof Pick<BackgroundSettings, "enabled" | "closeToTray" | "startWithWindows" | "showWidget">;

interface SwitchRowProps {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function SwitchRow({ label, hint, checked, onChange }: SwitchRowProps) {
  return (
    <label className="daily-goal__row reminder-settings__row" title={hint}>
      <span className="daily-goal__label">{label}</span>
      <span className="switch">
        <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
        <span className="switch__track" />
      </span>
    </label>
  );
}

/** Daily reminder, tray, desktop widget and startup options, under the goal settings. */
export default function ReminderSettings() {
  const { settings, error, update } = useBackgroundSettings();
  if (!settings) return error ? <p className="reminder-settings__error">{error}</p> : null;
  const toggle = (key: Toggle) => (checked: boolean) => update({ [key]: checked });

  return (
    <section className="reminder-settings" aria-label={t("Recordatorio, bandeja y widget")}>
      <SwitchRow
        label={t("Recordatorio diario")}
        hint={t("Un aviso al día si aún no cumpliste la meta")}
        checked={settings.enabled}
        onChange={toggle("enabled")}
      />
      <label className="daily-goal__row reminder-settings__row">
        <span className="daily-goal__label">{t("Hora del aviso")}</span>
        <input
          type="time"
          className="reminder-settings__time"
          value={settings.time}
          disabled={!settings.enabled}
          required
          // Empty while the user is still typing: keep the last valid time.
          onChange={(event) => event.target.value && update({ time: event.target.value })}
        />
      </label>
      <SwitchRow
        label={t("Minimizar a la bandeja al cerrar")}
        hint={t("La app sigue en la bandeja para poder recordarte; «Salir» en su menú la cierra")}
        checked={settings.closeToTray}
        onChange={toggle("closeToTray")}
      />
      <SwitchRow
        label={t("Widget en el escritorio")}
        hint={t("Racha, meta de hoy y la clase para continuar, sobre tu fondo de pantalla")}
        checked={settings.showWidget}
        onChange={toggle("showWidget")}
      />
      <SwitchRow label={t("Iniciar con Windows")} checked={settings.startWithWindows} onChange={toggle("startWithWindows")} />
      {error && <p className="reminder-settings__error">{error}</p>}
    </section>
  );
}
