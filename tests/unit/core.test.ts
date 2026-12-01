import { beforeAll, describe, expect, it } from 'vitest';
import { classify, initializeCpp } from '../../src/core/classification';
import { validateRegistry, metadataTopics } from '../../src/core/registry';
import { safeSegment, displayId, validateDestination } from '../../src/core/paths';
import { sha256 } from '../../src/core/domain';
import { variantPath } from '../../src/core/dedupe';
import { resolve } from 'node:path';

beforeAll(() => initializeCpp(resolve('public/parser/web-tree-sitter.wasm'), resolve('public/parser/tree-sitter-cpp.wasm')));
const classifyCode = (code: string, language = 'cpp') => classify({ problemKey: 'leetcode:1', slug: 'two-sum', language, code, tags: ['Array', 'Hash Table'] }).classification;
const brute = (start: string) => `class Solution { public: vector<int> twoSum(vector<int>& nums, int target) { for(int i=0;i<nums.size();i++){ for(int j=${start};j<nums.size();j++){ if(nums[i]+nums[j]==target) return {i,j}; } } return {}; } };`;
export const hashCode = 'class Solution { public: vector<int> twoSum(vector<int>& nums, int target) { unordered_map<int,int> seen; for(int i=0;i<nums.size();i++){ if(seen.count(target-nums[i])) return {seen[target-nums[i]],i}; seen[nums[i]]=i; } return {}; } };';
describe('classification phase', () => {
  it('validates every taxonomy and catalogue reference', () => expect(validateRegistry()).toBeUndefined());
  it.each(['i+1', '0'])('recognizes bounded pair enumeration with inner start %s', start => {
    const result = classifyCode(brute(start)); expect(result.topicId).toBe('arrays'); expect(result.complexity.time).toBe('O(n²)'); expect(result.complexity.basis).toBe('rule-estimate');
  });
  it('uses dominant complement lookup, not problem tags', () => expect(classifyCode(hashCode).topicId).toBe('hashing'));
  it.each([
    brute('i+1').replace('return {i,j}', 'return {}'),
    brute('i+1').replace('return {};', 'int extra[10000]; return {};'),
    brute('i+1').replace('if(nums[i]', '++i; if(nums[i]'),
    '#define nums other\n' + brute('i+1'),
    hashCode.replace('seen.count(target-nums[i])', 'target>0'),
    hashCode.replace('seen[nums[i]]=i;', ''),
    brute('i+1').replace('nums[i]+nums[j]', 'expensive(nums[i])+nums[j]'),
    'int x(){ /* unordered_map sort */ return 1; }',
    'not valid c++',
    'vector<int> twoSum(vector<int>& a,int t){sort(a.begin(),a.end());return {};}',
  ])('keeps unsupported/conflicting code unknown', code => {
    const result = classifyCode(code); expect(result.confidence).toBe('low'); expect(result.complexity.time).toBeNull();
  });
  it('does not promote unsupported languages or tag-only evidence', () => {
    expect(classifyCode(hashCode, 'python3').topicId).toBe('uncategorized'); expect(metadataTopics(['Hash Table'])).toEqual(['hashing']);
  });
});
it('hashes exact bytes, preserving whitespace and line endings', async () => {
  expect(await sha256('a\nb')).not.toEqual(await sha256('a\r\nb')); expect(await sha256('a')).not.toEqual(await sha256('a '));
});
it('plans safe IDs and collision-extending variants', () => {
  expect(displayId('leetcode', '00136')).toBe('0136'); expect(displayId('leetcode', '123456')).toBe('123456');
  expect(displayId('codeforces', '4:A')).toBe('id-343a41');
  for (const value of ['../a', 'CON', 'con', 'a/b', 'ａｂｃ', 'a\0']) expect(() => safeSegment(value)).toThrow();
  expect(variantPath('x.cpp', '12345678abcd0000', ['X.cpp', 'x--12345678.cpp'])).toBe('x--12345678abcd.cpp');
  expect(() => validateDestination({ owner: 'a', repo: 'b', branch: 'main/../x' })).toThrow();
});

