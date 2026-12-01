/* oxlint-disable no-control-regex -- Trust-boundary validators deliberately reject control characters. */
import { Language, Parser, type Node } from 'web-tree-sitter';
import { invariant, type Classification, type ClassificationResult, type Submission } from './domain';
import { candidatesFor, metadataTopics, registryVersion, topics } from './registry';
import { safeSegment } from './paths';
import { semanticRule, syntaxFeatures } from './semantic-analysis';
import { matchStructuralShape } from './structuralShapes';

export const classifierVersion = `semantic-4:${registryVersion}`;
const extraParsers = new Map<string, Parser>();
export async function initializeLanguage(language: 'python' | 'javascript' | 'typescript', runtimeWasm: string, grammarWasm: string): Promise<void> {
  await Parser.init({ locateFile: () => runtimeWasm }); const parser = new Parser(); parser.setLanguage(await Language.load(grammarWasm)); extraParsers.set(language, parser);
}
let parser: Parser | undefined;
let javaParser: Parser | undefined;
let javaInitialization: Promise<void> | undefined;
let initialization: Promise<void> | undefined;
export function initializeCpp(runtimeWasm: string, grammarWasm: string): Promise<void> {
  return initialization ??= (async () => {
    await Parser.init({ locateFile: () => runtimeWasm });
    const language = await Language.load(grammarWasm);
    parser = new Parser(); parser.setLanguage(language);
  })();
}
export function initializeJava(runtimeWasm: string, grammarWasm: string): Promise<void> {
  return javaInitialization ??= (async () => {
    await Parser.init({ locateFile: () => runtimeWasm });
    const language = await Language.load(grammarWasm);
    javaParser = new Parser(); javaParser.setLanguage(language);
  })();
}
const compact = (node: Node | null | undefined): string => node?.text.replace(/\s+/g, '') ?? '';
const escape = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function nodes(node: Node, type: string): Node[] { return node.descendantsOfType(type); }
function has(node: Node, type: string, pattern: RegExp): boolean { return nodes(node, type).some(n => pattern.test(compact(n))); }

