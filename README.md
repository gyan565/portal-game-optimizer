# portal-game-optimizer

[![CI](https://github.com/gyan565/portal-game-optimizer/actions/workflows/ci.yml/badge.svg)](https://github.com/gyan565/portal-game-optimizer/actions/workflows/ci.yml)
![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)

Turn your HTML5 game folder into **one optimized `index.html`** ready for Poki / CrazyGames — right in the browser. **No login, no server, works offline** — your files never leave your machine.

![Demo screenshot](assets/demo-screenshot.png)

**Live demo:** https://gyan565.github.io/portal-game-optimizer/

## How it works

1. Drag & drop your game files or folder (`index.html`, CSS, JS, images, audio, `.glb`)
2. CSS/JS are inlined, images/audio/GLB become data URIs, and safe minification runs (script/style/pre content and CSS strings are never altered)
3. You get a before/after size report and a portal compliance check:
   - single file + size guidance (approximate)
   - external request warnings
   - Poki SDK / CrazyGames SDK detection
   - loading tips
4. Preview the optimized single file, then download it

Missing files, duplicate filenames, external `fetch()`/`import()` calls and very large drops are reported clearly instead of failing silently. Official Poki/CrazyGames SDK URLs are recognised as allowed.

> Portal limits change often. The checks are approximate guidance — always verify the current Poki / CrazyGames documentation before submitting.

## Use offline

Download this repo and double-click `index.html`. No internet needed.

## Develop

```bash
npm test   # Node 18+, zero dependencies
```

Core logic lives in `src/optimizer.js` (also usable from Node: `require('./src/optimizer.js')`).

## License

MIT — see [LICENSE](LICENSE).
