import { getCurrentWindow } from "@tauri-apps/api/window";
import { useEffect, useState } from "react";
import { t } from "../../i18n";

const appWindow = getCurrentWindow();

/** Minimize / maximize / close buttons for the frameless window. */
export default function WindowControls() {
  const [maximized, setMaximized] = useState(false);

  useEffect(() => {
    let unlisten: (() => void) | undefined;
    const sync = () => appWindow.isMaximized().then(setMaximized).catch(() => {});
    sync();
    appWindow.onResized(sync).then((fn) => (unlisten = fn));
    return () => unlisten?.();
  }, []);

  return (
    <div className="window-controls">
      <button className="window-controls__button" onClick={() => appWindow.minimize()} title={t("Minimizar")} aria-label={t("Minimizar")}>
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
          <path d="M0 5.5h10" stroke="currentColor" />
        </svg>
      </button>
      <button
        className="window-controls__button"
        onClick={() => appWindow.toggleMaximize()}
        title={maximized ? t("Restaurar") : t("Maximizar")}
        aria-label={maximized ? t("Restaurar") : t("Maximizar")}
      >
        {maximized ? (
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" fill="none">
            <path d="M0.5 2.5h7v7h-7z M2.5 2.5v-2h7v7h-2" stroke="currentColor" />
          </svg>
        ) : (
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" fill="none">
            <path d="M0.5 0.5h9v9h-9z" stroke="currentColor" />
          </svg>
        )}
      </button>
      <button
        className="window-controls__button window-controls__button--close"
        onClick={() => appWindow.close()}
        title={t("Cerrar")}
        aria-label={t("Cerrar")}
      >
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
          <path d="M0 0l10 10M10 0L0 10" stroke="currentColor" />
        </svg>
      </button>
    </div>
  );
}
