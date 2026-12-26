"use strict";

// Replays the last palette app.js painted (see rememberPaintHint) before the first frame.
// Saved preferences load asynchronously, so without this every new tab would flash the
// default palette. Only plain tokens and color values are accepted, never URLs.
(() => {
  try {
    const hint = JSON.parse(localStorage.getItem("zenifiedPaint") || "null");
    if (!hint || typeof hint !== "object") return;
    const root = document.documentElement;
    for (const name of ["data-theme", "data-layout", "data-scene", "data-auto-mode", "data-custom-colors"]) {
      const value = hint.attrs?.[name];
      if (typeof value === "string" && /^[a-z0-9-]{1,32}$/.test(value)) root.setAttribute(name, value);
    }
    for (const [name, value] of Object.entries(hint.props || {})) {
      if (/^--[a-z0-9-]{1,40}$/.test(name) && typeof value === "string"
        && /^[#\w\s.,()%-]{1,120}$/.test(value) && !/url|expression|var/i.test(value)) {
        root.style.setProperty(name, value);
      }
    }
    if (hint.scheme === "light" || hint.scheme === "dark") {
      root.style.colorScheme = hint.scheme;
      document.querySelector("meta[name='color-scheme']")?.setAttribute("content", hint.scheme);
    }
  } catch {
    // No usable hint: the default palette shows until app.js applies the saved theme.
  }
})();
