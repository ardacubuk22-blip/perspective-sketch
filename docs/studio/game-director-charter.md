# Perspective Studio — Game Director charter (GD-01)
Date: 2026-12-10. Owner: Arda, founder and creative director. Working proposal subject to owner review. This is a studio operating document, not an assertion that a staffed company exists or a worldwide rank has been reached.

## Product vision and identity
A calm, original art-learning game that turns observing perspective into a repeatable creative skill, and gives adults a path to exhibit and eventually sell original art. Browser-first, English interface, adult and child experiences separate. Primary player: beginner artist; secondary: practicing artist and educator. Not a generic city builder or social network; the artistic skill is the progression.
Pillars: visual-first, learn by doing, geometric accuracy, artistic agency, safe creator ecosystem. Retain Dilara mentor, original Graphite & Lime direction, distinct child mode, living artist city, music controls, local artworks, photo-guide evidence and tentative markers. Do not present scripted mentor as a therapist.
Core loop: observe -> predict horizon / VP -> draw -> receive geometric feedback -> correct -> complete mission -> earn skill progress -> unlock meaningful studio/city activity -> create original work -> reflect. Optional creator track: private artwork -> explicit review -> moderated exhibition -> adult community -> approved commerce. No purchase required for core learning. XP is not money.

## Studio operating principles: three reference companies, not a ranking
- Nintendo: product craft and feedback on how users understand and interact. Nintendo Labo consumer-test interview https://www.nintendo.com/au/news-and-articles/nintendo-labo-developer-interview-part-1-the-concept/ ; NST team review https://careers.nintendo.com/studios/nintendo-software-technology/ . Apply: prototype immediate readable visual task and watch first-session behavior.
- Supercell: small autonomous teams with high quality threshold; https://supercell.com/en/about-us/ and https://supercell.com/en/careers/why-you-might-love-it-here/ . Apply: each feature has named role, narrow scope, evidence, and stop/pivot criterion.
- Riot Games: playtest early with actual players and revise from findings; https://www.riotgames.com/en/playtest and https://www.riotgames.com/en/r-and-d-office/prototype-building-a-games-substance . Apply: test clarity, learning, satisfaction and difficulty, not only code.
Separate feature benchmark: research 3 directly comparable products before each module; no implied equivalence to corporate revenue/rank.

## Current verified baseline
V64 merged to main 59a60bfbcd4ae7a1576a3e79bc865f56211199cb; V64 beta run 48620371876 succeeded. V63 production run 48620188049 succeeded. V64 main deployment must be verified separately. V60 canvas browser tests cover portrait, landscape and desktop. V61-V64 mocked-browser and staged SQL tests cover specific creator workflows; no real email signup, password reset, public media, payments or physical-device global ranking proven. Production creator configuration remains disabled. Staging security advisor exposed-definer category 16 -> 0, with informational RPC-only findings; production database audit still open. These supersede dated historical statements in PROJECT_MASTER, which remain as historical evidence.

## Ten director deliverables / decisions
1. Vision and audience: above; core learning prioritized over monetization.
2. Experience pillars: calm visual learning, accuracy, creativity, safety, accessibility.
3. Core loop and separate optional adult creator loop.
4. Reference-company operating practices and per-feature benchmark rule.
5. Priorities: P0 preserve progress, accurate drawing, security; P1 onboarding, learning, physical device and moderation; P2 academy, public community after auth; P3 marketplace only after legal and payment readiness.
6. Functional role map and accountable release authority below.
7. Acceptance metrics, measurement definitions, and gates below.
8. Risk register and stop-ship rules.
9. Playtest protocol and baseline evidence register.
10. Role-by-role handoff and change process.

