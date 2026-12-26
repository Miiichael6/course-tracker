/** Fields where the WebView's menu is useful: it offers cut, copy, paste and spelling. */
const EDITABLE = 'input, textarea, [contenteditable]:not([contenteditable="false"])';

/** Hides the WebView's own right-click menu (Back, Refresh, Print…), except in text fields. */
export function disableNativeContextMenu() {
  window.addEventListener("contextmenu", (event) => {
    if (event.target instanceof Element && event.target.closest(EDITABLE)) return;
    event.preventDefault();
  });
}
