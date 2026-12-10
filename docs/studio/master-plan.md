# Perspective Sketch — Studio Master Plan (GP-01)
2026-12-10 | Owner: Arda | English source of truth. Read alongside PROJECT_MASTER.md, QUALITY_STANDARD.md, studio/game-director-charter.md, studio/art-bible-cd01.md, studio/game-design-gd02.md (candidate PR 8), and creator-network-roadmap.md. This is a proposed operating plan, not a claim of staffed teams, guaranteed ranking, or completed features.
## Strategy
Build the best measurable browser-first perspective learning experience in its category: learn, draw, receive evidence, explore a living artist city, create and optionally exhibit original art. Maintain English interface; distinct child experience; approved Dilara, music, Graphite & Lime, large minimal canvas, accurate evidence-based vanishing points, local drafts and progress. Education first; adult creator ecosystem and commerce optional. Do not sacrifice core learning for monetization.
## Operating model
29 role responsibilities, six workstreams, one ordered backlog. Review roles as needed rather than waiting for 29 successive approvals. Owner approves design direction, irreversible changes, public data/payment launch and scope changes. For ordinary reversible development, use reviewed commits and gates. Maximum ten implementation changes per cycle; compatible workstreams can be developed together, but dependencies and release gates cannot be bypassed. No unnecessary confirmation, no unsupported autonomous/background work promises. Human experts/users required where physical device, pedagogical validation, rights, legal, financial and moderation decisions exceed available tools.
## Reference standards
Scrum Definition of Done and product goal https://scrumguides.org/scrum-guide ; DORA delivery performance https://dora.dev/guides/dora-metrics/ ; GitHub Pages reproducible workflows https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages . Use these to maintain an evidence-based backlog, small reversible changes, and a verified artifact/release chain. Track five DORA metrics only when real data exists. For each feature choose three appropriate reference products, compare task outcomes and original design, no copying or global rank claims. Company operating references: Nintendo, Supercell, Riot in GD-01.
## Verified baseline and blocker
Production CD-01 commit ef8823a832f8cc7a84d00839fcf95405ae444d1b, GitHub run 48629871125 succeeded. GD-02 candidate 7bc280e42ea42a8427d149a4af7b34f60439c4c2: 23 logic checks, browser tests 390x844 and 1280x800 succeeded in 48629764116 attempt 1. Final beta deployment failed because deploy-pages could not find github-pages artifact although verification step passed; retry requested, attempt 2 pending. Do not merge until gate passes. V64 code live, new online creator services disabled. Staging Supabase legacy exposed-definer warnings category reduced 16 to 0; production audit, real email/recovery, production media/moderation, and real payments incomplete. No physical-device performance or independent top-three rating.
## Dependency-ordered execution backlog
### A — Stability and evidence
- **A01 P0 Release recovery and evidence ledger** — Game Producer | in_progress | depends: none. Done when: Resolve GD-02 beta artifact deployment, verify exact commit and domain; record CI evidence.
- **A02 P0 Physical device regression** — QA Tester | open | depends: none. Done when: Named Android phone, tablet/stylus and desktop; save/reopen, geometry, offline, city and child routes; report measured FPS.
- **A03 P0 Production authorization audit** — Security Engineer | open | depends: none. Done when: Inventory RPC grants, data access, threat model, secrets, authorization and stop-ship high risks.
- **A04 P0 Architecture and dependency baseline** — Lead Developer | open | depends: none. Done when: Measure initial JS/CSS/assets, map modules, add incremental isolation; no large rewrite without regression tests.
- **A05 P0 Reliable release and rollback** — DevOps Engineer | open | depends: A01. Done when: Verified pinned CI, artifact identity, deploy/rollback and cache validation; record failure recovery.

### B — Learning and game design
- **B01 P1 Vision and scorecard review** — Game Director | open | depends: A01. Done when: Maintain goals, scope, acceptance and evidence; GD-01 charter already documented.
- **B02 P1 Guided practice and feedback** — Game Designer | open | depends: A01. Done when: GD-02 regression and verified release; compare same user tasks; do not claim guided traces prove mastery.
- **B03 P1 Seven-skill curriculum and transfer tests** — Level Designer | open | depends: B02. Done when: Independent pre/post variants, geometry rubric, progressive difficulty and meaningful unlocks.
- **B04 P1 Mechanics and replay validation** — Gameplay Programmer | open | depends: B03. Done when: Deterministic challenges, retry, persistence, fair rewards, no lost progress.
- **B05 P1 Skill economy balance** — Game Economist | open | depends: B03. Done when: Model XP/gem earning and spend; no coercion or paid random rewards, XP separate from cash.
- **B06 P1 Artist journey and Dilara guidance** — Narrative Designer | open | depends: B03. Done when: Learning-relevant story and respectful mentor lines, independent child route; no therapy claims.
- **B07 P1 Learning and task metrics** — Data Analyst | open | depends: B03, A02. Done when: Anonymized volunteer protocol, baseline and skill-transfer results; no tracking by default.