function twoSumRule(root: Node): { topicId: string; approachId: string; evidence: string[]; assumptions: string[] } | null {
  if (root.descendantsOfType(['preproc_def', 'preproc_function_def', 'preproc_if', 'preproc_ifdef', 'do_statement', 'switch_statement', 'try_statement', 'lambda_expression']).length) return null;
  const functions = nodes(root, 'function_definition');
  if (functions.length !== 1) return null;
  const fn = functions[0]!;
  const params = nodes(fn.childForFieldName('declarator')!, 'parameter_declaration');
  if (params.length !== 2) return null;
  const arrayParam = params[0]!, targetParam = params[1]!;
  if (!/^((std::)?vector<int>&|const(std::)?vector<int>&)/.test(compact(arrayParam)) || !compact(targetParam).startsWith('int')) return null;
  const a = nodes(arrayParam, 'identifier').at(-1)?.text;
  const t = nodes(targetParam, 'identifier').at(-1)?.text;
  if (!a || !t) return null;
  const body = fn.childForFieldName('body')!;
  const loops = [...nodes(body, 'for_statement'), ...nodes(body, 'while_statement'), ...nodes(body, 'for_range_loop')];
  const calls = nodes(body, 'call_expression');
  const boundNames = [escape(`${a}.size()`)];
  for (const declaration of nodes(body, 'init_declarator')) {
    if (compact(declaration.childForFieldName('value')) === `${a}.size()`) boundNames.push(escape(compact(declaration.childForFieldName('declarator'))));
  }
  const bound = `(?:${boundNames.join('|')})`;
  function indexLoop(loop: Node): string | null {
    if (loop.type !== 'for_statement') return null;
    const init = compact(loop.childForFieldName('initializer'));
    const match = /^(?:int|size_t|auto)(\w+)=(0|\w+\+1);$/.exec(init);
    if (!match) return null;
    const id = match[1]!;
    if (!new RegExp(`^${escape(id)}<${bound}$`).test(compact(loop.childForFieldName('condition')))) return null;
    if (![`${id}++`, `++${id}`].includes(compact(loop.childForFieldName('update')))) return null;
    return id;
  }
  if (loops.length === 2 && loops.every(loop => indexLoop(loop)) && calls.every(call => compact(call) === `${a}.size()`)) {
    const outer = loops[0]!, inner = loops[1]!;
    const i = indexLoop(outer)!, j = indexLoop(inner)!;
    const nested = inner.startIndex > outer.startIndex && inner.endIndex < outer.endIndex;
    const sum = `${a}[${i}]+${a}[${j}]`;
    const condition = nodes(inner, 'if_statement').find(n => new RegExp(`^\\(?${escape(sum)}==${escape(t)}\\)?$`).test(compact(n.childForFieldName('condition'))));
    const validReturn = condition && has(condition, 'return_statement', new RegExp(`^return\\{${escape(i)},${escape(j)}\\};$`));
    const mutations = nodes(body, 'assignment_expression');
    if (nested && validReturn && i !== j && mutations.length === 0 && nodes(body, 'update_expression').length === 2 && nodes(body, 'declaration').every(n => n.parent?.type === 'for_statement' || /^int\w+=/.test(compact(n)) && compact(n).endsWith(`${a}.size();`))) {
      return { topicId: 'arrays', approachId: 'brute-force', evidence: ['Two bounded index loops enumerate pairs; sum comparison returns their indices; no helper calls or array mutation.'], assumptions: ['n = input length; both loops bounded by n (triangular enumeration is still quadratic).', 'Auxiliary space excludes input and fixed-size returned indices.'] };
    }
  }
  if (loops.length === 1 && indexLoop(loops[0]!)) {
    const loop = loops[0]!, i = indexLoop(loop)!;
    const maps = nodes(body, 'declaration').filter(n => /^(std::)?unordered_map<int,int>\w+;$/.test(compact(n)));
    for (const map of maps) {
      const m = compact(map).match(/unordered_map<int,int>(\w+);$/)?.[1];
      if (!m) continue;
      const complement = `${t}-${a}[${i}]`;
      const lookup = nodes(loop, 'call_expression').some(n => compact(n) === `${m}.count(${complement})` || compact(n) === `${m}.find(${complement})`);
      const store = nodes(loop, 'assignment_expression').find(n => compact(n) === `${m}[${a}[${i}]]=${i}`);
      const ret = nodes(loop, 'return_statement').find(n => compact(n) === `return{${m}[${complement}],${i}};`);
      const allowedCalls = calls.every(n => [ `${a}.size()`, `${m}.count(${complement})`, `${m}.find(${complement})`, `${m}.end()` ].includes(compact(n)));
      const assignments = nodes(body, 'assignment_expression');
      const declarationsSafe = nodes(body, 'declaration').every(n => n.parent?.type === 'for_statement' || n.id === map.id || compact(n).endsWith(`=${a}.size();`));
      const loopBody = loop.childForFieldName('body');
      const statementsSafe = loopBody?.type === 'compound_statement' && loopBody.namedChildren.filter(n => n.type !== 'comment').length === 2;
      if (lookup && store && ret && ret.endIndex < store.startIndex && allowedCalls && assignments.length === 1 && declarationsSafe && statementsSafe && nodes(body, 'update_expression').length === 1 && nodes(loop, 'if_statement').some(n => [`(${m}.count(${complement}))`, `(${m}.find(${complement})!=${m}.end())`].includes(compact(n.childForFieldName('condition'))) && n.startIndex < ret.startIndex && n.endIndex >= ret.endIndex)) {
        return { topicId: 'hashing', approachId: 'hash-map', evidence: ['Complement lookup in the bounded input loop returns a previously stored index; current value/index stored after lookup.'], assumptions: ['n = input length; unordered_map operations average O(1), worst-case hashing can degrade.', 'At most n entries; auxiliary space excludes input and returned indices.'] };
      }
    }
  }
  if (loops.length === 2 && loops.filter(n => n.type === 'while_statement').length === 1 && loops.filter(n => n.type === 'for_statement').length === 1) {
    const indexed = nodes(body, 'declaration').map(compact).map(s => s.match(/^(?:std::)?vector<(?:std::)?pair<int,int>>(\w+);$/)?.[1]).find(Boolean);
    const build = loops.find(n => n.type === 'for_statement')!, sweep = loops.find(n => n.type === 'while_statement')!;
    const i = indexLoop(build);
    const condition = compact(sweep.childForFieldName('condition')).replace(/^\((.*)\)$/, '$1');
    const pointers = /^(\w+)<(\w+)$/.exec(condition);
    if (indexed && i && pointers) {
      const l = pointers[1]!, r = pointers[2]!;
      const pairPush = `${indexed}.push_back({${a}[${i}],${i}})`;
      const sortCalls = [`sort(${indexed}.begin(),${indexed}.end())`, `std::sort(${indexed}.begin(),${indexed}.end())`];
      const sorted = calls.some(n => sortCalls.includes(compact(n)) && n.startIndex > build.endIndex && n.endIndex < sweep.startIndex);
      const preservesIndices = has(build, 'call_expression', new RegExp(`^${escape(pairPush)}$`));
      const leftInit = nodes(body, 'init_declarator').some(n => compact(n) === `${l}=0`);
      const rightInit = nodes(body, 'init_declarator').some(n => compact(n) === `${r}=${indexed}.size()-1`);
      const sumExpr = `${indexed}[${l}].first+${indexed}[${r}].first`;
      const sum = nodes(sweep, 'init_declarator').find(n => compact(n.childForFieldName('value')) === sumExpr);
      const sumName = sum && compact(sum.childForFieldName('declarator'));
      const returned = `return{${indexed}[${l}].second,${indexed}[${r}].second};`;
      const equality = sumName && nodes(sweep, 'if_statement').find(n => compact(n.childForFieldName('condition')) === `(${sumName}==${t})` && has(n, 'return_statement', new RegExp(`^${escape(returned)}$`)));
      const movement = sumName && nodes(sweep, 'if_statement').find(n => compact(n.childForFieldName('condition')) === `(${sumName}<${t})` && [ `++${l};`, `${l}++;` ].includes(compact(n.childForFieldName('consequence'))) && [ `else--${r};`, `else${r}--;` ].includes(compact(n.childForFieldName('alternative'))));
      const allowedCalls = calls.every(n => [ `${a}.size()`, pairPush, ...sortCalls, `${indexed}.begin()`, `${indexed}.end()`, `${indexed}.size()` ].includes(compact(n)));
      if (sorted && preservesIndices && leftInit && rightInit && equality && movement && allowedCalls && nodes(body, 'assignment_expression').length === 0 && nodes(sweep, 'update_expression').length === 2) {
        return { topicId: 'two-pointers', approachId: 'sort-two-pointers', evidence: ['Builds value/original-index pairs, sorts them, compares endpoint sum and advances opposing pointers, returning preserved indices.'], assumptions: ['n = input length; pair preprocessing O(n), comparison sort O(n log n), opposing scan O(n).', 'O(n) auxiliary pair storage; input and fixed-size result excluded.'] };
      }
    }
  }
  // shortcut: remaining algorithms require manual review until independently tested structural rules exist.
  return null;
}
function additionalRule(root: Node, key: string, slug: string): ReturnType<typeof twoSumRule> {
  if (root.descendantsOfType(['preproc_def', 'preproc_function_def', 'preproc_if', 'preproc_ifdef', 'lambda_expression']).length) return null;
  const functions = nodes(root, 'function_definition'); if (functions.length !== 1) return null;
  const fn = functions[0]!; if (compact(fn.childForFieldName('type')) !== 'int') return null;
  const params = nodes(fn.childForFieldName('declarator')!, 'parameter_declaration');
  const first = params[0]; if (!first || !/^(?:const)?(?:std::)?vector<int>&/.test(compact(first))) return null;
  const a = nodes(first, 'identifier').at(-1)?.text; if (!a) return null;
  const body = compact(fn.childForFieldName('body'));
  if (key === 'leetcode:136' && slug === 'single-number' && params.length === 1) {
    const match = new RegExp(`^\\{int(\\w+)=0;for\\(int(\\w+):${escape(a)}\\)\\{?\\1\\^=\\2;\\}?return\\1;\\}$`).exec(body);
    if (match && new Set([a, match[1], match[2]]).size === 3) return { topicId: 'bit-manipulation', approachId: 'xor', evidence: ['A complete bounded range loop XORs each integer exactly once into a zero accumulator and returns it; no other work or helper calls.'], assumptions: ['Fixed-width integers, n = input length.', 'Auxiliary space excludes the input; the rule estimates this implementation, not algorithm correctness.'] };
  }
  if (key === 'leetcode:704' && slug === 'binary-search' && params.length === 2 && compact(params[1]).startsWith('int')) {
    const t = nodes(params[1]!, 'identifier').at(-1)?.text;
    const declaration = new RegExp(`^\\{int(\\w+)=0,(\\w+)=${escape(a)}\\.size\\(\\)-1;`).exec(body);
    const mid = nodes(fn.childForFieldName('body')!, 'while_statement')[0]?.descendantsOfType('init_declarator')[0]?.childForFieldName('declarator')?.text;
    if (t && declaration && mid) {
      const l = declaration[1]!, r = declaration[2]!;
      const expected = `{int${l}=0,${r}=${a}.size()-1;while(${l}<=${r}){int${mid}=${l}+(${r}-${l})/2;if(${a}[${mid}]==${t})return${mid};if(${a}[${mid}]<${t})${l}=${mid}+1;else${r}=${mid}-1;}return-1;}`;
      if (body === expected && new Set([a, t, l, r, mid]).size === 5) return { topicId: 'searching', approachId: 'binary-search', evidence: ['Complete implementation halves an inclusive interval, probes its midpoint and returns the original index; both branches discard the midpoint.'], assumptions: ['Sorted, nonempty integer input under the problem constraints; indices fit int.', 'Each iteration halves the remaining interval; auxiliary space excludes input.'] };
    }
  }
  return null;
}
export function classify(submission: Pick<Submission, 'problemKey' | 'slug' | 'language' | 'code' | 'tags'>): ClassificationResult {
  const candidates = candidatesFor(submission.problemKey, submission.slug);
  const secondaryTopics = metadataTopics(submission.tags);
  const unknown: Classification = {
    topicId: 'uncategorized', approachId: 'manual-review', secondaryTopics, confidence: 'low',
    evidence: ['Metadata provides candidates only; select the technique used by this implementation.'],
    complexity: { time: null, space: null, basis: 'unknown', assumptions: [] }, classifierVersion,
  };
  const language = ['cpp', 'cpp17', 'cpp20', 'cpp23'].includes(submission.language) ? 'cpp' : ['python', 'python3'].includes(submission.language) ? 'python' : submission.language;
  const selectedParser = language === 'java' ? javaParser : language === 'cpp' ? parser : extraParsers.get(language);
  if (!selectedParser) return { classification: { ...unknown, evidence: ['Language parser unavailable or unsupported; manual classification required.'] }, candidates };
  const started = performance.now();
  const tree = selectedParser.parse(submission.code, null, { progressCallback: () => performance.now() - started > 200 });
  if (!tree) selectedParser.reset();
  if (!tree) return { classification: unknown, candidates };
  try {
    if (tree.rootNode.descendantCount > 40_000) return { classification: { ...unknown, evidence: ['AST analysis size budget exceeded; manual classification required.'] }, candidates };
    if (tree.rootNode.hasError) return { classification: { ...unknown, evidence: ['Source parse contains errors; no structural classification asserted.'] }, candidates };
    const features = syntaxFeatures(tree.rootNode); unknown.evidence.push(`Parsed features: ${features.loops} loops; maximum nesting ${features.maximumLoopNesting}; ${features.calls} calls; recursion ${features.recursive ? 'observed' : 'not observed'}. These facts alone do not prove complexity.`);
    const matched = semanticRule(tree.rootNode, submission.problemKey, submission.slug, language) ?? (language === 'cpp' || language === 'java' ? matchStructuralShape(tree.rootNode, submission.problemKey, submission.slug, language, selectedParser) : null) ?? (language === 'cpp' ? submission.problemKey === 'leetcode:1' && submission.slug === 'two-sum' ? twoSumRule(tree.rootNode) : additionalRule(tree.rootNode, submission.problemKey, submission.slug) : null);
    if (!matched) return { classification: unknown, candidates };
    const candidate = candidates.find(c => c.topicId === matched.topicId && c.approachId === matched.approachId);
    if (!candidate) return { classification: unknown, candidates };
    return { classification: { ...unknown, topicId: matched.topicId, approachId: matched.approachId, confidence: 'medium', secondaryTopics: secondaryTopics.filter(t => t !== matched.topicId), evidence: matched.evidence, complexity: { time: candidate.time, space: candidate.space, basis: 'rule-estimate', assumptions: matched.assumptions } }, candidates };
  } finally { tree.delete(); }
}
export function userClassification(topicId: string, approachId: string, time: string | null, space: string | null, assumptions: string[], previous: Classification): Classification {
  invariant(topics.some(t => t.id === topicId), 'Unknown topic'); safeSegment(approachId);
  invariant([time, space].every(x => x === null || typeof x === 'string' && x.length <= 160 && !/[\u0000-\u001f]/.test(x)), 'Invalid complexity');
  invariant(assumptions.length <= 20 && assumptions.every(a => typeof a === 'string' && a.length <= 500 && !/[\u0000-\u001f]/.test(a)), 'Invalid assumptions');
  return { ...previous, topicId, approachId, confidence: 'high', evidence: ['Topic and approach selected by the user.'], complexity: { time, space, basis: time || space ? 'user-confirmed' : 'unknown', assumptions }, secondaryTopics: previous.secondaryTopics.filter(t => t !== topicId) };
}