it('recognizes sorted original-index pairs and includes preprocessing cost', () => {
  const code = 'class Solution { public: vector<int> twoSum(vector<int>& nums, int target) { vector<pair<int,int>> indexed; for(int i=0;i<nums.size();++i) indexed.push_back({nums[i],i}); sort(indexed.begin(),indexed.end()); int l=0,r=indexed.size()-1; while(l<r) { int sum=indexed[l].first+indexed[r].first; if(sum==target) return {indexed[l].second,indexed[r].second}; if(sum<target) ++l; else --r; } return {}; } };';
  expect(classifyCode(code).topicId).toBe('two-pointers'); expect(classifyCode(code).complexity.time).toBe('O(n log n)');
  expect(classifyCode(code.replace('indexed.push_back({nums[i],i})', 'indexed.push_back({nums[i],0})')).topicId).toBe('uncategorized');
});

it('recognizes only the complete linear XOR implementation and rejects hidden work', () => {
  const code = 'int singleNumber(vector<int>& nums) { int result=0; for(int value:nums) { result^=value; } return result; }';
  const run = (code: string) => classify({ problemKey: 'leetcode:136', slug: 'single-number', language: 'cpp', tags: [], code }).classification;
  expect(run(code)).toMatchObject({ topicId: 'bit-manipulation', approachId: 'xor', complexity: { time: 'O(n)', space: 'O(1)' } });
  expect(run(code.replace('result^=value;', 'result^=expensive(value);')).complexity.time).toBeNull();
  expect(run(code.replace('return result;', 'sort(nums.begin(),nums.end()); return result;')).complexity.time).toBeNull();
});
it('recognizes a complete interval-halving binary search and rejects non-halving mutations', () => {
  const code = 'int search(vector<int>& nums,int target){int left=0,right=nums.size()-1;while(left<=right){int mid=left+(right-left)/2;if(nums[mid]==target)return mid;if(nums[mid]<target)left=mid+1;else right=mid-1;}return -1;}';
  const run = (code: string) => classify({ problemKey: 'leetcode:704', slug: 'binary-search', language: 'cpp', tags: [], code }).classification;
  expect(run(code)).toMatchObject({ topicId: 'searching', complexity: { time: 'O(log n)', space: 'O(1)' } });
  expect(run(code.replace('left=mid+1', 'left=left+1')).complexity.time).toBeNull();
  expect(run(code.replace('int mid=left+(right-left)/2;', 'int mid=expensive(nums);')).complexity.time).toBeNull();
});

it('repository connection accepts a name or GitHub root URL and rejects ambiguous destinations', async () => {
  const { repositoryInput } = await import('../../src/core/paths');
  expect(repositoryInput(' Gurtejhundal ', ' https://github.com/Gurtejhundal/leetCode/ ', ' main ')).toEqual({ owner: 'Gurtejhundal', repo: 'leetCode', branch: 'main' });
  expect(repositoryInput('', 'https://github.com/owner/repo.git', 'main')).toEqual({ owner: 'owner', repo: 'repo', branch: 'main' });
  expect(repositoryInput('owner', 'repo', 'main').repo).toBe('repo');
  for (const repo of ['http://github.com/owner/repo', 'https://evil.test/owner/repo', 'https://github.com/owner/repo/tree/main', 'https://secret@github.com/owner/repo', 'https://github.com/owner/repo?token=secret', 'https://github.com/owner/repo#readme']) expect(() => repositoryInput('owner', repo, 'main')).toThrow('root URL');
  expect(() => repositoryInput('other', 'https://github.com/owner/repo', 'main')).toThrow('Owner does not match');
  expect(() => repositoryInput('owner', 'repo', '../unsafe')).toThrow('branch');
});
