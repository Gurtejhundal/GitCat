# Website and repository presentation

The website lives in `docs/`. It is static HTML/CSS/JavaScript with local fonts, no build service, analytics, accounts, or backend. The interactive playground uses fixed illustrative samples and in-memory simulation state, never the extension or GitHub API. Refresh resets the demonstration.

## Design

Carbon `#0C0C0C`, graphite `#161616`, bone `#F2F2F0`, electric lime `#C4F82A`. Bricolage Grotesque 800 for display, IBM Plex Sans 400/600 for interface text, IBM Plex Mono 400 for code. All fonts and their OFL licenses are local. The motivational tone, rotated code cards and permission stamp extend the supplied identity. No gradient/glow, invented activity counts or fake release badge is used.

`scripts/render-presentation.mjs` renders `media/gitcat-motion.svg` and `media/gitcat-static.svg`. The animation runs once, settles after 2.8 seconds, and respects reduced motion. Embedded font data keeps the cover independent of third-party font hosts. It is labelled a decorative workflow illustration rather than a real product recording. The actual empty-state app screenshot is retained separately.

## Local verification

```sh
npm ci
npm run site:serve
# http://127.0.0.1:8768/GitCat/
npm run test:site
```

The separate browser suite checks the actual repository subpath, approach selection, consent gating/reset, Skip/Later/Escape, duplicate prevention across selections, zero network writes, asset/font loading, reduced motion, clone copying and layouts at 320/390/768/1440 pixels. Use `GITCAT_CHROME=/usr/bin/google-chrome` when Playwright Chromium is unavailable. Website test output is separate from extension test output.

## GitHub Pages

Publishing destination: `Gurtejhundal/GitCat`, `main`, `/docs`.

1. Open [repository Pages settings](https://github.com/Gurtejhundal/GitCat/settings/pages).
2. Under Build and deployment, select **Deploy from a branch**.
3. Choose **main** and **/docs**, then Save.
4. Wait for the Pages deployment and open <https://gurtejhundal.github.io/GitCat/>. Check the CSS, JS and local font requests as well as the HTML response.

`.nojekyll` avoids a Jekyll build. All runtime asset paths are relative, so the project subpath works. Subsequent pushes to `main` publish automatically once this source is enabled. [GitHub publishing-source documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

Initial Pages activation requires repository administration access. The connected source-writing tools do not expose that setting, and their GitHub App excludes administration. A workflow's normal `GITHUB_TOKEN` cannot enable Pages for the first time. Do not claim that committing `docs/` itself deploys the site. This setup must be verified separately from source publication. [Pages REST permissions](https://docs.github.com/en/rest/pages/pages).

No stable extension release is published by the website. Live capture/sync and redistribution gates remain in `STATUS.md` and `SOURCES.md`.

Latest deployment check (2026-11-30): the public Pages URL still returns HTTP 404. The site passes its local subpath browser checks; source publication alone does not verify deployment.
