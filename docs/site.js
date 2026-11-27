'use strict';
const examples = {
  hash: {
    file: 'hash-map.cpp', topic: 'Hashing', complexity: 'O(n) average / O(n)',
    assumptions: 'Average-case hashing; auxiliary space excludes input and returned indices.',
    path: 'Hashing/LeetCode/0001-two-sum/hash-map.cpp',
    code: 'unordered_map<int, int> seen;\nfor (int i = 0; i < nums.size(); ++i) {\n  if (seen.count(target - nums[i]))\n    return {seen[target - nums[i]], i};\n  seen[nums[i]] = i;\n}',
  },
  brute: {
    file: 'brute-force.cpp', topic: 'Arrays', complexity: 'O(n²) / O(1)',
    assumptions: 'Enumerates index pairs; auxiliary space excludes the input and fixed-size returned indices.',
    path: 'Arrays/LeetCode/0001-two-sum/brute-force.cpp',
    code: 'for (int i = 0; i < nums.size(); ++i) {\n  for (int j = i + 1; j < nums.size(); ++j) {\n    if (nums[i] + nums[j] == target)\n      return {i, j};\n  }\n}',
  },
  pointers: {
    file: 'sort-two-pointers.cpp', topic: 'Two-Pointers', complexity: 'O(n log n) / O(n)',
    assumptions: 'Value/original-index pair storage uses O(n) space. Sorting cost is included; the endpoint scan is O(n).',
    path: 'Two-Pointers/LeetCode/0001-two-sum/sort-two-pointers.cpp',
    code: 'sort(indexed.begin(), indexed.end());\nwhile (left < right) {\n  int sum = indexed[left].first + indexed[right].first;\n  if (sum == target)\n    return {indexed[left].second, indexed[right].second};\n  if (sum < target) ++left; else --right;\n}',
  },
};
const element = id => document.getElementById(id);
const status = element('demo-status');
const dialog = element('review-dialog');
const consent = element('demo-consent');
const approve = element('demo-approve');
let selected = 'hash';
const approvedPaths = new Set();
function resetConsent() { consent.checked = false; approve.disabled = true; }
for (const button of document.querySelectorAll('[data-approach]')) {
  button.addEventListener('click', () => {
    selected = button.dataset.approach;
    const example = examples[selected];
    for (const tab of document.querySelectorAll('[data-approach]')) {
      const active = tab === button;
      tab.classList.toggle('active', active); tab.setAttribute('aria-pressed', String(active));
    }
    for (const [id, value] of Object.entries({ 'demo-file': example.file, 'demo-topic': example.topic, 'demo-complexity': example.complexity, 'demo-assumptions': example.assumptions, 'demo-path': example.path, 'demo-code': example.code })) element(id).textContent = value;
    resetConsent(); status.textContent = approvedPaths.has(example.path) ? 'Demo duplicate detected. This exact sample was already approved; no second simulated commit.' : 'Approach changed. Review the new destination before approving.';
  });
}
element('demo-review').addEventListener('click', () => {
  if (approvedPaths.has(examples[selected].path)) { status.textContent = 'Demo duplicate prevented. The same exact sample gets no second simulated commit.'; return; }
  element('review-path').textContent = examples[selected].path;
  resetConsent(); dialog.showModal();
});
consent.addEventListener('change', () => { approve.disabled = !consent.checked; });
approve.addEventListener('click', () => {
  if (!consent.checked) return;
  approvedPaths.add(examples[selected].path); dialog.close();
  status.textContent = 'Demo approved. One logical commit, only after your choice. No real GitHub write was made.';
});
element('demo-skip').addEventListener('click', () => { resetConsent(); status.textContent = 'Skipped. Zero writes. Your solution can stay local — that still counts.'; });
for (const id of ['close-dialog', 'dialog-later']) element(id).addEventListener('click', () => { resetConsent(); dialog.close(); status.textContent = 'Kept for later. Closing a review is never push permission.'; });
dialog.addEventListener('cancel', () => { resetConsent(); status.textContent = 'Kept for later. Closing a review is never push permission.'; });
element('copy-command').addEventListener('click', async () => {
  const command = 'git clone https://github.com/Gurtejhundal/GitCat.git';
  try { await navigator.clipboard.writeText(command); element('copy-status').textContent = 'Clone command copied. Your next chapter starts locally.'; }
  catch { element('copy-status').textContent = `Copy this command: ${command}`; }
});
