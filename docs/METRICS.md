# Metric definitions

All local totals are scoped to the selected coding account and permanent source-free history, not an imported full account history. Manual declarations are labelled separately. Metadata remains until explicit local-history deletion; source retention never shrinks these totals.

| Metric | Definition |
|---|---|
| Verified accepted | Distinct captured immutable submission records with submission-detail provenance, verified owner and accepted verdict |
| Manually declared | Explicit user-imported records; payload/verdict supplied by the user, not live verified |
| Unique problems | Distinct canonical platform/problem identities across recorded observations, including labelled manual declarations |
| Implementations | Distinct problem + language + exact-source SHA-256; repeated observation does not add an implementation |
| Synced unique | Distinct problem identities in a freshly verified selected remote index; unavailable until read, refreshed after local sync |
| Deferred | Observations currently in deferred state |
| Failed pushes | Local observations currently in failed state; not lifetime failed network attempts and not the count of advanced operation jobs |
| Prevented duplicates | Observations marked as prevented at least once; persists after reopening. Not a count of repeated DOM hints |
| Current/longest streak | Consecutive recorded accepted/declaration dates in selected timezone; yesterday has grace until today ends |
| Daily target | Unique non-duplicate implementations recorded today, against an explicit user target, default 3, range 1–100 |
| Topic coverage | Distinct problems per primary approach topic, against optional explicit per-topic targets. One problem may occur in multiple topics |
| Approach diversity | Distinct recorded approach IDs, excluding manual-review; not a claim of conceptual mastery |
| Platform/difficulty/language | Platform-specific distinct problems/native difficulty; languages count distinct implementations |
| Today/week/month | Observation events today / rolling 7 days / rolling 30 days; heatmap shows 365 local calendar dates |
| Sync health | Current local observation states and separately listed advanced operation states; no invented historical failure rate |

Streak commitments start on selection, count one recorded solve day, lock their timezone and require explicit renewal. They combine verified and labelled manual observations. Legacy repository imports do not establish solve dates and never become historical accepted events.

Complexity comparisons query the same problem and language, 50 history rows at a time. Unknown values/bases stay visible; no acceptance rate is computed because rejected outcome totals are not tracked. The root README is bounded to registered categories, populated platforms, six leading languages/approaches and five recent implementations. Full facts remain in problem READMEs/index. The README grid and snake count actual GitCat synchronization operations in UTC, including reconciliation, rather than inferred coding activity.
