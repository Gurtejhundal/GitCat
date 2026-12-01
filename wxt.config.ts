import { defineConfig } from 'wxt';

export default defineConfig({
  srcDir: 'src',
  modules: ['@wxt-dev/module-react'],
  hooks: {
    'build:manifestGenerated': (_wxt, manifest) => {
      // WXT adds runtime script matches as required hosts; GitCat asks only on opt-in.
      delete manifest.host_permissions;
    },
  },
  vite: () => ({ plugins: [{
    name: 'gitcat-parser-csp',
    enforce: 'pre',
    transform(code, id) {
      if (!id.endsWith('/web-tree-sitter/web-tree-sitter.js')) return;
      const sites = ['ASM_CONSTS[start] = eval(func);', 'moduleExports[name] = eval(func);'];
      for (const site of sites) {
        if (!code.includes(site)) throw new Error('Parser runtime changed; repeat CSP compatibility review');
        code = code.replace(site, 'throw new Error("Dynamic JavaScript in parser grammars is disabled");');
      }
      // locateFile is always supplied; avoid embedding a second copy of the runtime WASM.
      code = code.replace('new URL("web-tree-sitter.wasm", import.meta.url).href', '"parser/web-tree-sitter.wasm"');
      return { code, map: null };
    },
  }] }),
  manifest: {
    name: 'GitCat',
    description: 'Solve. Sync. Commit. Review accepted solutions before each GitHub push.',
    permissions: ['storage', 'alarms', 'scripting'],
    optional_host_permissions: ['https://leetcode.com/*', 'https://api.github.com/*'],
    content_security_policy: { extension_pages: "script-src 'self' 'wasm-unsafe-eval'; object-src 'self'" },
    icons: { 16: '/icons/16.png', 32: '/icons/32.png', 48: '/icons/48.png', 128: '/icons/128.png' },
    web_accessible_resources: [{ resources: ['confirmation.html'], matches: ['https://leetcode.com/*'] }],
    minimum_chrome_version: '120'
  }
});
