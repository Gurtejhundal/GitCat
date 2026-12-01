# Actual v0.4.0 UI evidence

Captured by Playwright in real Chrome 155 against the built unpacked extension on 2026-12-01. Synthetic account/repository fixtures, no real token or user code. These are screenshots, not generated mockups or proof of live platform compatibility.

- popup-compact-dark.png: 400 × 560 compact summary with true fixture totals and target.
- popup-compact-light.png: same surface, light theme and manual/system reduced-motion checks.
- accepted-submission-card.png: verified synthetic immutable detail, isolated iframe and exact preview before permission; host fixture page is intentionally plain.
- dashboard-light-400.png: narrow light workspace and navigation.
- clean-operation-review.png: desktop dark exact change/deletion review. The same test separately asserts narrow light layout and reduced motion.

Native toolbar window bounds/footer visibility are asserted separately by the browser suite; a tab viewport alone is not used as proof. Saved screenshots were visually inspected during delivery. Keyboard/modal-focus behavior and reduced motion have separate assertions. Physical assistive-technology and real platform CSP checks remain release gates.
