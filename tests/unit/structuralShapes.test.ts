import { beforeAll, expect, it } from 'vitest';
import { resolve } from 'node:path';
import { classify, initializeCpp, initializeJava } from '../../src/core/classification';
import { cppProgram, javaKadane, programs } from '../fixtures/structural-programs';
beforeAll(async () => {
  await initializeCpp(resolve('public/parser/web-tree-sitter.wasm'), resolve('public/parser/tree-sitter-cpp.wasm'));
  await initializeJava(resolve('public/parser/web-tree-sitter.wasm'), resolve('public/parser/tree-sitter-java.wasm'));
});
const run = (key: string, slug: string, code: string, language = 'cpp') => classify({ problemKey: `leetcode:${key}`, slug, code, language, tags: ['Graph', 'Hash Table'] }).classification;
it.each(programs)('recognizes renamed complete %s / %s implementation', (key, slug, topic, approach, body) => {
  const result = run(key, slug, cppProgram(body));
  expect(result).toMatchObject({ topicId: topic, approachId: approach, confidence: 'medium', complexity: { basis: 'rule-estimate' } });
  expect(result.complexity.assumptions.length).toBeGreaterThan(0);
  expect(run(key, slug, '// unrelated Graph keyword\n' + cppProgram(body.replaceAll(';', '; /* comment */\n'))).topicId).toBe(topic);
});
it.each(programs)('rejects extra executable work in %s / %s', (key, slug, _topic, _approach, body) => {
  const changed = cppProgram(body.replace('{', '{ expensive();'));
  expect(run(key, slug, changed)).toMatchObject({ topicId: 'uncategorized', complexity: { time: null, space: null } });
});
it.each(programs)('does not use a known program under a different problem identity %s / %s', (_key, _slug, _topic, _approach, body) => {
  expect(run('999999', 'unrelated-problem', cppProgram(body)).topicId).toBe('uncategorized');
});
it('requires actual sorting, compaction and recurrence expressions, not keyword declarations', () => {
  for (const [key, slug, , , body] of programs.filter(p => ['977', '217', '26', '283', '53', '94', '1480'].includes(p[0]))) {
    const changed = body.replace('sort(', 'unknownSort(').replace('values[tail]=values[scan]', 'values[tail]=999').replace('current+=values[index]', 'current*=values[index]').replace('cursor->left', 'cursor->right').replace('prefix=prefix+values[index]', 'prefix=prefix-values[index]');
    expect(changed).not.toBe(body);
    expect(run(key, slug, cppProgram(changed)).topicId).toBe('uncategorized');
  }
});
it('parses Java Kadane independently and rejects hidden work, wrong recurrence, parser errors and unsupported languages', () => {
  expect(run('53', 'maximum-subarray', javaKadane, 'java')).toMatchObject({ topicId: 'dynamic-programming', approachId: 'kadane', complexity: { time: 'O(n)', space: 'O(1)', basis: 'rule-estimate' } });
  for (const changed of [javaKadane.replace('running+=', 'running*='), javaKadane.replace('Math.max', 'Math.min'), javaKadane.replace('return largest;', 'audit(); return largest;'), javaKadane.slice(0,-2)]) expect(run('53', 'maximum-subarray', changed, 'java').topicId).toBe('uncategorized');
  expect(run('53', 'maximum-subarray', javaKadane, 'python3').topicId).toBe('uncategorized');
});
it('normalizes standard namespace qualification without renaming unknown callees', () => {
  const [key, slug, topic, , body] = programs[2]!;
  expect(run(key, slug, cppProgram(body.replaceAll('vector', 'std::vector').replace('sort(', 'std::sort('))).topicId).toBe(topic);
});