### C — Creative world and tools
- **C01 P1 Art Bible and visual audit** — Creative Director | open | depends: A02. Done when: CD-01 deployed; independent visual review across devices and references remains open.
- **C02 P1 Original environment art briefs** — Concept Artist | open | depends: C01. Done when: Original landmarks, room sketches and props; rights and source provenance.
- **C03 P1 Dilara and avatar consistency** — Character Artist | open | depends: C01. Done when: Preserve approved likeness and asset rights, expression sheet; age-appropriate avatars.
- **C04 P1 Living city and exhibitions** — Environment Artist | open | depends: C02. Done when: Readable navigation, perspective consistency, atmospheric light, interaction routes.
- **C05 P1 3D asset and motion budget** — 3D Artist & Animator | open | depends: C04, A02. Done when: Optimized geometry, animation, accessible static fallback, measured device budget.
- **C06 P1 Canvas-first interaction and onboarding** — UI/UX Designer | open | depends: C01, A02. Done when: First action and task completion goals, 44px primary targets, keyboard, reduced motion.
- **C07 P1 Feedback effects** — VFX Artist | open | depends: C06. Done when: Purposeful feedback, no obstruction, optional motion, performance measurements.
- **C08 P1 Drawing and rendering performance** — Graphics Programmer | open | depends: A04, A02. Done when: Measure frame time, stylus, memory and WebGL fallback; preserve geometry.
- **C09 P1 Photo perspective evidence** — AI Programmer | open | depends: C08. Done when: Consent-safe evaluation set, horizon/VP error and uncertainty calibration; never invent detected lines.
- **C10 P2 Relevant spatial simulation** — Physics Programmer | open | depends: C05. Done when: Only implement if educational need is proven; test transformations and collisions where needed.
- **C11 P1 Soundscape and feedback audit** — Sound Designer | open | depends: C04. Done when: Preserve current audio and mute; test volume, distraction and fallback.
- **C12 P2 Original or licensed music catalog** — Music Composer | open | depends: C11. Done when: Rights evidence, loops for venues, level consistency, opt-out and no autoplay surprise.

### D — Accounts and safe community
- **D01 P0 Real verified account lifecycle** — Backend Developer | open | depends: A03, A05. Done when: Actual staging email signup, recovery, signout, session expiry, delete/export, verified adult controls.
- **D02 P0 Schema and media security** — Database Engineer | open | depends: D01. Done when: Owner authorization, private object storage, quotas, retention, migrations, backup and rollback.
- **D03 P0 Public sharing moderation gate** — Security Engineer | open | depends: D02. Done when: Moderation workflow, report/block, abuse limits, review rights, appeal, no child public discovery.
- **D04 P1 Artist profile and gallery activation** — Backend Developer | open | depends: D03. Done when: Real approved adult account and consented images; display original art safely, private by default.
- **D05 P1 Posts, follows and story lifecycle** — Gameplay Programmer | open | depends: D04. Done when: Approved-only feed, Pinned Posts, likes, comments with moderation, story expiration and private archive.
- **D06 P1 Community operations** — Community Manager | open | depends: D03. Done when: Moderation owners, response policy, support and escalation before public launch.

### E — Academy and commerce
- **E01 P2 Teacher academy and course creation** — Game Designer | open | depends: D04, D06. Done when: Verified teacher approval, draft lessons, captions, recorded/live class booking and cancellation.
- **E02 P2 Marketplace and payment eligibility** — Monetization Designer | open | depends: D03, D06. Done when: Seller onboarding, country/provider eligibility, business and legal review, transparent fees and refunds.
- **E03 P2 Sandbox orders, courses and payouts** — Backend Developer | open | depends: E01, E02. Done when: Signed webhooks, idempotency, inventory, orders, refunds, payouts and reconciliation tests.
- **E04 P2 Premium and creator promotion** — Monetization Designer | open | depends: E03. Done when: Optional paid value, labeled promotions, spending controls, no paid targeting of children.
- **E05 P2 Creator dashboard and accounting** — Data Analyst | open | depends: E03. Done when: Real ledger balances, fees, taxes, earnings, payout status; privacy-preserving analytics.

