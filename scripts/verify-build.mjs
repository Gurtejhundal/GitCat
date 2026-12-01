import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
const root = '.output/chrome-mv3';
const manifest = JSON.parse(await readFile(join(root, 'manifest.json'), 'utf8'));
assert.equal(manifest.manifest_version, 3);
assert.equal(manifest.host_permissions, undefined, 'Hosts must be optional');
assert.deepEqual([...manifest.optional_host_permissions].sort(), ['https://api.github.com/*', 'https://leetcode.com/*']);
assert.deepEqual([...manifest.permissions].sort(), ['alarms', 'scripting', 'storage']);
assert.deepEqual(manifest.web_accessible_resources, [{ resources: ['confirmation.html'], matches: ['https://leetcode.com/*'] }]);
assert(!manifest.content_scripts, 'Content scripts must be registered after opt-in');
assert(!manifest.content_security_policy.extension_pages.includes("'unsafe-eval'"));
async function walk(path) {
  for (const name of await readdir(path)) {
    const file = join(path, name);
    if ((await stat(file)).isDirectory()) await walk(file);
    else if (name.endsWith('.js')) {
      const source = await readFile(file, 'utf8');
      assert(!/\beval\s*\(|new\s+Function\s*\(/.test(source), `Dynamic JavaScript in ${file}`);
      assert(!source.includes('data:application/wasm;base64'), 'Do not embed duplicate parser WASM');
    }
  }
}
await walk(root);
for (const grammar of ['cpp', 'java', 'python', 'javascript', 'typescript']) {
  const bytes = await readFile(join(root, `parser/tree-sitter-${grammar}.wasm`));
  assert.equal(bytes.readUInt32LE(0), 0x6d736100, `Invalid ${grammar} WASM`);
  assert((await readFile(join(root, `licenses/tree-sitter-${grammar}-MIT.txt`), 'utf8')).includes('MIT'));
}
for (const size of [16, 32, 48, 128]) {
  const bytes = await readFile(join(root, `icons/${size}.png`));
  assert.equal(bytes.readUInt32BE(16), size); assert.equal(bytes.readUInt32BE(20), size);
}
console.log('MV3 permissions, CSP, bundled scripts and icon dimensions verified.');
