# Architecture

MV3 extension: `src/entrypoints/background.ts` (service worker), platform content scripts, page bridge only if necessary, extension popup, full dashboard/options, reusable UI. TypeScript + React + bundled CSS/animations; no CDN or remote script. Prefer WXT, verify current versions before installation. IndexedDB for durable submissions, jobs, registry cache and transaction records. chrome.storage.local for config; restrict access to trusted extension contexts. Session-only token by default. Data is scoped to platform account and destination repository ID/branch.

```
Adapters -> normalized submission -> immutable code hash -> classification -> duplicate check -> review inbox -> explicit approval -> commit planner -> GitHub git-data transaction -> reconciler -> synced index -> README + metrics
```

## Contracts
```ts
type Platform = 'leetcode'|'codeforces'|'codechef'|'hackerrank';
type ProblemKey = string; // platform-scoped native stable ID, see adapter spec
interface Submission { platform: Platform; accountKey: string; submissionId: string; problemKey: ProblemKey; slug: string; title: string; url: string; language: string; code: string; verdict: 'accepted'; acceptedAt: string; observedAt: string; nativeDifficulty?: string; nativeRating?: number; tags: string[]; runtimeMs?: number; memoryBytes?: number; runtimePercentile?: number; memoryPercentile?: number; }
interface Complexity { time: string|null; space: string|null; basis: 'user-confirmed'|'rule-estimate'|'unknown'; assumptions: string[]; }
interface Classification { topicId: string; approachId: string; secondaryTopics: string[]; confidence: 'high'|'medium'|'low'; evidence: string[]; complexity: Complexity; classifierVersion: string; }
interface PlatformAdapter { id: Platform; capabilities: {capture:boolean; history:boolean; metadata:boolean}; normalize(raw: unknown): Promise<Submission>; }
```
State machine: observed → accepted → captured → classified → review_pending → approved | skipped | deferred. approved → queued → committing → synced | retryable | conflict | auth_required | failed. Skipped/deferred may enter review by user action. Duplicate state has no write path; local observation retained. Cancellation before write revokes intent; in-flight write reconcile first. No global mutable active tab state. Persist jobs before responding. Restart resumes only approved jobs with matching approval digest. Alarm-based retries, exponential backoff, rate-limit headers, bounded attempts. Serialize per repository+branch. UI reads state not ephemeral events.

Messages: validate origin/tab/frame, schema and correlation ID. Content scripts send candidates, never tokens or approve commands. Privileged confirmation in extension-origin popup or side panel; inline toast is nonprivileged and opens review surface. Background checks sender extension origin, approval digest and job state. GitHub API only service worker. Optional classifier is local and nonexecuting. Store user code as data, not executable HTML.

## Suggested source tree
`core/{domain,classification,registry,dedupe,paths,metrics,readme}`, `adapters/{leetcode,codeforces,codechef,hackerrank}`, `services/{github,storage,queue,migration}`, `ui/{popup,dashboard,review,settings}`, `tests/{unit,fixtures,integration,e2e}`. Keep pure reducers and deterministic planners isolated from I/O. Schema migrations versioned and transactional.
