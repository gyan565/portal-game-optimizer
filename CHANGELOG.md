# Changelog

## 1.1.0
- Polished UI: stat cards (before/after/saved/inlined), check cards, progress bar, mobile layout
- Safe minification: script/style/pre/textarea and CSS strings/calc()/media queries are never altered
- Folder drag-and-drop now reads nested folders; duplicate filenames are reported instead of silently picking the wrong file
- srcset, CSS @import, favicon and module scripts are inlined; asset strings only replaced inside scripts
- External fetch()/import() URLs are flagged; official SDK URLs stay allowed
- Clear errors for empty drops, missing index.html, duplicate paths and very large drops; report output is HTML-escaped
- Correct data-URI mime types (GLB/WASM/fonts/audio/video)

## 1.0.1
- Official Poki/CrazyGames SDK URLs are whitelisted as allowed, not flagged as blocked external requests.

## 1.0.0
- Drag & drop game files/folder, inline CSS/JS/images/audio/GLB as data URIs into one index.html
- Safe minification, before/after size report, Poki/CrazyGames compliance checks (approximate)
- Live preview of the optimized single file, offline, no login
