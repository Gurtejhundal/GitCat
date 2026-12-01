import { afterAll, beforeAll, expect, it } from 'vitest';
import { resolve } from 'node:path';
import { writeFileSync } from 'node:fs';
import { classify, classifierVersion, initializeCpp, initializeJava, initializeLanguage } from '../../src/core/classification';
import { benchmark } from '../fixtures/classifier-benchmark';
beforeAll(async () => {
  const runtime = resolve('public/parser/web-tree-sitter.wasm');
  await initializeCpp(runtime, resolve('public/parser/tree-sitter-cpp.wasm')); await initializeJava(runtime, resolve('public/parser/tree-sitter-java.wasm'));
  for (const language of ['python', 'javascript', 'typescript'] as const) await initializeLanguage(language, runtime, resolve(`public/parser/tree-sitter-${language}.wasm`));
});
const results: { id: string; language: string; expected: string; actual: string; correct: boolean; classified: boolean }[] = [];
it.each(benchmark)('$id', row => {
  const result = classify({ problemKey: `leetcode:${row.key}`, slug: row.slug, language: row.language, code: row.code, tags: ['Array', 'Hash Table', 'Graph'] }).classification;
  results.push({ id: row.id, language: row.language, expected: `${row.topic}/${row.approach}`, actual: `${result.topicId}/${result.approachId}`, correct: result.topicId === row.topic && result.approachId === row.approach, classified: result.topicId !== 'uncategorized' });
  expect(result, row.id).toMatchObject({ topicId: row.topic, approachId: row.approach });
  expect(result.complexity.basis).toBe(row.topic === 'uncategorized' ? 'unknown' : 'rule-estimate');
  if (row.topic === 'uncategorized') expect(result.complexity.time).toBeNull();
});
afterAll(() => {
  if (process.env.GITCAT_BENCHMARK_UPDATE !== '1') return;
  const known = benchmark.filter(row => row.topic !== 'uncategorized').length;
  writeFileSync('docs/classifier-benchmark.json', JSON.stringify({ version: 1, classifierVersion, corpus: 'Authored synthetic fixtures, not a representative sample of all accepted programs', cases: results.length, knownPositiveCases: known, correct: results.filter(r => r.correct).length, classified: results.filter(r => r.classified).length, falsePositiveCases: results.filter(r => r.classified && r.expected.startsWith('uncategorized')).length, limits: ['Graph and unmodelled DP examples deliberately remain unknown.', 'Parser availability is not technique coverage. No global accuracy or full approach coverage is claimed.'], results }, null, 2) + '\n');
});
it('related-source warnings preserve literal/control-flow differences and never assert semantic equivalence', async () => {
  const { sourceSimilarity } = await import('../../src/core/classification');
  const code = 'int solve(int value){return value+1;}';
  expect(sourceSimilarity(code + '\n', code + '\r\n', 'cpp')).toBe('eol');
  expect(sourceSimilarity(code, '// authored comment\n' + code.replaceAll('value', 'value /* local */'), 'cpp')).toBe('tokens');
  expect(sourceSimilarity(code, code.replaceAll('value', 'renamed'), 'cpp')).toBe('structure');
  expect(sourceSimilarity(code, code.replace('+1', '+2'), 'cpp')).toBeNull();
  expect(sourceSimilarity(code, 'broken source {', 'cpp')).toBeNull();
  expect(sourceSimilarity('if ready:\n run()\nfinish()', 'if ready:\n run()\n finish()', 'python3')).toBe('tokens');
});
it('versioned registry manifest binds distributed catalogue, approaches and parser bytes', async () => {
  const { readFile } = await import('node:fs/promises'); const { createHash } = await import('node:crypto');
  const manifest = JSON.parse(await readFile('registry/manifest.json', 'utf8'));
  for (const entry of [manifest.catalogue, manifest.approaches, ...manifest.parsers.map((p: { language: string; sha256: string }) => ({ ...p, path: `public/parser/tree-sitter-${p.language}.wasm` }))]) expect(createHash('sha256').update(await readFile(entry.path)).digest('hex')).toBe(entry.sha256);
  expect(manifest.catalogue.coverage).toContain('not complete');
});
