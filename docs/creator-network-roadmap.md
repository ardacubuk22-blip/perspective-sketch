# Creator Network roadmap — owner direction, 2026-12-10
Goal: Perspective Sketch evolves into an art-learning game, real artist community, course platform and marketplace. Keep game-first visual UX, drawing accuracy, Dilara, existing local drafts and distinct children's experience.

## Reference products (feature research, not ranking)
- Behance: profiles, portfolio, freelance discovery and asset sales — https://www.behance.net/updates/get-hired-on-behance ; https://help.behance.net/hc/en-us/articles/10768784072731-FAQ-How-do-I-sell-an-asset-on-Behance
- Domestika: creator teaching and course communities — https://www.domestika.org/en/teachers ; https://support.domestika.org/hc/en-us/articles/360003052778-About-Domestika-s-courses
- Instagram: creator content, stories, partnerships — https://about.fb.com/news/2023/11/giving-creators-more-ways-to-earn-money-on-facebook-and-instagram/

## Ten development stages, in dependency order
1. Real accounts: verified email, session lifecycle, sign-in/out, recovery, delete/export account, optional MFA; distinct adult/child permissions. Real photographs optional, not biometric identity verification. Unique handles. No passwords in application tables or local drafts.
2. Public artist profile: optional portrait, bio, specialties, country optional, portfolio, privacy controls, follow counts; explicit publication. Real user, not necessarily legal name in public.
3. Private/public artwork storage: ownership, original image access control, signed URLs, metadata stripping, limits, consent, moderation, public/private visibility. Preserve local drawings and offer explicit migration.
4. Community feed: posts, follows, comments, reactions, report/block; rate limits, moderation and appeal. No social contact/discovery for children by default.
5. Stories: image/video, 24-hour visibility, public/follower scope, expiry server-side and lifecycle cleanup, report/block; opt-in private archive; no promise of deletion from screenshots.
6. Teacher workspace: verified adult instructor application, lessons, course drafts, recorded courses and scheduling live classes; accessible media, captions, time zones, attendance, review.
7. Art marketplace: originals/digital products, price/currency, inventory, delivery, licensing, rights, refunds/disputes, seller onboarding; no fake orders or balances.
8. Payments: select supported payment provider by seller/buyer countries and business eligibility, connected seller onboarding/KYC, signed webhooks/idempotency, server-authoritative order ledger, refund and payout tests; real money separate from gems/XP. No live money until test and legal readiness.
9. Artist promotion: optional paid sponsored listings/class ads clearly labeled, moderation and spending controls; no targeting children or sensitive attributes. Separate organic discovery from paid promotion.
10. Creator dashboard: class enrollment, orders, revenue net of fees, conversion, payouts, reporting, analytics privacy; end-to-end testing, access isolation and physical-device review.

## Release sequence
A: test Supabase project, auth/profile schema and RLS with owner/other user/anonymous/adult/child tests. Do not deploy schema to production before validation.
B: private artwork and moderated public profile, then feed/stories.
C: instructor tools, catalog and booking.
D: sandbox commerce, refund and payout tests, then approved real transactions.
Existing V49 public pilot remains disabled pending test evidence. V52 is a standalone gallery demo. No claimed live accounts, monetization or new features in this roadmap-only commit.
Pricing, fees, provider and jurisdictions are intentionally undecided. Core learning remains useful without commercial participation.