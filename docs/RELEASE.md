# Local packaging and release gates

Use Node 22+ (tested with 24), npm and Python 3. No backend is needed.

```sh
npm ci
npm run check
npx playwright install chromium
npm run test:e2e
npm run test:site
npm run package:local
```

If using installed Chrome instead, prefix browser commands with `GITCAT_CHROME=/usr/bin/google-chrome`. `package:local` builds, checks permissions/CSP/icons, verifies manifest/package versions, creates a deterministic ZIP and compares every archived byte/CRC with the build. It writes `dist/gitcat-0.4.0-local-evaluation.zip` and its `.sha256` file. These are ignored local artifacts, not a public stable release.

Extract the ZIP, open Chrome **Extensions**, enable **Developer mode**, choose **Load unpacked**, and select the extracted folder containing `manifest.json`. Alternatively load `.output/chrome-mv3` after building. Chrome does not install this ZIP directly. Reload the extension after updating, then reload enabled LeetCode tabs. Existing IndexedDB v1/v2 captures are preserved and source-free history is backfilled during upgrade to v4; schema 2 repositories require this client version or newer.

Before publishing a release:

1. Perform and record every own-account live check in [TESTING.md](TESTING.md), including a separately approved private-repository write, exact immutable code, native optional-host prompts, account switches and worker/network recovery.
2. Exercise a real protected-branch review PR, empty repository initialization, selected legacy migration and rollback. Inspect all before/after bytes remotely, verify no extra commit after lost responses, and retain sanitized evidence without credentials.
3. Finish upstream grammar-binary source tracing, dependency/asset rights review and the owner's application/brand license decision. Do not bundle the ignored external catalogue snapshot.
4. Complete keyboard/screen-reader/physical-device checks and final branding review. Confirm privacy text matches the exact permissions of the packaged build.
5. Obtain explicit store/release publication approval. The source repository push is not that approval. Never publish store credentials or tokens.

Until these gates pass, label archives and descriptions **local evaluation** and keep other adapters disabled. See [verification.json](verification.json) for the checks actually performed.
