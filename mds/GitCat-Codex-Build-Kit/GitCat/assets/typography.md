# GitCat type direction

New fonts: Bricolage Grotesque for wordmark/headings (weight 700–800, tight tracking -0.04em), IBM Plex Sans for UI (400/500/600), IBM Plex Mono for code and numerical stats (400/500/600). Doto optional accent, used sparingly. The existing board's typography is superseded; its cropped wordmark is an original raster reference, not a new-font rendering. Codex should build a custom lowercase wordmark specimen using the chosen font, compare with the supplied logo and export SVG after design approval. Production fonts locally bundled only from official sources, retain licenses. Do not fake font samples or ship substitute without labelling.

Sizing: popup title 20/24, body 13/19, labels 11/15, metrics 28/32; dashboard heading 28/34, KPI 36/40, table 13/20. Monospace tabular numbers. Font fallback: system-ui and ui-monospace; no faux bold. Use off-white with lime accents. CSS tokens in `tokens.css`.
