import React from "react";
import ReactDOM from "react-dom/client";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { api } from "./api";
import App from "./App";
import DesktopWidget from "./components/widget/DesktopWidget";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/library.css";
import "./styles/player.css";
import "./styles/motion.css";
import "./styles/widget.css";

/** Label of the desktop widget's window (src-tauri/src/widget.rs); every other window is the app. */
const WIDGET_WINDOW = "widget";

const win = getCurrentWindow();
const isWidget = win.label === WIDGET_WINDOW;
if (isWidget) document.documentElement.classList.add("is-widget");

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>{isWidget ? <DesktopWidget /> : <App />}</React.StrictMode>,
);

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

// Las ventanas arrancan ocultas (tauri.conf.json y widget.rs → "visible": false) para evitar el
// destello blanco del WebView. Se muestran tras el primer frame pintado.
requestAnimationFrame(() => requestAnimationFrame(isWidget ? showWidget : showApp));
