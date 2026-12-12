# Perspective World — v0.15 product architecture decision
Date: 2026-12-12. Owner: Arda. Status: proposed product architecture, not implemented or released.

## Problem and evidence
Founder reports lack of a visible overarching purpose, connected mission chain, cohesive visual identity, and enjoyment; visitors perceive an informational education website. This is qualitative feedback, not measured retention. Production main at 0b289e5 still defaults to learn/setup, while car-mission is a standalone published preview. Earlier game-entry branches are not merged into main. Do not conflate standalone feature delivery with a game loop.

## North star
Draw. Play. Create your world. Player builds a personal artist district through learning and creative work. Every required mission has a clear purpose, a tangible world change, visible completion and one obvious next action. Free studio remains available and artistic style is never penalized. No mandatory timer, streak pressure, or competitive rank.

## First playable chapter (proposed)
| ID | Mission | Skill | World reward | Existing building blocks |
|---|---|---|---|---|
| road | The First Line | horizon and depth | road segment | foundation guided steps |
| house | The Architect | volumes and perspective | house | box/room lesson |
| car | Design Garage | wheels, silhouette, proportion | concept car | car-mission preview |
| atelier | Artist Atelier | light, color and materials | personal workshop | Studio development branches, integration pending |
| gallery | The Art District | independent creative work | gallery | existing gallery, integration pending |

Rewards are initially stylized game assets, not claims of reconstruction from user ink. Preserve actual user drawings independently. Chapter completion means all required missions completed; guided mastery not equivalent to artistic mastery. Optional free creation, replay and challenge routes never block the main chain.

## Core loop and progression contract
Enter world -> see one current mission -> short visual demo -> act -> clear supportive feedback -> world reward -> next mission. First-time users can act without creating an account or selecting several settings; child route remains intentional and separate. Returning users resume current mission. World map shows completed/current/locked stages, explains prerequisites, and permits replay without loss. Completion events must come from validated exercise outcomes, be idempotent and survive reload. No automatic migration or deletion of existing progress. New local world state is versioned and separate; integration adapters for existing modules and explicit recovery tested. Never fabricate completion by linking to a page or clicking an unrelated button.

## Visual language (provisional, subject to screenshots and human testing)
Graphite #202D32, paper #F4F4F0, warm accent #DDBB78, growth #76A88B, warning #C67E58. Keep original typography, illustrations and calm artist identity; accent reserved for active action, success not communicated by color alone. One visible primary action, consistent map/studio overlay, mobile thumb reach, tablet/desktop canvas-first. Tools revealed by context, advanced controls collapsible. Reduced motion and keyboard support. Use original art, not copied competitor graphics.

## Implementation sequence
1. Freeze new unrelated tools. Build one world-map shell and a pure mission registry/state engine, no existing data changes.
2. Wire first two existing guided learning outcomes into the map; tangible reward and next-action transitions.
3. Integrate garage and studio through validated completion adapters and return-to-world; preserve actual sketches; no false rewards.
4. Integrate gallery; unify UI tokens across the whole playable slice. Verify image quality on real browser screenshots.
5. Observe consenting users on mobile/tablet/desktop including Safari; then decide production rollout. Keep standalone preview and legacy tools accessible.

## Acceptance gates
One clear purpose understood within five seconds (human test); first drawing within 30 seconds (target, not measurement); complete first reward and reach second mission without help; refresh/resume and repeated completion do not duplicate rewards; no dead ends, no overflow, accessible control labels, fallback WebGL and existing drawings preserved. Suggested pilot thresholds: 80% first mission completion and 60% second mission entry among consenting testers, report sample size and raw counts. Verify Chromium/WebKit browser screenshots plus actual device Safari/Android and performance. VQS 1.0 still applies. No global superiority or retention claim without evidence.

## Release policy
Review branch -> tested vertical slice -> beta preview -> owner review -> production only after release gates. Current work is a decision record only; no application change or publication.


## Owner delegation and delivery contract — 2026-12-12
Owner requests an end-to-end, independently managed overhaul rather than approval of each routine step. This is authorization to implement, test, revise and make ordinary reversible design decisions on the development branch, not to bypass app permissions, spend money, delete user data, enable real payments or publish unverified changes. Keep a single release target: v1.0 Playable World, initially a cohesive five-mission first chapter, with an integrated world map, contextual studio, local reward/progression, and gallery of actual player work. Defer real social accounts, commerce, generative AI and open-ended multiplayer to later separately scoped releases unless already safely implemented and verified. 

Execution: audit current main and development branch; inventory actual working modules; build a single playable vertical slice; integrate validated mission outcomes; unify UI tokens, navigation and responsive layout; run native and Chromium/WebKit regression suites, security/data preservation checks, real screenshot review; fix failed gates and repeat; publish isolated beta candidate for owner acceptance; provide final link, exact commits, CI evidence, known limitations and rollback instructions. Preserve legacy routes and saved artwork. No fake completion or fabricated human test data. Physical-device/user testing remains a named gate, not something CI can substitute for. Record checkpoint commits and remaining blockers in STUDIO_ROOM.md so a subsequent task can resume without repeating work. Routine design decisions do not require owner approval. Escalate only genuine blockers, sensitive permissions, paid services, irreversible actions or production rollout requiring acceptance. Do not claim the whole game is finished if any required gate remains unmet. A chat reply is not an ongoing autonomous execution process; use an appropriate coding-task environment for longer work.
