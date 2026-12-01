# Install, test, then publish GitCat

## Install locally

Use Node 22+ and Python 3. In the GitCat project directory:

```sh
npm ci
npm run check
```

Open `chrome://extensions`, enable **Developer mode**, choose **Load unpacked** and select `.output/chrome-mv3`. Pin GitCat in Chrome's Extensions menu and click its cat icon: the compact practice summary opens as a toolbar popup. Its settings button opens the Settings page in the full workspace.

Alternatively run `npm run package:local`, extract `dist/gitcat-0.4.0-local-evaluation.zip`, and load the extracted folder containing `manifest.json`. Chrome does not install this ZIP directly. To upgrade, replace the built files in the **same folder** and press **Reload** on GitCat's extension card; retaining the folder keeps Chrome's unpacked identity and local history. Removing the extension clears its local data.

## Connect and try it

1. In Settings enter your exact LeetCode username, enable capture and grant its optional host access. The button changes to **Enabled for @your-name** and nearby feedback confirms the result; reload any existing LeetCode tabs. Enabling selects the capture account and does not verify your LeetCode login.
2. **GitHub is optional.** Choose **Continue without GitHub** to use local capture, classification, streak commitments and share cards. Repository reads, exact push previews, sync, migration, README generation and PRs stay unavailable until connected. To enable them, connect your existing solutions repository with a fine-grained GitHub token restricted to that repo and **Contents read/write**. Add **Pull requests read/write** only if using draft PR creation. Enter the token in GitCat Settings, never a chat, screenshot or source file. It lasts for the browser session.
3. Submit normally or open an immutable accepted submission detail you own. Compare the captured submission ID, language and exact code with that detail.
4. Inspect all classification, complexity-basis, destination/visibility and file diffs. **Skip** and **Later** must write nothing. For a first live test choose the separate review-branch option; explicitly approve its exact changes, then inspect the branch before merging yourself.
5. Repeat the same code: no second exact solution commit should appear. Try a different implementation/language and verify it survives separately. Restart the extension and confirm pending local records survive. Reconnect the token after a browser exit.
6. To organize older files in the same repo, use **Repository → Organize → Scan**. Select individual sources or Select all on the current page, verify each identity/approach, choose Review organized changes, approve the exact backup/review-branch push, inspect and merge it yourself, then rescan the base. Originals remain unless their deletion was explicitly selected. Try **Preview rollback** on a disposable reviewed batch; later edits must stop an unsafe rollback.

The small linear streak meter shows your commitment. The old speedometer was removed by the v0.4 design brief. After the first recorded solve, GitCat asks for 7, 15 or 30 days; **Maybe later** leaves it unselected and asks again when you reopen the popup. Choosing a goal starts a fresh challenge on that local calendar day, including a solve already recorded that day. It never credits days before selection. One or more accepted observations count as one solve day. A missed calendar day resets active progress; yesterday remains current until today ends. Completed goals remain completed, even after a later missed day. Completing 7 days offers 15/30, completing 15 offers 30, and completing 30 offers 45/60/90. Later completions offer target +15/+30/+60 (up to 3,650). Nothing is automatically selected or renewed. Each challenge locks its timezone when chosen so later display-timezone changes cannot manufacture days.

Solve-date-only challenge ledgers persist per account separately from source-code retention. They remain until local history is explicitly deleted. The compact toolbar shows actual progress, unique problem totals, daily target and native difficulty without artificial numeric sweeps. Daily target defaults to 3, accepts 1–100 and saves on Enter/blur; exact repeats do not advance it. Statistics use permanent account-scoped metadata, including separately labelled manual declarations, not a full LeetCode history import. Use **Share card** to review the display name and aggregate stats, then download PNG or SVG. No automatic post or upload occurs.

### What is the optional session token?

It is a **GitHub fine-grained personal access token**, not a LeetCode cookie or account password. GitCat stores its copy only for the browser session. GitHub’s own expiry/revocation still applies; browser exit does not revoke the token on GitHub.

