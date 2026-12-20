# offline-sync — Offline-First Teacher Tool

![CI](https://github.com/bs21082010/offline-sync/actions/workflows/ci.yml/badge.svg)
![License: MIT](https://img.shields.io/badge/License-MIT-22c55e.svg)
![PWA: Ready](https://img.shields.io/badge/PWA-Installable-38bdf8.svg)
![Dependencies: Zero](https://img.shields.io/badge/Dependencies-Zero-0284c7.svg)

An offline-first Progressive Web App for teachers to track attendance, scores, and notes with local IndexedDB storage (`js/db.js`), sync queue handling (`js/sync.js`), and a zero-dependency Node.js static server (`server.js`).

## Quick Start
```bash
node server.js
```
Open `http://127.0.0.1:5500` in your browser. Override the port with `PORT=8080 node server.js`.

## Structure
- `index.html`, `css/style.css` — Responsive UI
- `js/app.js`, `js/db.js`, `js/sync.js` — App logic, local DB, sync layer
- `sw.js`, `manifest.json`, `assets/` — PWA offline support
- `server.js` — Zero-dependency static dev server (path-traversal protected)

## License
MIT — see [LICENSE](LICENSE).
