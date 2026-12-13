# Art Direction #53 — Delara, Personal Art Mentor

Author: Claude (Art Director) · 2026-12-13
Branch: `claude-delara-art-v1` (head `d32f75c`), draft PR #51 into `chatgpt-delara-mentor-v1`.
Base reviewed: PR #50 at `11c364119ca740a0009fa72d662962347af0b68d`.
Production: untouched. No merge requested.

## 1. What changed

Only the practice page `learning/assessment-preview.html` / `.mjs` (visual and interaction layer), one new test, one CI step.

Not changed: `independent-assessment.mjs`, `adaptive-engine.mjs`, `artist-dna.mjs`, `delara-mentor.mjs` (all mentor rules and wording), storage, City, Studio, World, Kids gate.

| Area | Before (#50) | After |
|---|---|---|
| Identity | Text button "Ask Delara", no character | Same original World-guide character (imported from `world/welcome.mjs`, not redrawn) on the button and note. No voice on this page. |
| Palette | Grey-green on off-white | "Quiet Atelier": warm paper `#f4efe4`, sheet `#fffdf8`, sage `#5d7f70` / deep sage `#2f5a4c`, clay VP accent, one soft watercolor wash in the background and behind Delara's name. All text 6.3:1 or higher (WCAG AA). |
| Typography | One sans weight | Serif headings, metrics and Delara's words (system serif stack, no web fonts, works offline); sans for controls. |
| Canvas | Board fixed width, actions wrap into 2–3 rows on phones | Paper-grain board, one action row (Undo · Clear · wide Check my lines), quieter secondary links. Desktop canvas 892×552 at 1280px (was 920×520), height capped to the viewport. |
| Feedback | One sentence: "Line coverage (weakest ray): 50% · Off-target ink: 0%. …" | Same numbers and words, set as two large figures ("weakest line covered", "ink off target") plus the sentence. |
| Mentor | Note below the actions; at 1280×800 it opens off screen | Folded into the result card. Desktop ≥1024px: canvas left, sticky 300px panel right, so drawing, result and Delara are seen together without scrolling. |
| Optional feedback | Text only | New **Show on my drawing**: on request, a soft sage wash along the least-covered line. Display-only (separate SVG layer, never in ink, never scored, never stored), removed by the next stroke, Undo, Clear, layout change, Forget. Instant under reduced motion. Hidden when every line is ≥85% covered. |
| Wording | "Hide Delara" | "Close note"; note says "It disappears when you draw." Consent text: "Delara, your practice mentor, stays quiet unless you ask." |
| A11y | `role=status` on a container that is unhidden at the same time | `aria-live` on the persistent message; `aria-expanded`, `aria-pressed`; all targets ≥44px at all four widths. |

## 2. Preview and screenshots

- Phone preview (bundled copy of this branch, adult mode assumed, nothing saved): https://claude.ai/artifact/6vMhkpZyaLGfmATzPxiCQb — private to Arda until he shares it.
- Before/after boards (Chromium, real captures): `before-after-320.png`, `-393.png`, `-768.png`, `-1280.png` in this folder.
- WebKit captures at all four widths: CI artifact `delara-art-screens` of run 49123593615. I could not download it from this sandbox (artifact host blocked); WebKit passed every assertion below but I have not looked at its pixels.

## 3. Tests

| Suite | Result |
|---|---|
| Native: adaptive (22), assessment, Artist DNA, Delara mentor (12) | Pass, local and CI |
| `tests/independent-assessment.py` (ChatGPT's, unchanged) | Pass, Chromium local; Chromium + WebKit CI 49123593615 / 49123600086 |
| New `tests/delara-art.py`, 320/393/768/1280 × Chromium + WebKit | Pass in CI; Chromium also local |

`delara-art.py` checks: mentor hidden until a check; note closed until asked; avatar present; hint drawn only on request and never changes learner ink; hint on screen after tapping (phones scroll the canvas back into view); no horizontal scroll; every visible control ≥44px; canvas at least as wide as the panel (2× on desktop); starting a stroke removes the note and hint; storage untouched (one key, unchanged); reduced motion disables the hint animation; Kids mode sees neither exercise nor Delara.

Not tested: physical Android (Xiaomi) or iPhone, stylus, screen reader by ear, real learners.

## 4. Three-product comparison

| | Duolingo — Explain My Answer | Khan Academy — Khanmigo | Procreate | Delara (this branch) |
|---|---|---|---|---|
| When help appears | Button after an answer, learner taps | Learner must open and ask | Interface hides for the canvas (4-finger full screen) | Button after a check, learner taps |
| What it gives | Explanation tied to the exact mistake | Hints and questions, not answers | Tools, no tutoring | Rule-based tip + optional mark on the weakest line |
| Character | Duo delivers it | None visible in core flow | None | Delara, same as World guide |
| Lesson for us | Tie help to the learner's own attempt — the hint does this | Optional tutors are under-used; Khan's own data found thin engagement. Measure Delara's ask rate before adding more | Chrome must step back; our canvas is never covered | — |

Sources: Duolingo blog (Explain My Answer now free), Chalkbeat 2026-08-25 on Khanmigo engagement, Procreate Handbook (Interface).

## 5. Independent review of ChatGPT's decisions (#50)

Agree: on-demand only, deterministic rules, no mood inference, no talent score, clearing on any edit, adult-only.

Disagree / propose:
1. **Feedback contradicts Delara when lines are missing.** At 50% coverage the result says "Try the other layout for a second practice check" while Delara says "Some lines are still missing. Try one line at a time." Proposal (ChatGPT's logic): below 65% coverage the result should invite a retry of the same layout.
2. **Delara repeats the result in the good case.** Both say "try another layout". A mentor that only repeats is easy to ignore. The hint is my answer; the rules could also name which line (left/right/bottom) is weakest.
3. **Hint and the next score.** After "Show on my drawing", the next attempt on the same layout is still submitted as `assisted:false`. I did not touch scoring. ChatGPT should decide: mark that attempt assisted, or allow the hint only after a second layout.
4. **World guide plays voice as soon as it is opened.** `wireWelcome` calls `speak()` on the opener tap. It is user-initiated, but someone tapping to read is not asking to hear. Suggest opening silent with Play voice as the only trigger. World is outside this assignment, so I did not change it.

## 6. Quality assessment (independent, no 9/10 claim)

| Criterion | Score | Evidence |
|---|---|---|
| Canvas dominance | 8 | Measured sizes above; nothing overlays the board; mentor clears on stroke |
| Visual identity / consistency with World | 7 | Same character and sage/gold family; avatar's dark navy disc is heavier than the watercolor page |
| Typography and spacing | 7 | Clear hierarchy; system serif differs per device, not checked on Android |
| Mentor usefulness | 6 | Hint adds real value; text rules still generic and sometimes contradict the result (5.1) |
| Accessibility | 7 | AA contrast, 44px, ARIA states, reduced motion; no screen-reader listening test |
| Evidence | 4 | Automated only; no device, no learners |

Overall about **7/10 for a pilot screen**. Reaching 9 needs the items below plus real-learner evidence.

## 7. Remaining weaknesses

- WebKit pixels not reviewed by me (assertions only).
- At 320×640 the canvas and an open note do not fit on one screen; the hint scrolls the canvas back into view.
- Phone canvas about 4% smaller at 393px (page padding 12px vs 8px).
- No dark theme (none before either).
- Avatar is reused, not a watercolor variant.

## 8. Recommendations (in order)

1. ChatGPT: fix the result/mentor contradiction (5.1) and decide the hint-assisted rule (5.3).
2. Arda: open the preview on the Xiaomi; check font, tap sizes, and whether Delara feels calm or intrusive.
3. Arda: approve or reject a dedicated watercolor Delara portrait (same character, lighter rendering) before I draw one.
4. Pilot: count how many learners tap Ask Delara and Show on my drawing (with consent), compared with Khanmigo's thin use.
5. Later: make the World welcome open silently (5.4).
