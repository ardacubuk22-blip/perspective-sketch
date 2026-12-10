# DNA-01 — Product root audit
Baseline aa2c067a743980f7d389e61ee07cccc965e6848f; production Pages run 48638543893 succeeded. Source audit, not independent domain or device acceptance.

## Mission
Learn spatial drawing, create original art, apply skills in an artist world, optionally exhibit. Education first. Preserve independent child experience.

## Observed structure
Five current tabs: Learn, Play, World, Create, Profile. Dispatcher has 34 explicit branches plus Profile fallback (35 named views). The existing adult Create uses PS53.library and V60, not legacy createTools markup. World and Art Shop are duplicated shortcuts in Play and Create. Learn exposes Foundation and Academy. Shortcuts may be useful; duplication alone is not proof of harm. The route map is ownership, not an exhaustive interaction graph.

## Candidate (not accepted)
Learn (lessons, practice, games); Create (drawing, photo guide, 3D, projects); World (city, Dilara, rooms, galleries, virtual supplies); Profile (progress, portfolio, settings, safe accounts). Preserve all route IDs and child access. No deletion. Compare four tabs against current five before changing visible navigation. Defer new social/commercial features and decorative expansion.

## References reviewed 2026-12-10
Duolingo https://blog.duolingo.com/new-duolingo-home-screen-design/ — clear learning path, integrated review. Procreate https://help.procreate.com/procreate/handbook/interface-gestures/interface and https://help.procreate.com/procreate/handbook/gallery — canvas-first and organized artwork. Drawabox https://drawabox.com/r/artfundamentals/post/l22fts — ordered practice, feedback and separate free drawing. Documentation comparisons only; no hands-on ranking.

## Acceptance
Measure current and candidate on same tasks: start a lesson, find a game, open saved art, enter city, find Dilara, locate settings. Count visible words, actions, taps, wrong turns, completion and time. Test adult and child separately; desktop, portrait, landscape, physical stylus. Require improvement without lost access, geometry or data. No score or rank without evidence; security and accessibility remain independent gates. No production UI changes in DNA-01.


## DNA-02 — entry clarity and baseline repair
DNA-01 CI 48641016574 failed at a hidden global nav control inside immersive World. Corrected test to use city exit. Candidate shortens setup presentation while preserving choices, selection and state, and adds three-viewport/three-path first-stroke browser test. Five-tab navigation unchanged. See docs/studio/entry-refinement-dna02.md. No production changes; CI and human evidence pending.


## DNA-03 — isolated root trial
DNA-02 beta 48642264922 passed (15 root, 9 first-stroke combinations). DNA-03 adds opt-in adult four-tab beta experiment only; default five tabs and child experience retained. Six task paths in both variants across three viewports prepared. Human comparison and CI pending; no production change. See docs/studio/navigation-trial-dna03.md.
