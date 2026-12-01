import { copyFile, mkdir } from 'node:fs/promises';
await mkdir('public/parser', { recursive: true });
await copyFile('node_modules/@repomix/tree-sitter-wasms/out/tree-sitter-java.wasm', 'public/parser/tree-sitter-java.wasm');
