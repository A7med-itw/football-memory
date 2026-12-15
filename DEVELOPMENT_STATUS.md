# Football Memory · development status

Last reviewed 15 December 2026.

## Implemented

- The account page supports username registration, renaming, search and Google sign-in. Apple is implemented behind provider discovery and remains disabled.
- Public [GitHub repository](https://github.com/A7med-itw/football-memory), MIT code license, project specifications, strict TypeScript, React, Vite, Tailwind, local fonts and Arabic RTL and English LTR layouts.
- IndexedDB-backed guest study. Choice, written and reverse recall, progressive masking, visual hints, fact questions, mistake log, achievements, levels, XP, streaks and 60-second solo practice.
- Deterministic ts-fsrs scheduling at 90% retention, 15 new crests per day by default and independent per-device controls for new crests and due review rounds. Optional 20-question placement prioritizes misses locally. Mastery needs 30 days of stability plus unassisted writing and reverse recall on separate due days.
- 149 playable clubs with local current crests and two historical Bayern variants. The 80 European clubs and 69 Gulf clubs use 111 new [football-logos.cc](https://football-logos.cc/ar/) images and 38 existing current Commons images. [Content register](THIRD_PARTY.md). Removed device artwork uploads and isolated legacy storage. Drafts are excluded from study, browsing, exports and new matches.
- Supabase migrations, Auth, explicit guest transfer, idempotent event batches and ordered synchronization. Friends, invitation links, server scoring, room membership, leaderboards, Realtime updates, inbox and optional Web Push. Competitive rounds quiz foundation years. Private rooms cap membership at four. Async rooms expire after 48 hours.
- Dashboard for admin claims, aggregate usage, public player moderation, club data and reviewed artwork. JSON and CSV round trips. Workbox offline caching.
- [GitHub Pages](https://a7med-itw.github.io/football-memory/) successfully deployed using GitHub Actions. The live Arabic training page, public assets and representative crest checksums were verified. The workflow builds and tests before deployment. [Live workflow status](https://github.com/A7med-itw/football-memory/actions).

## Cloud configuration

- Created a dedicated Football Memory project in Google Cloud on 15 December 2026. The Billing page confirmed no billing account is linked. The owner selected the current Google account for support. A web client for the Pages origin and the project callback is configured in Supabase Auth. A bilingual privacy notice is available from the home page and Google sign-in.
- Google Auth Platform shows External and In production. The only declared scopes are OpenID, email and profile. Verified the Google account chooser, its link to the [privacy notice](https://a7med-itw.github.io/football-memory/privacy.html) and the signed-in account on the deployed site with Google listed as a linked identity. Guest transfer remained optional.
- Supabase Free in Mumbai. The initial deployment used four migrations. Applied migration five and the catalogue seed. Production confirmed 149 published clubs, 149 matching entries in the protected crest register, 111 new images and 283 unpublished Gulf drafts. RLS and explicit table grants are enabled.
- Set the Pages URL as the Auth site and allowed redirect. Configured public Supabase variables in GitHub Actions. A production build checks the anonymous catalogue against Git before deployment.

## Local checks

- 15 Vitest cases passed. They include PGlite execution of SQL migrations with simulated Supabase roles, tenant isolation, replay protection, room capacity, expiry and score checks, offline event retry, catalogue integrity, CSV and JSON and 5,000-review replay under two seconds.
- 18 Playwright cases passed in Chrome on 1360×880 and 375×812 viewports. They cover Arabic and English grading, offline reload and assets, hints, daily limits, stats persistence, placement, the Google and Apple PKCE redirects with intercepted authorization, Gulf country filters, the offline privacy page, every current crest, absence of image uploads and offline practice.
- The offline build is approximately 3.89 MB, including 2.61 MB of crests. The former 2.5 MB combined limit is replaced by 1.5 MB for the app and 2.8 MB for the full offline artwork collection.

## Remaining and external dependencies

- Google shows the Supabase project hostname until brand verification completes. Brand verification is deferred. Google requested verification of the Pages home URL in Search Console, followed by a 24-hour wait before retrying the branding check. This is separate from the published sign-in flow.
- Email Auth is enabled with the Supabase team-only sender. Public delivery needs custom SMTP. Apple Developer returned Access Unavailable for Identifiers. Apple requires an enrolled developer or an authorized team member, a linked Services ID and a rotating signed secret. Provider and device push controls are hidden until configured. Web Push needs VAPID keys, Edge Function deployment and the webhook. See [setup instructions](README.md). Verify real email and Apple redirects, cross-device sync, Realtime rooms with separate accounts, administrator access and push delivery on supported devices. No production credentials are included.
- [283 draft clubs](src/content/pending.json) still need reviewed crests. These include 144 Saudi, 51 Emirati, 47 Omani, 23 Bahraini and 18 Kuwaiti teams. The [Oman index](https://football-logos.cc/ar/oman/) only listed the national team at review time. Preserve the original IDs when adding artwork. Review historical variants separately and recheck leagues and venues each season.
- Test deployments under actual free-tier usage. Server grading validates each answer and deadline. It cannot prevent a person from looking up public facts elsewhere. Administrative writes currently require coordination if two editors work on one club.
