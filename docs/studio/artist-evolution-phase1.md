# Artist Evolution — phase 1 (review-only)
Base: main 6fb8943ba2f3c5f47d014bf5bcc069a50555dd0c.

## Reuse inventory
- V54 already derives five artist ranks from academy geometric best scores, foundation, arcade and redeemed city missions. Extend PS54 rather than create another XP ledger. Legacy XP/gems remain unchanged.
- Guided lessons already persist boolean completion in ps-proto-v1.done. Standalone Play levels 1–20 already save result records under ps-play-lN. Level 1 records stars/at; subsequent levels require completed=true. Only these recognized records count. Guided steps are self-reported; not an independent mastery certificate.
- ArtistAvatar and Artist Shop already implement appearance customization and gem purchases; artToolAvailable gates optional supplies, not a new inventory. Existing wardrobe remains open.
- Academy skill map (V53/GD02) already recommends practice; city gates remain qualified skill count (60% best, recorded attempt), Gardens first, Quarter second. Do not replace those gates with raw XP.

## Phase 1 rules
- +20 Artist XP for each unique known guided completion. Road, kroad and Play level 1 share one award. Other standalone exercises are distinct activities. Course-specific preview-only storage is intentionally excluded.
- Derive on demand from existing evidence, including historical progress; no migration, no new storage, no changes to gem costs, Pro access, avatar options, drawings or existing city gates. Replays and reopen/reload cannot add extra XP. Existing ranks retain thresholds 0/100/250/450/700.
- The profile shows total, next rank, lessons, kit availability, next district and skill-map link. Arcade gives lesson XP and next level. Standard completion has persistent receipt plus reward toast.
- XP does not prove mastery; qualification comes from existing guided geometry record. Local storage is not tamper-proof and is not a server ledger.
- Phase 2 proposal: review earned cosmetic rank rewards, then actual unlockable tool milestones and more worlds without blocking core education or charging existing users for previously free appearance options. Do not implement until reviewed.
- Test: legacy regression + dedicated phase-1 unit tests; add Chromium smoke workflow for three viewport sizes (sample records and standard lesson completion action). Physical devices and human retention testing remain outstanding.
- No production deployment, no merge. Rollback: close review PR/remove review branch. 