export function sourceSimilarity(code: string, other: string, language: string): 'eol' | 'tokens' | 'structure' | 'similar-tokens' | null {
  if (code === other) return null;
  if (code.replace(/\r\n?/g, '\n') === other.replace(/\r\n?/g, '\n')) return 'eol';
  const selected = ['cpp', 'cpp17', 'cpp20', 'cpp23'].includes(language) ? parser : language === 'java' ? javaParser : extraParsers.get(language === 'python3' ? 'python' : language);
  if (!selected) return null;
  const print = (source: string) => {
    const started = performance.now(), tree = selected.parse(source, null, { progressCallback: () => performance.now() - started > 200 });
    if (!tree) { selected.reset(); return null; }
    try {
      if (tree.rootNode.hasError || tree.rootNode.descendantCount > 40_000) return null;
      const tokens: string[] = [], shape: string[] = [], pending: (Node | string)[] = [tree.rootNode];
      while (pending.length) {
        const node = pending.pop()!; if (typeof node === 'string') { shape.push(node); continue; }
        if (['comment', 'line_comment', 'block_comment'].includes(node.type)) continue;
        shape.push(node.type, '('); pending.push(')');
        if (!node.childCount) { tokens.push(`${node.type}:${node.text}`); shape.push(node.type === 'identifier' ? '@' : node.text); }
        else for (const child of node.children.reverse()) pending.push(child);
      }
      return { tokens, shape: shape.join('\x1f') };
    } finally { tree.delete(); }
  };
  const a = print(code), b = print(other); if (!a || !b) return null;
  if (a.tokens.join('\x1f') === b.tokens.join('\x1f')) return 'tokens';
  if (a.shape === b.shape) return 'structure';
  if (Math.min(a.tokens.length, b.tokens.length) < 30 || Math.max(a.tokens.length, b.tokens.length) / Math.min(a.tokens.length, b.tokens.length) > 1.1) return null;
  const grams = (tokens: string[]) => new Set(tokens.slice(0, -4).map((_, n) => tokens.slice(n, n + 5).join('\x1f')));
  const left = grams(a.tokens), right = grams(b.tokens), overlap = [...left].filter(t => right.has(t)).length;
  return overlap / (left.size + right.size - overlap) >= .92 ? 'similar-tokens' : null;
}
