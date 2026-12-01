# GitCat design system — v0.4.0

The v0.4.0 brief supersedes the earlier wide dashboard-like toolbar and speedometers. Keep the supplied GitCat bracket-eye mark, developer brutalism, Swiss hierarchy and restrained personality. Advanced information belongs in the workspace; only meaningful progress belongs in the toolbar.

| Token | Value | Use |
|---|---|---|
| Carbon | #0C0C0C | Dark canvas and text on lime |
| Graphite | #161616 | Panels |
| Charcoal | #262626 | Dark borders |
| Acid Lime | #C4F82A | Primary actions, short progress accents |
| Off White | #F2F2F0 | Dark text / light canvas |
| Ash Grey | #858585 | Brand reference/decorative subdued detail |

Readable dark secondary text uses #A3A3A3; light secondary text uses #555555. Light-theme lime text uses #3A5700 rather than pale lime on white. Error and pending colors have separate dark/light semantic values. Lime action backgrounds retain Carbon text. Brand reference grey is not used as small low-contrast body copy.

Bundled Bricolage Grotesque handles headings/branding; IBM Plex Sans handles interface text; IBM Plex Mono handles code, paths and tabular statistics. Fonts stay local with OFL notices. Four-pixel spacing base, 8px panel radius, 6px controls, explicit one-pixel boundaries and visible focus rings. No gradients, remote fonts, glass layers or artificial numerical sweeps.

## Surfaces

- **Toolbar:** 400px CSS width, configured height 560px with a scrollable middle and fixed-in-layout footer. Setup is about 420px high. Current/best streak, unique problems/implementations, daily target, twelve progress segments, seven dates, native difficulty, pending count and optional GitHub state. Streak commitment is a small linear meter. No gauges. Actual native Chrome window bounds are tested separately from a browser tab viewport.
- **Accepted submission card:** extension-origin iframe inside a closed shadow host on LeetCode; up to 400px wide, bounded by the viewport. Problem, native metrics, classification and exact destination precede actions. Push requires a generated exact plan, opening changes and both publication/review acknowledgements. Uncertain/destructive work opens the workspace. Closing is read-only.
- **Workspace:** Overview, Inbox, Solutions, Analytics, Repository, Settings. History/query pages are bounded to 50. Repository Browse contains external reconciliation; Organize contains migration and operation recovery. Errors stay beside the action or in a viewport-pinned alert. Busy buttons/status regions describe actual awaited work.
- **Exact review:** searchable change list, one before/after view, clear deletion counts, persistent actions; technical notes/map expand on demand. Full exact bytes remain reviewable.

## Interaction and access

Buttons, links, labels, progress semantics, dialog titles and Escape handling use native HTML/ARIA. Modal reviews restore their opener; in-page close restores prior page focus. The page cannot read/approve iframe content. No automatic publication or forced focus steal on accepted capture. Error states provide retry or workspace recovery; missing facts say unknown/unavailable.

Use 150ms control feedback and 220ms panel/sync transitions. Bracket eyes blink once on brand hover/focus; the Git node pulses briefly after sync. Organization animation follows real scan/preparation states and stops on error. OS reduced motion and saved manual reduction disable decorative motion, preserving readable true values. Sync README animation is explicitly sync activity, not a fictional contribution history.

Real fixture screenshots are in [docs/screenshots/v0.4.0](docs/screenshots/v0.4.0). They demonstrate tested local surfaces, not live platform acceptance. Keyboard and responsive automation do not replace physical-device or assistive-technology review.
