# Repository Guidelines

## Project Structure

Zenified Start Page is a Manifest V3 extension for Firefox 142+ and Zen Browser. All runtime code lives at the repository root.

- `manifest.json` declares permissions and points the new tab and homepage to `newtab.html`.
- `boot.js` applies the saved theme before first paint. `app.js` handles preferences, rendering, events, and browser APIs.
- `styles.css` defines layouts and palettes, `theme-styles.css` controls typography and shapes, and `decorations.css` supplies theme flourishes. Use `astra.css` for Astra controls and `studio.css` for its dashboard.
- `studio.js` manages workspaces, commands, planning and audio. `orbit.js` draws planets. Local assets live in `scenes/` and `sounds/`.
- `icons/` contains the extension and default shortcut icons. Keep README screenshots in `docs/screenshots/`.

## Local Development and Packaging

No dependency installation or build step is required. In Firefox, open `about:debugging`, select **This Firefox → Load Temporary Add-on**, and choose `manifest.json`. Open a new tab to test. For a quick preview, open `newtab.html` directly. Preview mode uses `localStorage` and lacks browser theme, bookmark, and history APIs.

Run `python3 scripts/package.py` from the repository root to create and verify `dist/zenified-start-page-<version>.zip`. Add new runtime files to the script’s `files` list.

## Coding Style and Naming

Use two spaces for HTML, CSS, and JavaScript and four for Python. No formatter or linter is configured. Match the surrounding code. Use double quotes and semicolons in application JavaScript, camelCase for functions and DOM IDs, UPPER_SNAKE_CASE for constants, and kebab-case for CSS classes.

Keep scripts local, readable, and dependency-free. Avoid inline handlers and remote code. For new preferences, update `DEFAULT_STATE`, validate values in `normalizeState()`, and handle cross-tab updates in `applyStateChanges()`.

## Testing

- `node --test tests/*.test.cjs` runs the full regression suite.
- `node --test tests/sync.test.cjs` runs only the cross-tab tests.

Use Node’s built-in `node:test` and name files `tests/<feature>.test.cjs`. The harness removes the literal `void initialize();` before evaluating `app.js` in a VM. Keep that statement last. Cover both extension and preview storage when changing persistence. No coverage threshold is configured.

## Commits and Pull Requests

Follow recent commits with short, imperative subjects such as `Give every theme its own flourish scene`. For releases, use `Release <version> with <summary>`.

In pull requests, describe the user-visible change, link related issues when applicable, and list automated and manual checks. Include before-and-after screenshots for visual changes.