1. Open [Create a fine-grained token](https://github.com/settings/personal-access-tokens/new), choose a name, expiry and resource owner.
2. Choose **Only select repositories**, then your existing solutions repository.
3. In Permissions click **Add permissions → Repository permissions**, search for **Contents**, add it and set the access dropdown to **Read and write**. Add **Pull requests → Read and write** only for draft PR creation. **Administration is not required** and can remain unselected; GitHub includes Metadata read access. Organization-owned repositories may need approval.
4. Generate and copy the token, paste it only in GitCat Settings, enter owner/repository/branch (the Repository field also accepts a full `https://github.com/owner/repo` URL), and choose **Validate & connect**. The button and adjacent status show checking, then success or an actionable error. A blank token explains local mode without requesting access. Validation makes read requests only; each subsequent write still needs an exact preview and approval.
5. After browser exit, reconnect if you want GitHub features. **Disconnect** clears GitCat’s copy and revokes queued permissions; invalidate the token everywhere in GitHub’s token settings. Leaving the field blank keeps local features working.

See [GitHub’s official token instructions](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens). Never paste tokens in chat, screenshots, source files or the LeetCode page.

## Run all automated checks

```sh
npm run check
npx playwright install chromium
npm run test:e2e
npm run test:site
npm run package:local
```

With installed Chrome, use `GITCAT_CHROME=/usr/bin/google-chrome npm run test:e2e` and the same prefix for website tests. Automated fixtures are not a substitute for the own-account checks above. See [TESTING.md](TESTING.md) for the full race, recovery, accessibility and release checklist.

## Publish to Chrome Web Store

Source is already on GitHub. Store distribution is a separate publication.

1. Complete the live checks and open release/provenance gates in [RELEASE.md](RELEASE.md), [STATUS.md](STATUS.md) and [SOURCES.md](SOURCES.md). Keep unsupported adapters disabled. Finish the application's license/brand decision and grammar-binary provenance review before public distribution.
2. Register the publisher account in the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole). Google requires a one-time developer registration fee; use the amount shown by the dashboard. [Official registration guide](https://developer.chrome.com/docs/webstore/register/).
3. Build a fresh ZIP with `npm run package:local`. In the dashboard choose **Add new item**, upload the ZIP containing the manifest at its root, and validate the package. Never upload `node_modules`, local exports, tokens or the ignored external catalogue snapshot.
4. Complete Store listing, Privacy and Distribution: accurate purpose/features, app icon, actual screenshots, support contact and an accessible privacy-policy URL. Explain storage, alarms, scripting, optional LeetCode/GitHub hosts and handling of code/session credentials. Don't claim live verification or capabilities that have not passed. Resolve the website/Pages deployment before relying on it as a privacy URL.
5. Start with private testing distribution, install that store-built package, repeat the own-account capture/review/branch workflow, and record results. Provide clear reviewer test instructions. Submit for Google's review and publish after approval when the release gates are satisfied. [Official publishing guide](https://developer.chrome.com/docs/webstore/publish) · [distribution options](https://developer.chrome.com/docs/webstore/cws-dashboard-distribution).

No stable store release has been published. Version 0.4.0 remains a local evaluation build until the documented live and distribution gates pass.

## When connection fails

Feedback stays beside the action and scrolls into view; other errors remain visible in a viewport-pinned notice. A capture button labelled **Enabled for @name** is already configured and deliberately disabled until you change the name or disable capture.

**No response received** means no HTTP response arrived; it does not prove the token is wrong or that a rate limit was reached. Check connectivity, proxy/VPN and Chrome’s GitHub site access, then retry. A distinct timeout message reports the 25-second request limit. Real HTTP 401/403 means check token/repository permissions or expiry; a real rate-limit response retains its retry timing. The native fetch binding bug in builds before 0.3.1 could itself cause the no-response error; its fix is included in 0.4.0. Update in the same folder and Reload before retrying. No additional Administration permission fixes a failed native request.

When the saved repository and browser-session token are already connected, Settings shows a disabled **Connected ✓** button and the destination. Editing the destination or pasting a replacement token changes it to **Update connection**. **Total problems solved** counts unique problems in GitCat’s local accepted records, including manual declarations; it is not a full-account LeetCode total. Migrated legacy source has no verified historical accepted verdict and does not create solve days.

### A connected repository still returns HTTP 403 when pushing

Connected means GitCat completed read-only checks. Your GitHub account may have repository write access while the selected token does not. The current error identifies the failed request and gives canonical guidance; an old saved operation may still contain its older generic diagnostic.

For a denied `POST /git/refs` or Git-data write, open GitHub token settings, select the correct resource owner and existing repository, and set **Repository permissions → Contents → Read and write**. Add **Pull requests → Read and write** only for draft PRs. **Administration is not required.** If GitHub reports organization approval/SSO or repository rules, resolve that requirement with the owner; GitCat does not bypass it. Rate-limit errors instead show retry timing. See [GitHub ref permissions](https://docs.github.com/en/rest/git/refs) and [GitHub error troubleshooting](https://docs.github.com/en/rest/using-the-rest-api/troubleshooting-the-rest-api).

Choose **Fix GitHub access**, reconnect in Settings after changing access, and generate a fresh migration preview. Reconnecting revokes the old approval, so inspect and approve the new exact write set. A previous attempt may already have created backup/review refs or Git objects before a later request failed; inspect recorded state and published-branch links before starting a new operation. A successful branch commit followed by a PR failure remains recorded and can be recovered through **Review remaining PR step**. Do not assume the original generic 403 identifies the exact missing permission.

Migration's file globe shows actual proposed category folders and counts. Amber **Needs review** means identity/approach remains unverified, not a GitHub permission problem. Traveling file glyphs illustrate organization, not byte progress; they stop on failure and do not imply a push before approval. More than eight destinations are grouped in the visualization while every exact file remains available in the review. Reduced motion keeps the static destinations and counts.

### A migration reports a verification mismatch after pushing

Do not start another migration immediately. The review branch may already contain the approved commit. Upgrade the same extension folder to 0.4.0, click Reload, reconnect if needed, open **Repository → Organize → Repository operations**, open the existing conflict/failed operation, then choose **Verify published files**. The button shows **Verifying…** while it performs read-only checks. It validates the saved digest, repository, operation receipt, exact after-images and file modes. It never creates a commit, updates a branch or merges. A real mismatch remains blocked.

When verification succeeds, the existing branch commit is recorded locally. If a requested draft PR is still missing, choose **Review remaining PR step** and approve it separately; source is not recommitted. Otherwise **Migration pushed** identifies the verified review branch. Inspect the comparison and merge manually when ready. If there is no receipt/published operation, prepare a fresh exact review after inspecting the branch state.

Very unrecognized/ambiguous implementations remain under **Uncategorized/LeetCode/.../manual-review**, with unknown complexity. Problem identity must still be confirmed; the app does not invent an ID or acceptance history.


### Remove the old folders after an earlier migration

Reload this build in the same extension folder. Select the **merged main** branch, open **Repository → Organize → Scan**, confirm/select the original sources, check **Move selected originals**, then **Review organized changes**. Use **Show changes → Delete** to inspect every removal. Old problem README notes are archived under `.gitcat/legacy-notes/` when the folder can be emptied safely. Approve the exact operation and merge its review branch yourself. This also refreshes the generated root README to the compact category layout. No rescan or upgrade changes GitHub automatically.

## v0.4 recovery checks

Open **Inbox → Capture diagnostics** to retry, expire or discard individual capture failures. Exhausted records no longer fill the active queue. Closing a review preserves an approved push. Under **Settings → source retention**, Clean expired source removes eligible synced/skipped source but leaves searchable history/statistics.

For external edits, use **Repository → Browse → Scan external changes**. Choose how to repair every stale record, review exact metadata/docs changes, then approve its separate review branch. External source is not overwritten or deleted by reconciliation. Adoption cannot establish its old accepted verdict/complexity. Merge only after your own review. Use the operation history for a newly reviewed rollback.

After immutable capture verification, the in-page card can prepare an ordinary exact plan automatically. Expand View changes and acknowledge publication/source review before Push code. Uncertain classification and destructive/advanced choices use the full workspace. If a platform policy blocks the frame, the item remains in the inbox. Native optional-host prompts and live account behavior must still be checked manually before store publication.
