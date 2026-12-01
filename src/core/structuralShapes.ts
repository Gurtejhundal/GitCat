/* oxlint-disable no-control-regex -- Token separators preserve source-token boundaries. */
import type { Node, Parser } from 'web-tree-sitter';

interface Shape { key: string; slug: string; language: 'cpp' | 'java'; topicId: string; approachId: string; source: string; assumptions: string[]; signature?: string }
const cpp = (body: string) => `class Solution { public: ${body} };`;
const spaceConvention = 'Auxiliary space excludes input and returned output; fixed-width scalar operations are constant time.';
const shapes: Shape[] = [
  { key: '1', slug: 'two-sum', topicId: 'arrays', approachId: 'brute-force', source: cpp('vector<int> twoSum(vector<int>& a,int t){int l,r;for(l=0;l<a.size();l++){for(r=l+1;r<a.size();r++)if(a[l]+a[r]==t){return {l,r};}}return {};}'), assumptions: ['Both pair-enumeration indices are bounded by n; no helper calls or input mutation.'] },
  { key: '136', slug: 'single-number', topicId: 'bit-manipulation', approachId: 'xor', source: cpp('int singleNumber(vector<int>& a){int x=0;for(int v:a){x=x^v;}return x;}'), assumptions: ['Fixed-width integers; one XOR per input element.'] },
  { key: '977', slug: 'squares-of-a-sorted-array', topicId: 'sorting', approachId: 'sort-squares', source: cpp('vector<int> sortedSquares(vector<int>& a){vector<int> out;for(int p=0;p<a.size();p++){out.push_back(a[p]*a[p]);}sort(out.begin(),out.end());return out;}'), assumptions: ['Comparison sorting dominates; its auxiliary stack/workspace is implementation-dependent.', 'The constructed vector is returned output, not additional working storage.'] },
  { key: '13', slug: 'roman-to-integer', topicId: 'strings', approachId: 'subtractive-scan', source: cpp("int romanToInt(string s){unordered_map<char,int> values={{'I',1},{'V',5},{'X',10},{'L',50},{'C',100},{'D',500},{'M',1000}};int total=0;for(int p=0;p<s.size();p++){if(p+1<s.size()&&values[s[p]]<values[s[p+1]])total-=values[s[p]];else total+=values[s[p]];}return total;}"), assumptions: ['Seven constant symbol entries; bounded adjacent-symbol subtractive scan.'] },
  { key: '1365', slug: 'how-many-numbers-are-smaller-than-the-current-number', topicId: 'arrays', approachId: 'brute-force', source: cpp('vector<int> smallerNumbersThanCurrent(vector<int>& a){vector<int> out;for(int p=0;p<a.size();p++){int count=0;for(int q=0;q<a.size();q++){if(a[q]<a[p]){count++;}}out.push_back(count);}return out;}'), assumptions: ['Each of n elements scans all n elements independently.'] },
  { key: '1431', slug: 'kids-with-the-greatest-number-of-candies', topicId: 'arrays', approachId: 'max-then-scan', source: cpp('vector<bool> kidsWithCandies(vector<int>& a,int extra){int largest=0;for(int p=0;p<a.size();p++){if(a[p]>=largest){largest=a[p];}}vector<bool> out;for(int p=0;p<a.size();p++){if(a[p]+extra>=largest){out.push_back(true);}else{out.push_back(false);}}return out;}'), assumptions: ['Two sequential linear scans; candy counts are nonnegative under problem constraints.'] },
  { key: '1470', slug: 'shuffle-the-array', topicId: 'arrays', approachId: 'interleave', source: cpp('vector<int> shuffle(vector<int>& a,int n){vector<int> out;for(int p=0;p<n;p++){out.push_back(a[p]);out.push_back(a[p+n]);}return out;}'), assumptions: ['Input length is 2n; each half is read once.'] },
  { key: '1480', slug: 'running-sum-of-1d-array', topicId: 'prefix-sum', approachId: 'output-prefix', source: cpp('vector<int> runningSum(vector<int>& a){int total=0;vector<int> out;for(int p=0;p<a.size();p++){total=total+a[p];out.push_back(total);}return out;}'), assumptions: ['Running accumulator is appended to returned output once per input element; input is not modified.'] },
  { key: '1512', slug: 'number-of-good-pairs', topicId: 'arrays', approachId: 'brute-force', source: cpp('int numIdenticalPairs(vector<int>& a){int count=0;for(int p=0;p<a.size();p++){for(int q=p+1;q<a.size();q++){if(a[p]==a[q]){count++;}}}return count;}'), assumptions: ['Triangular pair enumeration is quadratic; counter is constant working storage.'] },
  { key: '1672', slug: 'richest-customer-wealth', topicId: 'arrays', approachId: 'row-sum', source: cpp('int maximumWealth(vector<vector<int>>& a){int best=0;for(int p=0;p<a.size();p++){int total=0;for(int q=0;q<a[p].size();q++){total+=a[p][q];}if(total>best){best=total;}}return best;}'), assumptions: ['m rows, n columns for rectangular input; every entry is visited once.', 'Balances are nonnegative under the problem constraints.'] },
  { key: '1920', slug: 'build-array-from-permutation', topicId: 'arrays', approachId: 'indexed-copy', source: cpp('vector<int> buildArray(vector<int>& a){vector<int> out;for(int p=0;p<a.size();p++){int value=a[p];out.push_back(a[value]);}return out;}'), assumptions: ['Input entries are valid permutation indices; constant-time indexed reads.'] },
  { key: '1929', slug: 'concatenation-of-array', topicId: 'arrays', approachId: 'double-copy', source: cpp('vector<int> getConcatenation(vector<int>& a){vector<int> out;for(int v:a){out.push_back(v);}for(int v:a){out.push_back(v);}return out;}'), assumptions: ['Two sequential range loops append the input to returned output.'] },
  { key: '217', slug: 'contains-duplicate', topicId: 'sorting', approachId: 'sort-scan', source: cpp('bool containsDuplicate(vector<int>& a){sort(a.begin(),a.end());for(int p=0;p+1<a.size();p++){if(a[p]==a[p+1]){return true;}}return false;}'), assumptions: ['Comparison sort precedes a linear adjacent scan; sort workspace is implementation-dependent.'] },
  { key: '26', slug: 'remove-duplicates-from-sorted-array', topicId: 'two-pointers', approachId: 'compaction', source: cpp('int removeDuplicates(vector<int>& a){if(a.empty())return 0;int write=0;for(int read=1;read<a.size();read++){if(a[read]!=a[write]){write++;a[write]=a[read];}}return write+1;}'), assumptions: ['Sorted input; read and write indices only advance and each element is examined once.'] },
  { key: '283', slug: 'move-zeroes', topicId: 'two-pointers', approachId: 'compaction', source: cpp('void moveZeroes(vector<int>& a){int write=0;for(int read=0;read<a.size();read++){if(a[read]!=0){a[write]=a[read];write++;}}for(int read=write;read<a.size();read++){a[read]=0;}}'), assumptions: ['Stable nonzero compaction followed by a zero-fill pass; two sequential bounded scans.'] },
  { key: '53', slug: 'maximum-subarray', topicId: 'dynamic-programming', approachId: 'kadane', source: cpp('int maxSubArray(vector<int>& a){int best=a[0];int ending=a[0];for(int p=1;p<a.size();p++){if(ending<0){ending=a[p];}else{ending+=a[p];}if(ending>best){best=ending;}}return best;}'), assumptions: ['Nonempty input; rolling best sum ending here and global best require constant storage.'] },
  { key: '94', slug: 'binary-tree-inorder-traversal', topicId: 'trees', approachId: 'recursive-inorder', source: cpp('void inorder(TreeNode* node,vector<int>& out){if(node==nullptr)return;inorder(node->left,out);out.push_back(node->val);inorder(node->right,out);}vector<int> inorderTraversal(TreeNode* root){vector<int> out;inorder(root,out);return out;}'), assumptions: ['A finite, acyclic binary tree with n nodes and height h; recursion stack O(h) is counted.'] },
].map(s => ({ ...s, language: 'cpp' as const }));
shapes.push({ key: '53', slug: 'maximum-subarray', language: 'java', topicId: 'dynamic-programming', approachId: 'kadane', source: 'class Solution {public int maxSubArray(int[] a){int best=Integer.MIN_VALUE;int ending=0;for(int p=0;p<a.length;p++){ending+=a[p];best=Math.max(ending,best);if(ending<0)ending=0;}return best;}}', assumptions: ['One bounded scan maintains rolling ending/global sums; nonempty input and Java fixed-width int arithmetic under problem constraints.'] });

