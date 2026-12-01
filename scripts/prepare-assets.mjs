import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
for (const folder of ['public/fonts', 'public/parser', 'public/icons']) await mkdir(folder, { recursive: true });
for (const [family, weights] of [['bricolage-grotesque', [700, 800]], ['ibm-plex-sans', [400, 500, 600]], ['ibm-plex-mono', [400, 500, 600]]]) {
  for (const weight of weights) { const name = `${family}-latin-${weight}-normal.woff2`; await copyFile(`node_modules/@fontsource/${family}/files/${name}`, `public/fonts/${name}`); }
  await copyFile(`node_modules/@fontsource/${family}/LICENSE`, `public/fonts/${family}-OFL.txt`);
}
await copyFile('node_modules/web-tree-sitter/web-tree-sitter.wasm', 'public/parser/web-tree-sitter.wasm');
await copyFile('node_modules/@repomix/tree-sitter-wasms/out/tree-sitter-cpp.wasm', 'public/parser/tree-sitter-cpp.wasm');
await copyFile('node_modules/@repomix/tree-sitter-wasms/out/tree-sitter-java.wasm', 'public/parser/tree-sitter-java.wasm');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#0C0C0C"/><g fill="none" stroke="#F2F2F0" stroke-linejoin="round"><path d="M12 46C3 36 7 24 10 19L15 6L27 16C34 14 39 15 43 16L54 7L58 25" stroke-width="5"/><path d="m27 26-6 6 6 6m10-12 6 6-6 6M20 53l15-7" stroke-width="4" stroke-linecap="round"/></g><g fill="#F2F2F0"><circle cx="19" cy="53" r="4"/><circle cx="36" cy="45" r="4"/></g><path d="M37 57c11 1 17-8 19-16" fill="none" stroke="#C4F82A" stroke-width="5" stroke-linecap="round"/><circle cx="56" cy="35" r="6" fill="none" stroke="#C4F82A" stroke-width="4"/></svg>`;
await writeFile('public/icons/mark.svg', svg);
const browser = await chromium.launch({ headless: true, executablePath: process.env.GITCAT_CHROME });
try {
  for (const size of [16, 32, 48, 128]) {
    const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
    await page.setContent(`<style>*{box-sizing:border-box}body{margin:0}svg{width:100%;height:100%}</style>${svg}`);
    await page.screenshot({ path: `public/icons/${size}.png`, omitBackground: true }); await page.close();
  }
} finally { await browser.close(); }
