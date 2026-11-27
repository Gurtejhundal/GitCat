# LeetCode curated problem → approach → destination map

104 authored seed problems; not a complete catalogue. Each row is a candidate approach and illustrative C++ destination, not an observed submission or proof of complexity. See classification rules.

| ID | Problem | Approach | Destination | TC | SC |
|---|---|---|---|---|---|
| 1 | two-sum | brute-force | `Arrays/LeetCode/0001-two-sum/brute-force.cpp` | O(n²) | O(1) |
| 1 | two-sum | hash-map | `Hashing/LeetCode/0001-two-sum/hash-map.cpp` | O(n) average | O(n) |
| 1 | two-sum | sort-two-pointers | `Two-Pointers/LeetCode/0001-two-sum/sort-two-pointers.cpp` | O(n log n) | O(n) |
| 2 | add-two-numbers | digit-carry | `Linked-Lists/LeetCode/0002-add-two-numbers/digit-carry.cpp` | O(max(m,n)) | O(1) |
| 3 | longest-substring-without-repeating-characters | variable-window | `Sliding-Window/LeetCode/0003-longest-substring-without-repeating-characters/variable-window.cpp` | O(n) average | O(min(n,k)) |
| 3 | longest-substring-without-repeating-characters | brute-force | `Hashing/LeetCode/0003-longest-substring-without-repeating-characters/brute-force.cpp` | O(n²) average | O(min(n,k)) |
| 4 | median-of-two-sorted-arrays | binary-partition | `Searching/LeetCode/0004-median-of-two-sorted-arrays/binary-partition.cpp` | O(log min(m,n)) | O(1) |
| 4 | median-of-two-sorted-arrays | merge-scan | `Arrays/LeetCode/0004-median-of-two-sorted-arrays/merge-scan.cpp` | O(m+n) | O(1) |
| 5 | longest-palindromic-substring | expand-center | `Two-Pointers/LeetCode/0005-longest-palindromic-substring/expand-center.cpp` | O(n²) | O(1) |
| 5 | longest-palindromic-substring | tabulation | `Dynamic-Programming/LeetCode/0005-longest-palindromic-substring/tabulation.cpp` | O(n²) | O(n²) |
| 6 | zigzag-conversion | row-simulation | `Strings/LeetCode/0006-zigzag-conversion/row-simulation.cpp` | O(n) | O(n) |
| 7 | reverse-integer | digit-reversal | `Mathematics/LeetCode/0007-reverse-integer/digit-reversal.cpp` | O(log abs(x)) | O(1) |
| 8 | string-to-integer-atoi | scan | `Strings/LeetCode/0008-string-to-integer-atoi/scan.cpp` | O(n) | O(1) |
| 9 | palindrome-number | half-reversal | `Mathematics/LeetCode/0009-palindrome-number/half-reversal.cpp` | O(log x) | O(1) |
| 9 | palindrome-number | string-reversal | `Strings/LeetCode/0009-palindrome-number/string-reversal.cpp` | O(log x) | O(log x) |
| 11 | container-with-most-water | opposing-pointers | `Two-Pointers/LeetCode/0011-container-with-most-water/opposing-pointers.cpp` | O(n) | O(1) |
| 11 | container-with-most-water | brute-force | `Arrays/LeetCode/0011-container-with-most-water/brute-force.cpp` | O(n²) | O(1) |
| 13 | roman-to-integer | subtractive-scan | `Strings/LeetCode/0013-roman-to-integer/subtractive-scan.cpp` | O(n) | O(1) |
| 13 | roman-to-integer | symbol-map | `Hashing/LeetCode/0013-roman-to-integer/symbol-map.cpp` | O(n) | O(1) |
| 14 | longest-common-prefix | vertical-scan | `Strings/LeetCode/0014-longest-common-prefix/vertical-scan.cpp` | O(nm) | O(1) |
| 15 | 3sum | sort-two-pointers | `Two-Pointers/LeetCode/0015-3sum/sort-two-pointers.cpp` | O(n²) | implementation-dependent |
| 15 | 3sum | pair-complement | `Hashing/LeetCode/0015-3sum/pair-complement.cpp` | O(n²) average | O(n) |
| 17 | letter-combinations-of-a-phone-number | backtracking | `Backtracking/LeetCode/0017-letter-combinations-of-a-phone-number/backtracking.cpp` | O(n·4^n) | O(n) |
| 19 | remove-nth-node-from-end-of-list | fast-slow | `Two-Pointers/LeetCode/0019-remove-nth-node-from-end-of-list/fast-slow.cpp` | O(n) | O(1) |
| 19 | remove-nth-node-from-end-of-list | two-pass | `Linked-Lists/LeetCode/0019-remove-nth-node-from-end-of-list/two-pass.cpp` | O(n) | O(1) |
| 20 | valid-parentheses | stack | `Stack/LeetCode/0020-valid-parentheses/stack.cpp` | O(n) | O(n) |
| 21 | merge-two-sorted-lists | merge-lists | `Linked-Lists/LeetCode/0021-merge-two-sorted-lists/merge-lists.cpp` | O(m+n) | O(1) |
| 21 | merge-two-sorted-lists | recursive-merge | `Recursion/LeetCode/0021-merge-two-sorted-lists/recursive-merge.cpp` | O(m+n) | O(m+n) |
| 22 | generate-parentheses | backtracking | `Backtracking/LeetCode/0022-generate-parentheses/backtracking.cpp` | O(n·Catalan(n)) | O(n) |
| 23 | merge-k-sorted-lists | heap | `Heap/LeetCode/0023-merge-k-sorted-lists/heap.cpp` | O(N log k) | O(k) |
| 23 | merge-k-sorted-lists | pairwise-merge | `Divide-and-Conquer/LeetCode/0023-merge-k-sorted-lists/pairwise-merge.cpp` | O(N log k) | O(log k) |
| 26 | remove-duplicates-from-sorted-array | compaction | `Two-Pointers/LeetCode/0026-remove-duplicates-from-sorted-array/compaction.cpp` | O(n) | O(1) |
| 27 | remove-element | compaction | `Two-Pointers/LeetCode/0027-remove-element/compaction.cpp` | O(n) | O(1) |
| 28 | find-the-index-of-the-first-occurrence-in-a-string | naive-match | `Strings/LeetCode/0028-find-the-index-of-the-first-occurrence-in-a-string/naive-match.cpp` | O(nm) | O(1) |
| 28 | find-the-index-of-the-first-occurrence-in-a-string | kmp | `Strings/LeetCode/0028-find-the-index-of-the-first-occurrence-in-a-string/kmp.cpp` | O(n+m) | O(m) |
| 33 | search-in-rotated-sorted-array | binary-search | `Searching/LeetCode/0033-search-in-rotated-sorted-array/binary-search.cpp` | O(log n) | O(1) |
| 35 | search-insert-position | binary-search | `Searching/LeetCode/0035-search-insert-position/binary-search.cpp` | O(log n) | O(1) |
| 35 | search-insert-position | linear-search | `Arrays/LeetCode/0035-search-insert-position/linear-search.cpp` | O(n) | O(1) |
| 36 | valid-sudoku | hash-set | `Hashing/LeetCode/0036-valid-sudoku/hash-set.cpp` | O(1) fixed board | O(1) fixed board |
| 39 | combination-sum | backtracking | `Backtracking/LeetCode/0039-combination-sum/backtracking.cpp` | unknown | unknown |
| 42 | trapping-rain-water | opposing-pointers | `Two-Pointers/LeetCode/0042-trapping-rain-water/opposing-pointers.cpp` | O(n) | O(1) |
| 42 | trapping-rain-water | prefix-suffix-max | `Prefix-Sum/LeetCode/0042-trapping-rain-water/prefix-suffix-max.cpp` | O(n) | O(n) |
| 42 | trapping-rain-water | monotonic-stack | `Stack/LeetCode/0042-trapping-rain-water/monotonic-stack.cpp` | O(n) | O(n) |
| 46 | permutations | backtracking | `Backtracking/LeetCode/0046-permutations/backtracking.cpp` | O(n·n!) | O(n) |
| 48 | rotate-image | transpose-reverse | `Arrays/LeetCode/0048-rotate-image/transpose-reverse.cpp` | O(n²) | O(1) |
| 49 | group-anagrams | frequency-key | `Hashing/LeetCode/0049-group-anagrams/frequency-key.cpp` | O(Nk) average | O(Nk) |
| 49 | group-anagrams | sorted-key | `Hashing/LeetCode/0049-group-anagrams/sorted-key.cpp` | O(Nk log k) average | O(Nk) |
| 53 | maximum-subarray | kadane | `Dynamic-Programming/LeetCode/0053-maximum-subarray/kadane.cpp` | O(n) | O(1) |
| 53 | maximum-subarray | brute-force | `Arrays/LeetCode/0053-maximum-subarray/brute-force.cpp` | O(n²) | O(1) |
| 54 | spiral-matrix | boundary-simulation | `Arrays/LeetCode/0054-spiral-matrix/boundary-simulation.cpp` | O(mn) | O(1) |
| 55 | jump-game | farthest-reach | `Greedy/LeetCode/0055-jump-game/farthest-reach.cpp` | O(n) | O(1) |
| 55 | jump-game | tabulation | `Dynamic-Programming/LeetCode/0055-jump-game/tabulation.cpp` | O(n²) | O(n) |
| 56 | merge-intervals | sort-merge | `Sorting/LeetCode/0056-merge-intervals/sort-merge.cpp` | O(n log n) | implementation-dependent |
| 62 | unique-paths | tabulation | `Dynamic-Programming/LeetCode/0062-unique-paths/tabulation.cpp` | O(mn) | O(mn) |
| 62 | unique-paths | space-optimized-dp | `Dynamic-Programming/LeetCode/0062-unique-paths/space-optimized-dp.cpp` | O(mn) | O(n) |
| 66 | plus-one | digit-carry | `Arrays/LeetCode/0066-plus-one/digit-carry.cpp` | O(n) | O(1) |
| 69 | sqrtx | binary-search | `Searching/LeetCode/0069-sqrtx/binary-search.cpp` | O(log x) | O(1) |
| 70 | climbing-stairs | space-optimized-dp | `Dynamic-Programming/LeetCode/0070-climbing-stairs/space-optimized-dp.cpp` | O(n) | O(1) |
| 70 | climbing-stairs | memoization | `Dynamic-Programming/LeetCode/0070-climbing-stairs/memoization.cpp` | O(n) | O(n) |
| 73 | set-matrix-zeroes | in-place-markers | `Arrays/LeetCode/0073-set-matrix-zeroes/in-place-markers.cpp` | O(mn) | O(1) |
| 73 | set-matrix-zeroes | row-column-sets | `Hashing/LeetCode/0073-set-matrix-zeroes/row-column-sets.cpp` | O(mn) | O(m+n) |
| 75 | sort-colors | dutch-national-flag | `Two-Pointers/LeetCode/0075-sort-colors/dutch-national-flag.cpp` | O(n) | O(1) |
| 75 | sort-colors | counting-sort | `Sorting/LeetCode/0075-sort-colors/counting-sort.cpp` | O(n) | O(1) |
| 78 | subsets | backtracking | `Backtracking/LeetCode/0078-subsets/backtracking.cpp` | O(n·2^n) | O(n) |
| 78 | subsets | bitmask | `Bit-Manipulation/LeetCode/0078-subsets/bitmask.cpp` | O(n·2^n) | O(n) |
| 83 | remove-duplicates-from-sorted-list | scan | `Linked-Lists/LeetCode/0083-remove-duplicates-from-sorted-list/scan.cpp` | O(n) | O(1) |
| 88 | merge-sorted-array | reverse-merge | `Two-Pointers/LeetCode/0088-merge-sorted-array/reverse-merge.cpp` | O(m+n) | O(1) |
| 88 | merge-sorted-array | sort-all | `Sorting/LeetCode/0088-merge-sorted-array/sort-all.cpp` | O((m+n) log(m+n)) | implementation-dependent |
| 94 | binary-tree-inorder-traversal | recursive-inorder | `Trees/LeetCode/0094-binary-tree-inorder-traversal/recursive-inorder.cpp` | O(n) | O(h) |
| 94 | binary-tree-inorder-traversal | iterative-inorder | `Stack/LeetCode/0094-binary-tree-inorder-traversal/iterative-inorder.cpp` | O(n) | O(h) |
| 94 | binary-tree-inorder-traversal | morris-inorder | `Trees/LeetCode/0094-binary-tree-inorder-traversal/morris-inorder.cpp` | O(n) | O(1) |
| 98 | validate-binary-search-tree | bound-dfs | `Trees/LeetCode/0098-validate-binary-search-tree/bound-dfs.cpp` | O(n) | O(h) |
| 98 | validate-binary-search-tree | iterative-inorder | `Stack/LeetCode/0098-validate-binary-search-tree/iterative-inorder.cpp` | O(n) | O(h) |
| 100 | same-tree | tree-dfs | `Trees/LeetCode/0100-same-tree/tree-dfs.cpp` | O(n) | O(h) |
| 101 | symmetric-tree | mirror-dfs | `Trees/LeetCode/0101-symmetric-tree/mirror-dfs.cpp` | O(n) | O(h) |
| 101 | symmetric-tree | mirror-bfs | `Queue/LeetCode/0101-symmetric-tree/mirror-bfs.cpp` | O(n) | O(w) |
| 102 | binary-tree-level-order-traversal | tree-bfs | `Trees/LeetCode/0102-binary-tree-level-order-traversal/tree-bfs.cpp` | O(n) | O(w) |
| 104 | maximum-depth-of-binary-tree | tree-dfs | `Trees/LeetCode/0104-maximum-depth-of-binary-tree/tree-dfs.cpp` | O(n) | O(h) |
| 104 | maximum-depth-of-binary-tree | tree-bfs | `Trees/LeetCode/0104-maximum-depth-of-binary-tree/tree-bfs.cpp` | O(n) | O(w) |
| 110 | balanced-binary-tree | bottom-up-height | `Trees/LeetCode/0110-balanced-binary-tree/bottom-up-height.cpp` | O(n) | O(h) |
| 112 | path-sum | tree-dfs | `Trees/LeetCode/0112-path-sum/tree-dfs.cpp` | O(n) | O(h) |
| 118 | pascals-triangle | tabulation | `Dynamic-Programming/LeetCode/0118-pascals-triangle/tabulation.cpp` | O(n²) | O(1) |
| 121 | best-time-to-buy-and-sell-stock | running-minimum | `Arrays/LeetCode/0121-best-time-to-buy-and-sell-stock/running-minimum.cpp` | O(n) | O(1) |
| 121 | best-time-to-buy-and-sell-stock | brute-force | `Arrays/LeetCode/0121-best-time-to-buy-and-sell-stock/brute-force.cpp` | O(n²) | O(1) |
| 125 | valid-palindrome | opposing-pointers | `Two-Pointers/LeetCode/0125-valid-palindrome/opposing-pointers.cpp` | O(n) | O(1) |
| 125 | valid-palindrome | filtered-copy | `Strings/LeetCode/0125-valid-palindrome/filtered-copy.cpp` | O(n) | O(n) |
| 136 | single-number | xor | `Bit-Manipulation/LeetCode/0136-single-number/xor.cpp` | O(n) | O(1) |
| 136 | single-number | frequency-map | `Hashing/LeetCode/0136-single-number/frequency-map.cpp` | O(n) average | O(n) |
| 136 | single-number | sort-scan | `Sorting/LeetCode/0136-single-number/sort-scan.cpp` | O(n log n) | implementation-dependent |
| 141 | linked-list-cycle | fast-slow | `Two-Pointers/LeetCode/0141-linked-list-cycle/fast-slow.cpp` | O(n) | O(1) |
| 141 | linked-list-cycle | hash-set | `Hashing/LeetCode/0141-linked-list-cycle/hash-set.cpp` | O(n) average | O(n) |
| 144 | binary-tree-preorder-traversal | recursive-preorder | `Trees/LeetCode/0144-binary-tree-preorder-traversal/recursive-preorder.cpp` | O(n) | O(h) |
| 144 | binary-tree-preorder-traversal | iterative-preorder | `Stack/LeetCode/0144-binary-tree-preorder-traversal/iterative-preorder.cpp` | O(n) | O(h) |
| 145 | binary-tree-postorder-traversal | recursive-postorder | `Trees/LeetCode/0145-binary-tree-postorder-traversal/recursive-postorder.cpp` | O(n) | O(h) |
| 145 | binary-tree-postorder-traversal | iterative-postorder | `Stack/LeetCode/0145-binary-tree-postorder-traversal/iterative-postorder.cpp` | O(n) | O(h) |
| 146 | lru-cache | hash-list-design | `Implementation/LeetCode/0146-lru-cache/hash-list-design.cpp` | O(1) average per operation | O(capacity) |
| 150 | evaluate-reverse-polish-notation | stack | `Stack/LeetCode/0150-evaluate-reverse-polish-notation/stack.cpp` | O(n) | O(n) |
| 155 | min-stack | auxiliary-min-stack | `Stack/LeetCode/0155-min-stack/auxiliary-min-stack.cpp` | O(1) per operation | O(n) |
| 167 | two-sum-ii-input-array-is-sorted | opposing-pointers | `Two-Pointers/LeetCode/0167-two-sum-ii-input-array-is-sorted/opposing-pointers.cpp` | O(n) | O(1) |
| 169 | majority-element | boyer-moore | `Arrays/LeetCode/0169-majority-element/boyer-moore.cpp` | O(n) | O(1) |
| 169 | majority-element | frequency-map | `Hashing/LeetCode/0169-majority-element/frequency-map.cpp` | O(n) average | O(n) |
| 169 | majority-element | sort-scan | `Sorting/LeetCode/0169-majority-element/sort-scan.cpp` | O(n log n) | implementation-dependent |
| 189 | rotate-array | reversal | `Arrays/LeetCode/0189-rotate-array/reversal.cpp` | O(n) | O(1) |
| 189 | rotate-array | extra-array | `Arrays/LeetCode/0189-rotate-array/extra-array.cpp` | O(n) | O(n) |
| 189 | rotate-array | cyclic-replacement | `Arrays/LeetCode/0189-rotate-array/cyclic-replacement.cpp` | O(n) | O(1) |
| 198 | house-robber | space-optimized-dp | `Dynamic-Programming/LeetCode/0198-house-robber/space-optimized-dp.cpp` | O(n) | O(1) |
| 200 | number-of-islands | dfs | `Graphs/LeetCode/0200-number-of-islands/dfs.cpp` | O(mn) | O(mn) |
| 200 | number-of-islands | bfs | `Graphs/LeetCode/0200-number-of-islands/bfs.cpp` | O(mn) | O(mn) |
| 200 | number-of-islands | union-find | `Graphs/LeetCode/0200-number-of-islands/union-find.cpp` | O(mn α(mn)) | O(mn) |
| 206 | reverse-linked-list | iterative-reversal | `Linked-Lists/LeetCode/0206-reverse-linked-list/iterative-reversal.cpp` | O(n) | O(1) |
| 206 | reverse-linked-list | recursive-reversal | `Recursion/LeetCode/0206-reverse-linked-list/recursive-reversal.cpp` | O(n) | O(n) |
| 207 | course-schedule | topological-sort | `Graphs/LeetCode/0207-course-schedule/topological-sort.cpp` | O(V+E) | O(V+E) |
| 207 | course-schedule | dfs-cycle | `Graphs/LeetCode/0207-course-schedule/dfs-cycle.cpp` | O(V+E) | O(V+E) |
| 208 | implement-trie-prefix-tree | trie | `Trees/LeetCode/0208-implement-trie-prefix-tree/trie.cpp` | O(L) per operation | O(total characters·alphabet size) |
| 217 | contains-duplicate | hash-set | `Hashing/LeetCode/0217-contains-duplicate/hash-set.cpp` | O(n) average | O(n) |
| 217 | contains-duplicate | sort-scan | `Sorting/LeetCode/0217-contains-duplicate/sort-scan.cpp` | O(n log n) | implementation-dependent |
| 217 | contains-duplicate | brute-force | `Arrays/LeetCode/0217-contains-duplicate/brute-force.cpp` | O(n²) | O(1) |
| 225 | implement-stack-using-queues | single-queue-rotation | `Queue/LeetCode/0225-implement-stack-using-queues/single-queue-rotation.cpp` | O(n) push, O(1) pop | O(n) |
| 226 | invert-binary-tree | tree-dfs | `Trees/LeetCode/0226-invert-binary-tree/tree-dfs.cpp` | O(n) | O(h) |
| 226 | invert-binary-tree | tree-bfs | `Trees/LeetCode/0226-invert-binary-tree/tree-bfs.cpp` | O(n) | O(w) |
| 232 | implement-queue-using-stacks | two-stacks | `Stack/LeetCode/0232-implement-queue-using-stacks/two-stacks.cpp` | O(1) amortized | O(n) |
| 242 | valid-anagram | frequency-map | `Hashing/LeetCode/0242-valid-anagram/frequency-map.cpp` | O(n) average | O(k) |
| 242 | valid-anagram | sort-compare | `Sorting/LeetCode/0242-valid-anagram/sort-compare.cpp` | O(n log n) | implementation-dependent |
| 268 | missing-number | xor | `Bit-Manipulation/LeetCode/0268-missing-number/xor.cpp` | O(n) | O(1) |
| 268 | missing-number | arithmetic-sum | `Mathematics/LeetCode/0268-missing-number/arithmetic-sum.cpp` | O(n) | O(1) |
| 268 | missing-number | hash-set | `Hashing/LeetCode/0268-missing-number/hash-set.cpp` | O(n) average | O(n) |
| 283 | move-zeroes | compaction | `Two-Pointers/LeetCode/0283-move-zeroes/compaction.cpp` | O(n) | O(1) |
| 283 | move-zeroes | extra-array | `Arrays/LeetCode/0283-move-zeroes/extra-array.cpp` | O(n) | O(n) |
| 300 | longest-increasing-subsequence | tabulation | `Dynamic-Programming/LeetCode/0300-longest-increasing-subsequence/tabulation.cpp` | O(n²) | O(n) |
| 300 | longest-increasing-subsequence | patience-binary-search | `Searching/LeetCode/0300-longest-increasing-subsequence/patience-binary-search.cpp` | O(n log n) | O(n) |
| 322 | coin-change | tabulation | `Dynamic-Programming/LeetCode/0322-coin-change/tabulation.cpp` | O(amount·k) | O(amount) |
| 322 | coin-change | memoization | `Dynamic-Programming/LeetCode/0322-coin-change/memoization.cpp` | O(amount·k) | O(amount) |
| 344 | reverse-string | opposing-pointers | `Two-Pointers/LeetCode/0344-reverse-string/opposing-pointers.cpp` | O(n) | O(1) |
| 347 | top-k-frequent-elements | frequency-heap | `Heap/LeetCode/0347-top-k-frequent-elements/frequency-heap.cpp` | O(n log k) average | O(n) |
| 347 | top-k-frequent-elements | bucket-frequency | `Sorting/LeetCode/0347-top-k-frequent-elements/bucket-frequency.cpp` | O(n) average | O(n) |
| 383 | ransom-note | frequency-map | `Hashing/LeetCode/0383-ransom-note/frequency-map.cpp` | O(m+n) average | O(k) |
| 392 | is-subsequence | linear-scan | `Two-Pointers/LeetCode/0392-is-subsequence/linear-scan.cpp` | O(m+n) | O(1) |
| 409 | longest-palindrome | frequency-map | `Hashing/LeetCode/0409-longest-palindrome/frequency-map.cpp` | O(n) average | O(k) |
| 424 | longest-repeating-character-replacement | variable-window | `Sliding-Window/LeetCode/0424-longest-repeating-character-replacement/variable-window.cpp` | O(n) | O(k) |
| 455 | assign-cookies | sort-greedy | `Greedy/LeetCode/0455-assign-cookies/sort-greedy.cpp` | O(n log n+m log m) | implementation-dependent |
| 509 | fibonacci-number | space-optimized-dp | `Dynamic-Programming/LeetCode/0509-fibonacci-number/space-optimized-dp.cpp` | O(n) | O(1) |
| 509 | fibonacci-number | recursive | `Recursion/LeetCode/0509-fibonacci-number/recursive.cpp` | O(2^n) upper bound | O(n) |
| 543 | diameter-of-binary-tree | bottom-up-height | `Trees/LeetCode/0543-diameter-of-binary-tree/bottom-up-height.cpp` | O(n) | O(h) |
| 560 | subarray-sum-equals-k | prefix-hash | `Prefix-Sum/LeetCode/0560-subarray-sum-equals-k/prefix-hash.cpp` | O(n) average | O(n) |
| 560 | subarray-sum-equals-k | brute-force | `Arrays/LeetCode/0560-subarray-sum-equals-k/brute-force.cpp` | O(n²) | O(1) |
| 704 | binary-search | binary-search | `Searching/LeetCode/0704-binary-search/binary-search.cpp` | O(log n) | O(1) |
| 733 | flood-fill | dfs | `Graphs/LeetCode/0733-flood-fill/dfs.cpp` | O(mn) | O(mn) |
| 733 | flood-fill | bfs | `Graphs/LeetCode/0733-flood-fill/bfs.cpp` | O(mn) | O(mn) |
| 739 | daily-temperatures | monotonic-stack | `Stack/LeetCode/0739-daily-temperatures/monotonic-stack.cpp` | O(n) | O(n) |
| 743 | network-delay-time | dijkstra | `Graphs/LeetCode/0743-network-delay-time/dijkstra.cpp` | O((V+E) log V) with decrease-key or bounded simple graph | O(V+E) |
| 746 | min-cost-climbing-stairs | space-optimized-dp | `Dynamic-Programming/LeetCode/0746-min-cost-climbing-stairs/space-optimized-dp.cpp` | O(n) | O(1) |
| 876 | middle-of-the-linked-list | fast-slow | `Two-Pointers/LeetCode/0876-middle-of-the-linked-list/fast-slow.cpp` | O(n) | O(1) |
| 876 | middle-of-the-linked-list | two-pass | `Linked-Lists/LeetCode/0876-middle-of-the-linked-list/two-pass.cpp` | O(n) | O(1) |
| 977 | squares-of-a-sorted-array | opposing-pointers | `Two-Pointers/LeetCode/0977-squares-of-a-sorted-array/opposing-pointers.cpp` | O(n) | O(1) |
| 977 | squares-of-a-sorted-array | sort-squares | `Sorting/LeetCode/0977-squares-of-a-sorted-array/sort-squares.cpp` | O(n log n) | implementation-dependent |
| 994 | rotting-oranges | multi-source-bfs | `Graphs/LeetCode/0994-rotting-oranges/multi-source-bfs.cpp` | O(mn) | O(mn) |
| 1365 | how-many-numbers-are-smaller-than-the-current-number | brute-force | `Arrays/LeetCode/1365-how-many-numbers-are-smaller-than-the-current-number/brute-force.cpp` | O(n²) | O(1) |
| 1365 | how-many-numbers-are-smaller-than-the-current-number | counting-sort | `Sorting/LeetCode/1365-how-many-numbers-are-smaller-than-the-current-number/counting-sort.cpp` | O(n+k) | O(k) |
| 1431 | kids-with-the-greatest-number-of-candies | max-then-scan | `Arrays/LeetCode/1431-kids-with-the-greatest-number-of-candies/max-then-scan.cpp` | O(n) | O(1) |
| 1470 | shuffle-the-array | interleave | `Arrays/LeetCode/1470-shuffle-the-array/interleave.cpp` | O(n) | O(1) |
| 1480 | running-sum-of-1d-array | in-place-prefix | `Prefix-Sum/LeetCode/1480-running-sum-of-1d-array/in-place-prefix.cpp` | O(n) | O(1) |
| 1512 | number-of-good-pairs | brute-force | `Arrays/LeetCode/1512-number-of-good-pairs/brute-force.cpp` | O(n²) | O(1) |
| 1512 | number-of-good-pairs | frequency-map | `Hashing/LeetCode/1512-number-of-good-pairs/frequency-map.cpp` | O(n) average | O(k) |
| 1672 | richest-customer-wealth | row-sum | `Arrays/LeetCode/1672-richest-customer-wealth/row-sum.cpp` | O(mn) | O(1) |
| 1920 | build-array-from-permutation | indexed-copy | `Arrays/LeetCode/1920-build-array-from-permutation/indexed-copy.cpp` | O(n) | O(1) |
| 1929 | concatenation-of-array | double-copy | `Arrays/LeetCode/1929-concatenation-of-array/double-copy.cpp` | O(n) | O(1) |
