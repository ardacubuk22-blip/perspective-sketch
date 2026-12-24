# Artist Life — consolidation, not another city

## Existing functionality audited (23–24 Dec 2026)
- Canonical City: surface city, real building plots, profile/studio (ps-city-artist-v1), gallery, cloud studio account, visits/reporting, four museums, bus, walking figures, existing chat.
- Living City: Passport missions/XP, sketchbook, four fictional clients and commission credits, ambience and weather. Latest main adds the Lost Letters mission (seven letters), narrative rooms and improved city audio; retain all of these.
- Legacy/staged work: V54 learning rank/avatar and the old artist journey; chatgpt-artist-life-world already has an offline exhibition draft for older World, V59 artist network and V63 exhibition staging already cover public creator workflows. Do not create a second city, account, portfolio, points system or exhibition backend. The beta repository is currently focused on learning verification.
- Product architecture: Learn, Studio, Library, City. Keep old archived routes intact; don't reintroduce them as extra doors.

## This increment
- My studio is reachable directly from the existing Passport, including on lightweight devices and before a plot has been built.
- Use the existing profile and studio editor, with the same eight-work cap. From Sketchbook, transfer a selected PNG as a JPEG draft to the existing portfolio. Commission names are saved as sketch titles; old entries default to Urban sketch. Existing name, craft, bio, prior works and source sketch stay unchanged until explicit Save. No duplicate JPEG; at capacity, reject rather than replace. Reject an unreadable or concurrently modified profile.
- Gallery already reads the same profile: after Save, View in gallery leads to the existing Vanishing Point Gallery on WebGL devices. The artist may also use the existing building placement flow. Lightweight devices keep the studio/portfolio even when the 3D gallery is unavailable.
- Passport Studio is local-only; no auto-publication, account creation, payment, migration or new storage key. Existing building-studio sharing and moderation controls are untouched. Existing educational XP and City XP remain their distinct existing measures; no third ranking is added.

## Next
- Verify and unify the archived private exhibition and learning avatar only after confirming the canonical flow and youth/adult distinction. Social and public exhibition staging require separate permissions and actual role tests; do not ship staging code by accident.

### Existing artist identity
- The Passport shows the existing anonymous city persona, current commission credits and the count of private local studio works. The wardrobe edits the original `ps-city-me-v1` fields; the anonymous name, XP, sketchbook and studio identity are not replaced.
- Save is explicit; Cancel keeps the original. Valid fields in older personas are preserved when missing/invalid fields are repaired. A new appearance refreshes the existing local figure in the city when safe, or is saved for the next visit. Existing peer presence messages reuse the same appearance fields; already-connected peers may not reflect the update until they encounter the character again.
- Appearance and portfolio remain device-local. No new account, public publication, credits, or gallery. Existing older prototype avatar records are not migrated.
- Regression coverage: identity core, phone and desktop no-WebGL workflow, and real WebGL avatar-to-studio-to-gallery flow.

### Curated exhibition and moderated community bridge
- Main's existing new artist templates, wanderer, shadows and creative-world changes are retained in the preview merge.
- Curate saved portfolio works in any selection order with a private title; preview the selected works in the same Vanishing Point Gallery (or the existing studio's lightweight viewer). The plan is transient; no duplicate images, new permanent storage, new gallery, new XP or currency. Existing gallery mission credits remain unchanged.
- The studio and gallery route to the existing adult Artist Network. Its Share form now reads the canonical local studio alongside the existing street-study and file choices. No upload occurs until a member signs in, selects a work, consents and explicitly submits. The existing submit/review/feed endpoint is unchanged; only one resized copy is submitted; private profile and original remain untouched.
- No production database or moderation settings changed. Real public events, booking, attendance tracking, public exhibition metadata, rewards and public counts are not implemented; production moderation and age assurance must be verified before release. No fabricated visitors. The existing community flow is tested with mocked responses only.
