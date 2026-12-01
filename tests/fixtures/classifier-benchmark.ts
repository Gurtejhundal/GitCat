import { cppProgram, javaKadane, programs } from './structural-programs';
export interface BenchmarkCase { id: string; key: string; slug: string; language: string; code: string; topic: string; approach: string }
export const benchmark: BenchmarkCase[] = programs.flatMap(([key, slug, topic, approach, code]) => [
  { id: `legacy-${key}`, key, slug, topic, approach, language: 'cpp', code: cppProgram(code) },
  { id: `hidden-work-${key}`, key, slug, topic: 'uncategorized', approach: 'manual-review', language: 'cpp', code: cppProgram(code.replace('{', '{ expensive();')) },
]);
const forms: [string, string][] = [
  ['cpp', 'int singleNumber(vector<int>& nums){int total=0;for(auto value:nums)total^=value;return total;}'],
  ['cpp', 'int singleNumber(vector<int>& nums){int total=0;for(int value:nums){total=value^total;}return total;}'],
  ['cpp', 'int singleNumber(vector<int>& nums){int total=0;for(int i=0;i<nums.size();++i)total^=nums[i];return total;}'],
  ['java', 'class Solution{public int singleNumber(int[] nums){int total=0;for(int value:nums)total^=value;return total;}}'],
  ['java', 'class Solution{public int singleNumber(int[] nums){int total=0;for(int i=0;i<nums.length;i++){total=total^nums[i];}return total;}}'],
  ['python3', 'class Solution:\n def singleNumber(self, nums):\n  total = 0\n  for value in nums:\n   total ^= value\n  return total\n'],
  ['python3', 'def singleNumber(nums):\n total = 0\n for i in range(len(nums)):\n  total = nums[i] ^ total\n return total\n'],
  ['javascript', 'function singleNumber(nums){let total=0;for(const value of nums){total^=value;}return total;}'],
  ['javascript', 'var singleNumber=function(nums){let total=0;for(let i=0;i<nums.length;i++){total=nums[i]^total;}return total;};'],
  ['javascript', 'const singleNumber=(nums)=>{let total=0;for(const value of nums)total=total^value;return total;};'],
  ['typescript', 'function singleNumber(nums: number[]): number {let total=0;for(const value of nums){total=total^value;}return total;}'],
  ['typescript', 'function singleNumber(nums: number[]): number {let total=0;for(let i=0;i<nums.length;i++){total^=nums[i];}return total;}'],
];
for (const [n, [language, code]] of forms.entries()) {
  benchmark.push({ id: `xor-${language}-${n}`, key: '136', slug: 'single-number', language, code, topic: 'bit-manipulation', approach: 'xor' });
  benchmark.push({ id: `invalid-xor-${language}-${n}`, key: '136', slug: 'single-number', language, code: code.replaceAll('^', '+'), topic: 'uncategorized', approach: 'manual-review' });
}
benchmark.push({ id: 'java-kadane', key: '53', slug: 'maximum-subarray', language: 'java', code: javaKadane, topic: 'dynamic-programming', approach: 'kadane' });
benchmark.push({ id: 'rotation-reversal', key: '189', slug: 'rotate-array', language: 'cpp', code: 'void rotate(vector<int>& nums,int k){k%=nums.size();std::reverse(nums.begin(),nums.end());std::reverse(nums.begin(),nums.begin()+k);std::reverse(nums.begin()+k,nums.end());}', topic: 'arrays', approach: 'reversal' });
benchmark.push({ id: 'rotation-missing-reversal', key: '189', slug: 'rotate-array', language: 'cpp', code: 'void rotate(vector<int>& nums,int k){k%=nums.size();reverse(nums.begin(),nums.end());reverse(nums.begin(),nums.begin()+k);}', topic: 'uncategorized', approach: 'manual-review' });
benchmark.push({ id: 'binary-search', key: '704', slug: 'binary-search', language: 'cpp', code: 'int search(vector<int>& nums,int target){int left=0,right=nums.size()-1;while(left<=right){int mid=left+(right-left)/2;if(nums[mid]==target)return mid;if(nums[mid]<target)left=mid+1;else right=mid-1;}return -1;}', topic: 'searching', approach: 'binary-search' });
benchmark.push({ id: 'graph-unmodelled', key: '200', slug: 'number-of-islands', language: 'python3', code: 'class Solution:\n def numIslands(self, grid):\n  return customGraphSolver(grid)\n', topic: 'uncategorized', approach: 'manual-review' });
benchmark.push({ id: 'dp-unmodelled', key: '70', slug: 'climbing-stairs', language: 'javascript', code: 'function climbStairs(n){return memoizedSolver(n);}', topic: 'uncategorized', approach: 'manual-review' });
benchmark.push({ id: 'js-for-in-keys', key: '136', slug: 'single-number', language: 'javascript', code: 'function singleNumber(nums){let total=0;for(const value in nums){total^=value;}return total;}', topic: 'uncategorized', approach: 'manual-review' });
benchmark.push({ id: 'xor-wrong-index', key: '136', slug: 'single-number', language: 'cpp', code: 'int singleNumber(vector<int>& nums){int total=0;for(int i=0;i<nums.size();++i)total^=nums[0];return total;}', topic: 'uncategorized', approach: 'manual-review' });
benchmark.push({ id: 'contains-duplicate-hash-set-range', key: '217', slug: 'contains-duplicate', language: 'cpp', code: 'bool containsDuplicate(vector<int>& nums){unordered_set<int> seen;for(const int& value:nums){if(seen.count(value)){return true;}seen.insert(value);}return false;}', topic: 'hashing', approach: 'hash-set' });
benchmark.push({ id: 'contains-duplicate-hash-set-indexed', key: '217', slug: 'contains-duplicate', language: 'cpp', code: 'bool containsDuplicate(vector<int>& nums){std::unordered_set<int> seen;for(int i=0;i<nums.size();i++){if(seen.find(nums[i])!=seen.end())return true;seen.insert(nums[i]);}return false;}', topic: 'hashing', approach: 'hash-set' });
benchmark.push({ id: 'move-zeroes-swap', key: '283', slug: 'move-zeroes', language: 'cpp', code: 'void moveZeroes(vector<int>& nums){int write=0;for(int read=0;read<nums.size();read++){if(nums[read]!=0){std::swap(nums[write],nums[read]);++write;}}}', topic: 'two-pointers', approach: 'swap-compaction' });
benchmark.push({ id: 'move-zeroes-wrong-swap-index', key: '283', slug: 'move-zeroes', language: 'cpp', code: 'void moveZeroes(vector<int>& nums){int write=0;for(int read=0;read<nums.size();read++){if(nums[read]!=0){std::swap(nums[0],nums[read]);++write;}}}', topic: 'uncategorized', approach: 'manual-review' });
benchmark.push({ id: 'contains-duplicate-inverted-result', key: '217', slug: 'contains-duplicate', language: 'cpp', code: 'bool containsDuplicate(vector<int>& nums){unordered_set<int> seen;for(int value:nums){if(seen.count(value))return false;seen.insert(value);}return true;}', topic: 'uncategorized', approach: 'manual-review' });
benchmark.push({ id: 'maximum-subarray-brute-manual', key: '53', slug: 'maximum-subarray', language: 'cpp', code: 'int maxSubArray(vector<int>& nums){int best=nums[0];for(int i=0;i<nums.size();i++){int sum=0;for(int j=i;j<nums.size();j++){sum+=nums[j];if(sum>best)best=sum;}}return best;}', topic: 'uncategorized', approach: 'manual-review' });
benchmark.push({ id: 'binary-search-python-manual', key: '704', slug: 'binary-search', language: 'python3', code: 'def search(nums, target):\n left, right = 0, len(nums)-1\n while left <= right:\n  mid = (left+right)//2\n  if nums[mid] == target:\n   return mid\n  if nums[mid] < target:\n   left = mid+1\n  else:\n   right = mid-1\n return -1\n', topic: 'uncategorized', approach: 'manual-review' });
benchmark.push({ id: 'graph-dfs-complete-manual', key: '200', slug: 'number-of-islands', language: 'python3', code: 'class Solution:\n def numIslands(self, grid):\n  def visit(r,c):\n   if r<0 or c<0 or r>=len(grid) or c>=len(grid[0]) or grid[r][c]!="1":\n    return\n   grid[r][c]="0"\n   visit(r+1,c)\n   visit(r-1,c)\n   visit(r,c+1)\n   visit(r,c-1)\n  count=0\n  for r in range(len(grid)):\n   for c in range(len(grid[0])):\n    if grid[r][c]=="1":\n     count+=1\n     visit(r,c)\n  return count\n', topic: 'uncategorized', approach: 'manual-review' });
benchmark.push({ id: 'dp-climbing-stairs-complete-manual', key: '70', slug: 'climbing-stairs', language: 'javascript', code: 'function climbStairs(n){let prev=1,next=1;for(let i=1;i<n;i++){const total=prev+next;prev=next;next=total;}return next;}', topic: 'uncategorized', approach: 'manual-review' });
