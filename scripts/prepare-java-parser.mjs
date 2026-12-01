import { copyFile, mkdir } from 'node:fs/promises';
await mkdir('public/parser', { recursive: true });
for (const language of ['java', 'python', 'javascript', 'typescript']) await copyFile(`node_modules/@repomix/tree-sitter-wasms/out/tree-sitter-${language}.wasm`, `public/parser/tree-sitter-${language}.wasm`);
