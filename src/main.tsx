import React from "react";
import ReactDOM from "react-dom/client";
import { getCurrentWindow } from "@tauri-apps/api/window";
import App from "./App";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/library.css";
import "./styles/player.css";
import "./styles/motion.css";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

// La ventana arranca oculta (tauri.conf.json → "visible": false) para evitar el
// destello blanco del WebView. La mostramos tras el primer frame pintado.
requestAnimationFrame(() => {
  requestAnimationFrame(() => {
    const win = getCurrentWindow();
    win.show().then(() => win.setFocus()).catch(() => {});
  });
});
