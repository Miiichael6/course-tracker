import React, { useSyncExternalStore } from "react";
import ReactDOM from "react-dom/client";
import { setTheme } from "@tauri-apps/api/app";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { api } from "./api";
import App from "./App";
import DesktopWidget from "./components/widget/DesktopWidget";
import { followLanguage, language, onLanguageChange } from "./i18n";
import { disableNativeContextMenu } from "./utils/nativeContextMenu";
import { loadColorScheme } from "./utils/preferences";
import "driver.js/dist/driver.css";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/library.css";
import "./styles/player.css";
import "./styles/motion.css";
import "./styles/widget.css";
import "./styles/hatch.css";

/** Label of the desktop widget's window (src-tauri/src/widget.rs); every other window is the app. */
const WIDGET_WINDOW = "widget";

const win = getCurrentWindow();
const isWidget = win.label === WIDGET_WINDOW;
if (isWidget) document.documentElement.classList.add("is-widget");

// In development it stays, for "Inspect".
if (import.meta.env.PROD) disableNativeContextMenu();

// Light or dark as the user left it, before the window shows.
setTheme(loadColorScheme()).catch(() => {});

/** Renders everything again, keeping its state, when the language changes. */
function Root() {
  useSyncExternalStore(onLanguageChange, () => language);
  return isWidget ? <DesktopWidget /> : <App />;
}

function render() {
  ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
    <React.StrictMode>
      <Root />
    </React.StrictMode>,
  );
  // Las ventanas arrancan ocultas (tauri.conf.json y widget.rs → "visible": false) para evitar el
  // destello blanco del WebView. Se muestran tras el primer frame pintado.
  requestAnimationFrame(() => requestAnimationFrame(isWidget ? showWidget : showApp));
}

/** The widget appears without taking the focus from whatever the user is doing. */
function showWidget() {
  win.show().catch(() => {});
}

/** The app comes to the front, unless Windows opened it at sign-in: then it stays in the tray. */
function showApp() {
  api
    .launchedMinimized()
    .catch(() => false)
    .then((minimized) => (minimized ? undefined : win.show().then(() => win.setFocus())))
    .catch(() => {});
}

if (isWidget) {
  followLanguage();
  render();
} else {
  // The app tells its language to the tray, the reminders and the scanner before asking them for anything.
  const shareLanguage = () => api.setLanguage(language).catch(() => {});
  onLanguageChange(shareLanguage);
  shareLanguage().then(render);
}
