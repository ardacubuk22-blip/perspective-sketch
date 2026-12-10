# DNA-02 — Entry clarity and navigation baseline repair
2026-12-10. Based on DNA-01. Previous CI 48641016574 failed because the test attempted a hidden global Create tab while in immersive city. This is expected UI behavior, not proof of a broken tab. Test now uses visible city Back to Arcade control before continuing. Do not force clicks or bypass navigation.

## Scope and decisions
IMPROVE: adult/child entry title communicates perspective; brand uses full product name; concise labels/subtitles retain age and meaning; remove duplicated visible step number (accessible progressbar retained); hide redundant tagline; preserve all three choices on each of three steps, explicit confirmation/back, existing art and state. No geometry, data, audio, city, paywall or backend changes. Navigation remains five tabs; four-tab alternative not adopted without comparison.

## Reference review
Duolingo https://blog.duolingo.com/new-duolingo-home-screen-design/ — explicit learning sequence. Procreate https://help.procreate.com/procreate/handbook/interface-gestures/interface — artwork-first minimal UI. Drawabox https://drawabox.com/r/artfundamentals/post/al1hvf — foundational practice and critique. Documentation comparison, no competitor usability measurements.

## Verification
Run repaired root baseline in three viewports and DNA-02 onboarding browser matrix for Kids, Learn and Explore, with actual pointer stroke in Foundation. Record word/action counts and screenshots. No claim of reduced taps (still six selection/continue clicks), increased learning or 90/100 before user testing. Physical stylus and comparative four-versus-five-tab testing remain pending. Production remains GP-04 until candidate approved and validated.
