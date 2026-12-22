# EnvSwitch

![Manifest V3](https://img.shields.io/badge/Manifest-V3-informational)
![WXT](https://img.shields.io/badge/built%20with-WXT-54bc4b)
![React](https://img.shields.io/badge/React-19-61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-38bdf8)

Localhost / Staging / Production environment switcher — a Manifest V3 browser
extension built with [WXT](https://wxt.dev), React, TypeScript, and Tailwind CSS.

Never retype a URL to jump between environments again. EnvSwitch remembers
every project you work on, matches the site you're currently viewing, and
lets you hop to a sibling environment in one click — path, query string, and
hash intact.

## Features

- **Projects & Environments** — group related environments (Local, Staging,
  Production, …) under a project, each with its own color tag.
- **Smart URL switching** — matches the active tab's origin against your
  configured environments and swaps it while preserving the path, query
  string, and hash. Open in the same tab (default) or a new tab via
  `Ctrl`/`Cmd`+click or the external-link icon.
- **Popup** — shows the currently matched project/environment, quick-switch
  buttons for sibling environments, a "Clear site data" action (cookies/cache/
  storage scoped to the active tab's origin), and a settings shortcut.
- **Options page** — full CRUD for projects and environments, plus JSON
  import/export of your whole configuration.
- **Badge** — the toolbar icon badge automatically shows a short code (e.g.
  `LOC`, `STG`, `PRD`) and color for the environment matching the active tab.

## Getting started

```bash
npm install
npm run dev      # Chrome, with HMR — WXT opens a dev browser automatically
npm run dev:firefox
```

## Build

```bash
npm run build           # outputs to .output/chrome-mv3
npm run build:firefox   # outputs to .output/firefox-mv3
npm run zip              # packages the build for store submission
```

## Load the unpacked extension in Chrome

1. Run `npm run build` (or `npm run dev` for a live dev build).
2. Open `chrome://extensions`.
3. Enable **Developer mode** (top right).
4. Click **Load unpacked** and select the `.output/chrome-mv3` folder
   (or `.output/chrome-mv3-dev` if you used `npm run dev`).

## Project structure

```
entrypoints/
  background.ts       Service worker: badge text/color per active tab
  popup/               Popup UI (quick switch, clear site data, settings link)
  options/             Options page UI (project/environment CRUD, import/export)
components/
  ColorDot.tsx         Small colored status dot
  EnvironmentRow.tsx   Editable environment row (options page)
utils/
  storage.ts           chrome.storage.local-backed CRUD + import/export
  url.ts               Origin matching + URL rebuilding (path/query/hash kept)
  badge.ts             Badge code + color lookup
types/
  env.ts               Project / Environment / ActiveMatch types
```

## Permissions

| Permission     | Why it's needed                                                                    |
| -------------- | ---------------------------------------------------------------------------------- |
| `storage`      | Persists your projects/environments locally via `chrome.storage.local`.            |
| `tabs`         | Reads the active tab's URL to find a matching environment and to switch/open tabs. |
| `browsingData` | Powers the popup's "Clear site data" action, scoped to the active tab's origin.    |

EnvSwitch never sends your data anywhere — everything stays on-device in
`chrome.storage.local`.

## Configuration format (for import/export)

```json
{
  "version": 1,
  "projects": [
    {
      "id": "proj-...",
      "name": "My App",
      "environments": [
        {
          "id": "env-...",
          "label": "Local",
          "baseUrl": "http://localhost:3000",
          "color": "green"
        },
        {
          "id": "env-...",
          "label": "Staging",
          "baseUrl": "https://staging.example.com",
          "color": "yellow"
        },
        {
          "id": "env-...",
          "label": "Production",
          "baseUrl": "https://example.com",
          "color": "red"
        }
      ]
    }
  ]
}
```

Importing accepts either the object above or a bare `Project[]` array, and
replaces the current configuration.
