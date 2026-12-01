import type { Node } from 'web-tree-sitter';
const comments = new Set(['comment', 'line_comment', 'block_comment']);
export function astText(node: Node | null | undefined): string {
  const pieces: string[] = [], pending = node ? [node] : [];
  while (pending.length) { const next = pending.pop()!; if (comments.has(next.type)) continue; if (!next.childCount) pieces.push(next.text); else for (const child of next.children.reverse()) pending.push(child); }
  return pieces.join('');
}
const statements = (node: Node | null): Node[] => !node ? [] : ['compound_statement', 'block', 'statement_block'].includes(node.type) ? node.namedChildren.filter(n => !comments.has(n.type)) : [node];
const expression = (node: Node): Node => node.type === 'expression_statement' && node.namedChildCount === 1 ? node.namedChildren[0]! : node;
const functions = (root: Node) => root.descendantsOfType(['function_definition', 'method_declaration', 'function_declaration', 'method_definition', 'function_expression', 'arrow_function']);
function zero(node: Node | undefined): string | null {
  if (!node) return null;
  const expr = expression(node);
  const declarations = ['assignment'].includes(expr.type) ? [expr] : expr.descendantsOfType(['init_declarator', 'variable_declarator']);
  if (declarations.length !== 1) return null;
  const value = declarations[0]!, name = value.childForFieldName('declarator') ?? value.childForFieldName('name') ?? value.childForFieldName('left');
  const initial = value.childForFieldName('value') ?? value.childForFieldName('right');
  return name?.type === 'identifier' && astText(initial) === '0' ? name.text : null;
}
function iteration(loop: Node, input: string, language: string): { variable: string; value: string } | null {
  const declaration = loop.childForFieldName('declarator') ?? loop.childForFieldName('name') ?? loop.childForFieldName('left');
  let variable = declaration?.type === 'identifier' ? declaration.text : declaration?.descendantsOfType('identifier').at(-1)?.text ?? '';
  const iterable = astText(loop.childForFieldName('right') ?? loop.childForFieldName('value'));
  let value = variable;
  if (loop.type === 'for_statement' && language !== 'python') {
    variable = zero(loop.childForFieldName('initializer') ?? loop.childForFieldName('init') ?? undefined) ?? '';
    const bound = language === 'cpp' ? `${input}.size()` : `${input}.length`;
    if (!variable || astText(loop.childForFieldName('condition')) !== `${variable}<${bound}` || ![`${variable}++`, `++${variable}`, `${variable}+=1`].includes(astText(loop.childForFieldName('update') ?? loop.childForFieldName('increment')))) return null;
    value = `${input}[${variable}]`;
  } else if (language === 'python' && loop.type === 'for_statement' && iterable === `range(len(${input}))`) value = `${input}[${variable}]`;
  else if (!['for_range_loop', 'enhanced_for_statement', 'for_in_statement', 'for_statement'].includes(loop.type) || iterable !== input || loop.type === 'for_in_statement' && astText(loop.childForFieldName('operator')) !== 'of') return null;
  return variable ? { variable, value } : null;
}
export function syntaxFeatures(root: Node) {
  const loops = new Set(['for_statement', 'for_range_loop', 'enhanced_for_statement', 'for_in_statement', 'while_statement', 'do_statement']);
  let count = 0, nesting = 0;
  for (const loop of root.descendantsOfType([...loops])) {
    count++; let depth = 1, parent = loop.parent;
    while (parent) { if (loops.has(parent.type)) depth++; parent = parent.parent; } nesting = Math.max(nesting, depth);
  }
  const names = functions(root).map(fn => astText(fn.childForFieldName('name') ?? fn.childForFieldName('declarator')?.childForFieldName('declarator'))).filter(Boolean);
  const calls = root.descendantsOfType(['call_expression', 'method_invocation', 'call']);
  const recursive = calls.some(call => names.includes(astText(call.childForFieldName('function') ?? call.childForFieldName('name'))));
  return { loops: count, maximumLoopNesting: nesting, calls: calls.length, recursive };
}
export function semanticRule(root: Node, key: string, slug: string, language: string) {
  const fns = functions(root); if (fns.length !== 1) return null;
  const fn = fns[0]!, body = fn.childForFieldName('body'); if (!body) return null;
  if (root.descendantsOfType(['preproc_def', 'preproc_function_def', 'preproc_if', 'preproc_ifdef', 'lambda_expression', 'lambda', 'decorator']).length) return null;
  const declarations = root.descendantsOfType(['init_declarator', 'variable_declarator', 'assignment', 'field_declaration']);
  if (declarations.some(n => (n.startIndex < body.startIndex || n.endIndex > body.endIndex) && n.childForFieldName('value')?.id !== fn.id)) return null;
  const params = (fn.childForFieldName('parameters') ?? fn.childForFieldName('declarator')?.childForFieldName('parameters'))?.namedChildren.filter(n => !comments.has(n.type) && !(language === 'python' && n.text === 'self')) ?? [];
  const names = params.map(n => n.type === 'identifier' ? n.text : (() => { const d = n.childForFieldName('declarator') ?? n.childForFieldName('name') ?? n.childForFieldName('pattern'); return d?.type === 'identifier' ? d.text : d?.descendantsOfType('identifier').at(-1)?.text ?? ''; })());
  if (names.some(n => !/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(n))) return null;
  const parts = statements(body), input = names[0];
  if (key === 'leetcode:136' && slug === 'single-number' && names.length === 1 && input && parts.length === 3) {
    const accumulator = zero(parts[0]), loop = parts[1]!, output = parts[2]!;
    if (!accumulator || output.type !== 'return_statement' || astText(output.namedChildren[0]) !== accumulator) return null;
    const linear = iteration(loop, input, language); if (!linear) return null;
    const { variable, value } = linear;
    if (new Set([input, accumulator, variable]).size !== 3) return null;
    const work = statements(loop.childForFieldName('body')); if (work.length !== 1) return null;
    const update = expression(work[0]!);
    const left = astText(update.childForFieldName('left')), right = astText(update.childForFieldName('right'));
    if (left !== accumulator || ![`${accumulator}^=${value}`, `${accumulator}=${accumulator}^${value}`, `${accumulator}=${value}^${accumulator}`].includes(astText(update)) || ![value, `${accumulator}^${value}`, `${value}^${accumulator}`].includes(right)) return null;
    const calls = root.descendantsOfType(['call_expression', 'method_invocation', 'call']);
    if (calls.some(c => ![`${input}.size()`, `len(${input})`, `range(len(${input}))`].includes(astText(c)))) return null;
    return { topicId: 'bit-manipulation', approachId: 'xor', evidence: ['AST data flow: zero accumulator, one bounded pass, XOR each input element, return the same accumulator. Range/index loops and equivalent XOR assignment forms are supported. No unmodelled executable work.'], assumptions: ['n = number of fixed-width integers under Single Number constraints; JavaScript/TypeScript XOR uses signed 32-bit integers.', 'The input is an ordinary integer array/list, not a custom iterator; output/input space is excluded.'] };
  }
  if (language === 'cpp' && key === 'leetcode:217' && slug === 'contains-duplicate' && names.length === 1 && input && parts.length === 3) {
    const declaration = astText(parts[0]).replaceAll('std::', '').match(/^unordered_set<int>([A-Za-z_][A-Za-z0-9_]*);$/);
    const linear = iteration(parts[1]!, input, language), output = parts[2]!;
    if (!declaration || !linear || output.type !== 'return_statement' || astText(output.namedChildren[0]) !== 'false') return null;
    const set = declaration[1]!, work = statements(parts[1]!.childForFieldName('body')), value = linear.value;
    const check = work[0], consequence = check ? statements(check.childForFieldName('consequence')) : [];
    if (work.length !== 2 || check?.type !== 'if_statement' || check.childForFieldName('alternative') || consequence.length !== 1 || astText(consequence[0]) !== 'returntrue;' || ![`(${set}.count(${value}))`, `(${set}.find(${value})!=${set}.end())`].includes(astText(check.childForFieldName('condition'))) || astText(work[1]) !== `${set}.insert(${value});`) return null;
    if (root.descendantsOfType('call_expression').some(call => ![`${input}.size()`, `${set}.count(${value})`, `${set}.find(${value})`, `${set}.end()`, `${set}.insert(${value})`].includes(astText(call)))) return null;
    return { topicId: 'hashing', approachId: 'hash-set', evidence: ['AST data flow: an initially empty integer hash set is checked before inserting each input value; only a duplicate returns true, otherwise false after the bounded pass.'], assumptions: ['n = input length; integer hash operations are expected O(1), with possible worst-case hash degradation.', 'At most n distinct keys are retained; auxiliary space excludes input.'] };
  }
  if (language === 'cpp' && key === 'leetcode:283' && slug === 'move-zeroes' && names.length === 1 && input && parts.length === 2) {
    const write = zero(parts[0]), loop = parts[1]!, linear = iteration(loop, input, language);
    if (!write || !linear || loop.type !== 'for_statement' || write === linear.variable || astText(fn.childForFieldName('type')) !== 'void') return null;
    const work = statements(loop.childForFieldName('body')), check = work[0]; if (work.length !== 1 || check?.type !== 'if_statement' || check.childForFieldName('alternative') || astText(check.childForFieldName('condition')) !== `(${linear.value}!=0)`) return null;
    const body = statements(check.childForFieldName('consequence'));
    const swaps = [`swap(${input}[${write}],${linear.value});`, `swap(${linear.value},${input}[${write}]);`];
    if (body.length !== 2 || !swaps.includes(astText(body[0]).replaceAll('std::', '')) || ![`${write}++;`, `++${write};`, `${write}+=1;`].includes(astText(body[1]))) return null;
    if (root.descendantsOfType('call_expression').some(call => ![`${input}.size()`, ...swaps.map(s => s.slice(0, -1))].includes(astText(call).replaceAll('std::', '')))) return null;
    return { topicId: 'two-pointers', approachId: 'swap-compaction', evidence: ['AST data flow: read scans each input index, nonzero values swap into a write frontier that advances once per retained value. No extra pass, allocation or helper work.'], assumptions: ['n = vector length; write starts at zero and never exceeds read; standard swap is constant time for integers.', 'Auxiliary space excludes input; the operation is in-place.'] };
  }
  if (language === 'cpp' && key === 'leetcode:189' && slug === 'rotate-array' && names.length === 2 && input && parts.length === 4) {
    const k = names[1]!, text = parts.map(astText).map(t => t.replaceAll('std::', ''));
    if (text[0] !== `${k}%=${input}.size();` || text[1] !== `reverse(${input}.begin(),${input}.end());` || text[2] !== `reverse(${input}.begin(),${input}.begin()+${k});` || text[3] !== `reverse(${input}.begin()+${k},${input}.end());`) return null;
    return { topicId: 'arrays', approachId: 'reversal', evidence: ['AST statements normalize k modulo input length, reverse the complete range, then the two complementary subranges; no extra work.'], assumptions: ['Nonempty vector, valid nonnegative rotation under problem constraints.', 'Standard in-place reverse performs linear swaps and constant auxiliary storage.'] };
  }
  return null;
}
