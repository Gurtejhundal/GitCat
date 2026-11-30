# Repository migration and recovery

Connect the existing branch read-only. In **Migration**, scan the selected branch. GitCat reports catalogue ID/slug matches, uncertain identities and duplicate byte groups. Scanning and exporting make zero writes.

For each source you select, confirm its identity, language, primary topic and actual approach. For problems outside the shipped catalogue, select **Not in catalogue — confirm manually** and enter the public frontend ID, slug and title. Verify them yourself; this is explicitly user-confirmed identity, not official catalogue verification. Structural suggestions reuse the same conservative local classifier as new captures; they remain editable and require review. Unknown acceptance timestamps and performance remain unknown; the importer never asserts a historical accepted verdict. Only regular supported source files can be migrated. Scans are paged in groups of 50 so large existing repositories can be processed incrementally. Moving to the next scan page replaces the current selection. A review is limited to 50 files and 5 MB of changed text.

Choose a new `gitcat/` review branch and optionally a draft PR. Originals remain by default. Check removal only for the precise unindexed originals you want removed. Exact duplicate implementations create no second active record; distinct code receives safe variant paths. Review all code/index/README/deletion diffs, base head, repository visibility, backup branch and commit message. Acknowledge publication permission and inspect for secrets before approval.

The worker persists the approved operation, creates the named backup at the exact base head, creates the review branch and makes one logical commit containing the source, managed docs, index and operation receipt. The selected base branch is unchanged. Unrelated legacy files and text outside managed README blocks survive. A changed base, source, visibility, case collision or unsafe mode requires a new preview. Lost responses and worker restarts reconcile the receipt and exact bytes before retrying. PR creation is separately recoverable; a failed PR does not recommit source. Without Pull requests read/write, the branch remains available for manual review.

The generated root README includes a 365-day UTC sync grid and animated activity snake at `.gitcat/activity.svg`, plus streak-at-last-sync/longest-sync-streak counts. The persisted activity ledger survives updates and moves. Legacy solve dates remain unknown; the migration creates one sync operation rather than invented past accepted days. No scheduled workflow or additional service is installed.

Inspect the branch/PR before merging it yourself into the existing repo. Select the merged base branch in Settings and read the repository again to verify it. GitCat never merges a PR automatically.

## Rollback

Select the branch containing the operation, then choose **Preview rollback** in operation history. GitCat compares current affected files against the original operation's exact after-images. Any later material edit stops the rollback for manual reconciliation. The inverse changes get a new review, backup and separate review branch; approve and merge that branch yourself if correct. Original Git history and the original receipt remain intact. This is a new revert commit, not a reset or force push. Receipts are small operation metadata records; complete rollback before-images are retained locally, not in the receipt. Keep a local export if you need to preserve that history across browser resets.

## Updates and moves

The default solution action preserves a distinct variant. **Update** explicitly replaces one active implementation of the same account/problem/language/topic/approach while retaining earlier commits in Git history. **Move** requires identical bytes and a changed topic/approach/path; it atomically removes the old managed source, adds the new source and refreshes the affected READMEs. Both require new exact reviews. An identical unchanged implementation cannot create another commit.

## Empty repositories

Connecting is read-only. For an empty repository, Settings offers **Preview initial README**. Approve that exact README first. GitHub's Contents API creates the initial commit; the git-data API cannot initialize an empty Git database. No solution is included. A solution requires its own later review. Retry verifies the uniquely marked README instead of making another initial commit. Never overwrite a repository that has acquired files during setup.
