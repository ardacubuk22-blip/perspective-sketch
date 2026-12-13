# Adaptive Learning V1 — pilot policy, not a released feature

Depends on Artist Journey PR #46; stacked draft only. No production changes, storage, network, analytics, UI, or evidence adapter.

## Evidence contract
Adult explicit opt-in only. An adapter must issue a unique attempt ID only after completing a versioned exercise. It must measure original pointer samples against defined geometry (coverage and off-target fraction in [0,1]), before smoothing, and distinguish guided from independent execution and all assistance. Do not treat caller-supplied source labels as a security boundary; production adapter must own evidence creation. No imported paper completion, XP, elapsed time, or legacy aggregate scores. Independent checks must use varied unseen tasks for the same skill; two repeated copies are not proof. No artist mastery or identity claims. Ordered recent attempts must be supplied by the adapter; the engine itself never persists data. Pilot thresholds 0.65/0.35 and 0.85/0.15 require empirical calibration; lesson sequence neighbors are placeholders and must be validated as easier/harder in the same skill before UI integration.

## Release sequence
1. Verify #46 exact candidate, visual review, founder release approval.
2. Build one optional independent line/convergence exercise and evidence adapter; audit raw sample metric, assisted mode and repeat handling. Test on paper transfer and real mobile/stylus. No storage until local opt-in/deletion and stale-write guard are verified.
3. Present optional repeat/easier/next/free Studio recommendation with explanation and override. No child changes, locks or extra onboarding.
4. Explore Artist DNA only after validated measurements, displaying insufficient evidence rather than a zero/talent rank.
5. Compare feedback with ArtWorkout, practice/transfer with Drawabox, mastery recommendations with Khan Academy; evaluate at least five voluntary sessions as exploratory evidence, not a global rank. VQS 1.0 score remains unverified.

## Acceptance
No consent or child mode returns none; malformed records and duplicate attempts cannot advance a learner; guided/assisted work cannot trigger advancement; two recent strong independent checks may recommend a next exercise; repeated difficulty may suggest easier practice; freedom to choose Studio always preserved when enabled. The pure policy is unit-testable and does not claim a verified measurement source already exists.
