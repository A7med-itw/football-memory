# Football Memory · development status

Last reviewed 15 December 2026.

## Implemented

- The account page supports username registration, renaming, search and Google sign-in. Apple is implemented behind provider discovery and remains disabled.
- Public [GitHub repository](https://github.com/A7med-itw/football-memory), MIT code license, project specifications, strict TypeScript, React, Vite, Tailwind, local fonts and Arabic RTL and English LTR layouts.
- IndexedDB-backed guest study. Choice, written and reverse recall, progressive masking, visual hints, fact questions, mistake log, achievements, levels, XP, streaks and 60-second solo practice.
- Deterministic ts-fsrs scheduling at 90% retention, 15 new crests per day by default and independent per-device controls for new crests and due review rounds. Optional 20-question placement prioritizes misses locally. Mastery needs 30 days of stability plus unassisted writing and reverse recall on separate due days.
- 432 records including 80 European top-flight clubs and 352 Gulf clubs. 38 current crests and two historical Bayern variants with source links, checksums and licensing metadata. [Content register](THIRD_PARTY.md).
- Supabase migrations, Auth, explicit guest transfer, idempotent event batches and ordered synchronization. Friends, invitation links, server scoring, room membership, leaderboards, Realtime updates, inbox and optional Web Push. Competitive rounds quiz foundation years. Private rooms cap membership at four. Async rooms expire after 48 hours.
- Dashboard for admin claims, aggregate usage, public player moderation, club data and assignment of reviewed artwork. JSON and CSV round trips. Workbox offline caching.
- [GitHub Pages](https://a7med-itw.github.io/football-memory/) successfully deployed using GitHub Actions. The live Arabic training page, public assets and representative crest checksums were verified. The workflow builds and tests before deployment. [Live workflow status](https://github.com/A7med-itw/football-memory/actions).

## Cloud configuration

- Created a dedicated Football Memory project in Google Cloud on 15 December 2026. The Billing page confirmed no billing account is linked. The owner selected the current Google account for support. A web client for the Pages origin and the project callback is configured in Supabase Auth. A bilingual privacy notice is available from the home page and Google sign-in.
- Google Auth Platform shows External and In production. The only declared scopes are OpenID, email and profile. Verified the Google account chooser, its link to the [privacy notice](https://a7med-itw.github.io/football-memory/privacy.html) and the signed-in account on the deployed site with Google listed as a linked identity. Guest transfer remained optional.
- Created a Supabase Free project in Mumbai. Applied the four migrations and seeded the production tables. The live database returned 432 published clubs, 352 GCC clubs and 38 current images. Verified anonymous search is denied and authenticated registration is granted. RLS and explicit table grants are enabled.
- Set the Pages URL as the Auth site and allowed redirect. Configured public Supabase variables in GitHub Actions. A production build checks the anonymous catalogue against Git before deployment.

## Local checks

- 15 Vitest cases passed. They include PGlite execution of SQL migrations with simulated Supabase roles, tenant isolation, replay protection, room capacity, expiry and score checks, offline event retry, catalogue integrity, CSV and JSON and 5,000-review replay under two seconds.
- 18 Playwright cases passed in Chrome on 1360×880 and 375×812 viewports. They cover Arabic and English grading, offline reload and assets, hints, daily limits, stats persistence, placement, the Google and Apple PKCE redirects with intercepted authorization, six country filters, the offline privacy page, every current crest, private artwork and offline practice.
- Production build passed and the payload is below 2.5 MB. pnpm reported no known production dependency vulnerabilities. Deno type checking passed for the push function.

## Remaining and external dependencies

- Google shows the Supabase project hostname until brand verification completes. Brand verification is deferred. Google requested verification of the Pages home URL in Search Console, followed by a 24-hour wait before retrying the branding check. This is separate from the published sign-in flow.
- Email Auth is enabled with the Supabase team-only sender. Public delivery needs custom SMTP. Apple Developer returned Access Unavailable for Identifiers. Apple requires an enrolled developer or an authorized team member, a linked Services ID and a rotating signed secret. Provider and device push controls are hidden until configured. Web Push needs VAPID keys, Edge Function deployment and the webhook. See [setup instructions](README.md). Verify real email and Apple redirects, cross-device sync, Realtime rooms with separate accounts, administrator access and push delivery on supported devices. No production credentials are included.
- 394 clubs have no published image. Learners can add a private, device-only image per club. Unverified years, venues or competitions are omitted from training. The [season register](SEASON_SOURCES.md) describes directory coverage. Obtain and document rights before adding those images. Expand the historical catalogue with separately reviewed variants. Recheck dynamic league and stadium records each season. The current evidence comes from linked reference pages and does not constitute independent legal clearance.
- Test deployments under actual free-tier usage. Server grading validates each answer and deadline. It cannot prevent a person from looking up public facts elsewhere. Administrative writes currently require coordination if two editors work on one club.