## Role handoff sequence
Roles are responsibilities, not claims of hired staff. Arda approves creative direction and release intent. Technical/QA results are independently recorded; assistant can draft, implement and run supported tools, not replace independent human review.
01 Game Director: charter, prioritization and decision record (this document).
02 Creative Director: art bible, colors, typography, references, composition, motion, approved assets and usage rights.
03 Game Designer: GDD, verbs, mechanics, feedback, reward rules, difficulty progression and anti-pressure constraints.
04 Game Producer: dependency map, scoped cycles, milestones, effort estimates only with team capacity, risks, release checklist.
05 Level Designer: curriculum world map, exercises and unlocks, tutorial flow, measurable mastery.
06 Concept Artist: original city/room/prop sketch briefs and reference attribution.
07 Character Artist: Dilara design sheet, expressions, consent and adult/child avatars.
08 Environment Artist: city landmarks, spatial hierarchy, lighting and navigation.
09 3D Artist/Animator: geometry budget, rigs/animation, device fallback.
10 UI/UX Designer: task flows, canvas focus, prototypes, accessibility.
11 VFX Artist: purposeful feedback, reduced motion, performance budget.
12 Lead Developer: modular architecture, dependency policy, review.
13 Gameplay Programmer: deterministic logic, state and regression tests.
14 Graphics Programmer: renderer, touch/stylus, frame-time and memory.
15 AI Programmer: evidence-based photo analysis, uncertainty, evaluation set; no unvalidated AI claims.
16 Backend Developer: verified account/session, moderated API and error handling.
17 Database Engineer: roles, data ownership, migration/rollback, retention.
18 Physics Programmer: only where simulation genuinely supports learning.
19 Security Engineer: threat model, abuse, authorization, secrets and stop-ship.
20 DevOps Engineer: pinned build, isolated QA, deployment evidence and rollback.
21 Sound Designer: audio cues, levels, mute and reduced distraction.
22 Music Composer: original/licensed ambient loops and credits.
23 Narrative Designer: artist journey, meaningful mentor scripts, respectful child content.
24 Game Economist: XP unlocks separate from real currency, fair progression.
25 QA Tester: reproducible cases, accessibility, browser/physical-device and regression.
26 Data Analyst: privacy-preserving metric definitions and playtest interpretation.
27 Monetization Designer: optional premium value, transparent prices/refunds, no dark patterns.
28 Community Manager: moderation, reporting, appeal, safety and support.
29 Marketing Specialist: accurate claims, onboarding and audience feedback.
For each role: read current baseline; reference three products/standards; identify gaps; create deliverables in English repo; implement up to ten scoped improvements; test; record real results and open items; get independent visual/device review where needed. Roles overlap and require parallel collaboration; sequence is review order, not a waterfall. No feature can bypass security/QA because its role is later.

## Director quality scorecard (targets, not results)
- First action: >=90% of adult test participants start drawing or first challenge without assistance in <=60 seconds (n>=20, report denominator).
- First task: >=80% complete one exercise without assistance in <=5 minutes; define correct task completion per lesson.
- Learning: >=75% improve on a comparable unassisted post-task after guided practice; blind scoring rubric, avoid reusing identical questions.
- Usability/visual/art/accuracy/completeness: target 9/10, anchored rubric 0 broken, 5 usable with issues, 8 polished minor issues, 10 exemplary; independent ratings, same tasks across references.
- Performance: physical low-spec Android sustained >=30 FPS while interacting, report model and p95 frame time; Web Vitals p75 LCP <=2.5s, INP <=200ms, CLS <=0.1; no fake metrics. Accessibility target WCAG 2.2 AA; keyboard alternatives, readable focus and 44px primary targets where feasible.
- Safety: zero known critical/high authorization issues, unintended disclosure, lost progress or broken core workflows; no unresolved severe regression. Human approval for moderation and legal/payment launch. No claim of top-three unless independent relevant comparison with transparent sample, criteria and date supports it.

## Playtest and risks
20–50 consenting adults recruited voluntarily, no unnecessary personal data, anonymized task records. Tasks: find first exercise; find VP and correct error; save/reopen drawing; change music/mute; reach Dilara and city; find gallery; on staging only exercise mock/private account actions. Observe completion, errors, timing, device, qualitative feedback and post-test skill transfer. Child testing separately with appropriate permission and safeguarding. No analytics deployment in this charter.
Risks: large inline app, unmeasured low-device speed, real login and recovery untested, no operational moderation, production legacy RPC warnings, commerce jurisdiction/KYC/refunds unresolved, media rights, visual scope creep. Stop release for data loss, unauthorized access, broken drawing, critical device regression, or unlicensed assets. Use reviewed branch, pinned beta, CI logs, owner approval, verified Pages run; no claim that a deployment equals validated UX. Rollback to last reviewed commit via reviewed revert, preserve data/schema compatibility.

## Next role
Creative Director (CD-01) produces art bible and visual audit of existing app, then Game Designer prepares full GDD and mastery map. V65 academy is queued behind real account and moderation readiness, not canceled.