function signature(root: Node, language: string): string {
  let names = new Map<string, string>();
  const declare = (node: Node | null) => { if (!node) return; const name = node.type === 'identifier' ? node.text : node.descendantsOfType('identifier').at(-1)?.text; if (name && !names.has(name)) names.set(name, `@${names.size}`); };
  function variables(scope: Node): void {
    const declarations = scope.descendantsOfType(language === 'java' ? ['formal_parameter', 'variable_declarator'] : ['parameter_declaration', 'init_declarator', 'for_range_loop', 'declaration']);
    for (const node of declarations) {
      declare(node.childForFieldName(language === 'java' ? 'name' : 'declarator'));
      if (node.type === 'declaration') for (const child of node.namedChildren) if (child.type === 'identifier') declare(child);
    }
  }
  const tokens: string[] = [], pending = [{ node: root, scope: names }];
  while (pending.length) {
    const next = pending.pop()!, node = next.node; names = next.scope;
    if (['comment', 'line_comment', 'block_comment'].includes(node.type)) continue;
    if (['function_definition', 'method_declaration'].includes(node.type)) { names = new Map(); variables(node); }
    if (!node.childCount) tokens.push(node.type === 'identifier' ? names.get(node.text) ?? node.text : node.text);
    else for (const child of node.children.reverse()) pending.push({ node: child, scope: names });
  }
  return tokens.join('\x1f').replace(/std\x1f::\x1f/g, '');
}
export function matchStructuralShape(root: Node, key: string, slug: string, language: 'cpp' | 'java', parser: Parser): { topicId: string; approachId: string; evidence: string[]; assumptions: string[] } | null {
  const options = shapes.filter(s => `leetcode:${s.key}` === key && s.slug === slug && s.language === language);
  if (!options.length) return null;
  const actual = signature(root, language);
  for (const shape of options) {
    if (!shape.signature) {
      const template = parser.parse(shape.source);
      if (!template) continue;
      try { if (template.rootNode.hasError) throw new Error(`Invalid authored structural shape: ${shape.slug}`); shape.signature = signature(template.rootNode, language); }
      finally { template.delete(); }
    }
    if (actual === shape.signature) return { topicId: shape.topicId, approachId: shape.approachId, evidence: ['Complete parsed program matches a reviewed algorithm shape, including control flow, expressions, calls and returns; local variable names, comments and whitespace may differ.'], assumptions: [...(['1672', '94', '1470'].includes(shape.key) ? [] : ['n = input length.']), spaceConvention, ...shape.assumptions] };
  }
  // shortcut: only reviewed whole-program shapes are recognized; other implementations still require manual classification.
  return null;
}