### F — Launch and continuous improvement
- **F01 P1 Global comparison and accessibility** — QA Tester | open | depends: B07, C06, C08. Done when: 20–50 consenting adult playtest, named physical devices, WCAG review, comparable benchmark tasks, no unsupported ranking.
- **F02 P2 Launch positioning and distribution** — Marketing Specialist | open | depends: F01, D04. Done when: Accurate claims, landing pages, SEO, creator onboarding and voluntary feedback.
- **F03 P2 Controlled public release** — Game Producer | open | depends: F01, D06, E03. Done when: Owner approval, operational support, legal/payment readiness, production health and rollback.
- **F04 P2 Post-launch improvement** — Community Manager | open | depends: F03. Done when: Consent-based feedback, incident response, moderation and release review; no invented performance data.
## Acceptance and release gates
Read current main and pinned QA snapshot. Select backlog tasks with completed dependencies; scope max ten improvements per cycle; gather three relevant references. Record original changes, exact SHA, tests and known limitations. No geometry regressions, stored data loss, new authorization bypasses, or unapproved art changes. Run unit, database integration where relevant, browser desktop/portrait/landscape as relevant, then human physical/visual tests as required. Test real sign-in, recovery, privacy and moderation before public account/artist rollout. Production data migrations require reviewed backup/rollback and separate readiness; payment activation requires business/legal/provider and sandbox verification. Owner authorizes live launch, verify exact GitHub Pages run and independently check site where possible. If gate fails, repair or revert and report actual failure; do not fake passing. No public accounts or payments by default. Maintain data compatibility, do not erase local artwork.
## Quality targets (not outcomes)
GD-01 metrics: target 9/10 visual, UX, learning accuracy, originality and completeness with anchored independent rubric; >=90% of consenting adults start within 60s, >=80% complete first task within 5min, >=75% improve on independent pre/post task; n>=20, report denominators. Sustained 30 FPS on named low-spec Android; Web Vitals p75 LCP <=2.5s INP <=200ms CLS <=0.1, WCAG 2.2 AA target. Compare like-for-like tasks against three relevant products, report sample and date. Zero known high/critical security issues before public activation. Security, device, legal and moderation are stop-ship gates. No date or cost estimate before team capacity and budget known.
## Current actionable next work
P0: recover GD-02 release and log results; audit production and test physical devices; real account flow. In parallel implement Level Designer curriculum and independent assessment variants, without changing approved thresholds. Continue with dependent studio, creator and academy work. Existing V65 label is a planned academy, not already shipped. Current batch delivers this plan, machine-readable backlog and integrity checker; it does not implement all listed features.
## Execution handoff
Every future session: read this plan and master-backlog.json; refresh GitHub and staging evidence; select unblocked highest priority tasks; perform real code/tests in the current turn; update statuses only on evidence, preserve review gate; summarize what actually shipped, what is tested, what remains, and the next unblocked tasks. Do not ask owner to approve each role; do ask for essential human/business consent, cost or high-risk changes. No background execution without an explicit supported automation. 
Integrity validation: 296 master-plan integrity checks passed (isolated JS check, not CI).


## GP-03 evidence update (2026-12-10)
GD-02 beta run 48633584796 attempt 1 succeeded; checkout 7bc280e42ea42a8427d149a4af7b34f60439c4c2, job 149463760584, Pages artifact 16450392426, visual QA artifact 16450872285. Browser and disposable PostgreSQL gates passed; 23 GD-02 checks passed. Direct domain smoke unavailable; physical device, visual and learning gates remain open. Reconcile onto main 9339c56c5645b890de59450ff5b03e7e9b9a065a without changing tested app blobs. Online creator remains disabled.
A01 remains in progress until the remaining acceptance evidence is obtained; no dependent work falsely marked complete.


## DNA-01 — structural refinement
GP-04 production Pages run 48638543893 succeeded. Owner authorized product-tree-first refinement. 35 named views mapped; five existing tabs, four-tab candidate not accepted pending comparative tasks. New feature expansion paused. No app/data changes. See docs/studio/product-root-dna01.md and product-tree-dna01.json. Source inventory verified; Chromium baseline test prepared, human comparison pending.


## DNA-02 — entry clarity and baseline repair
DNA-01 CI 48641016574 failed at a hidden global nav control inside immersive World. Corrected test to use city exit. Candidate shortens setup presentation while preserving choices, selection and state, and adds three-viewport/three-path first-stroke browser test. Five-tab navigation unchanged. See docs/studio/entry-refinement-dna02.md. No production changes; CI and human evidence pending.


## DNA-04 — Learn hierarchy / main repository only (2026-12-11)
DNA-02 production Pages run 48649435858 succeeded. DNA-03 final isolated CI 48647051904 passed 36 scripted paths; four and five tabs tied on taps. Decision: keep five tabs, retain direct Play, do not ship trial. Owner delegated design and requested no separate beta updates. New work stays in main repository, isolated local-browser CI before merge; no separate Pages preview. Adult Learn prioritizes Foundation/next lesson; optional skill practice stays one tap away, with shorter labels, course map and original progress. Child unchanged. No new geometry, data or features. Human/stylus acceptance remains open.
