# Football Memory

تدرّب على تمييز شعارات الأندية، واكتب أسماءها بالعربية أو الإنجليزية. يعمل التدريب المحلي بعد أول تحميل حتى مع انقطاع الشبكة.

[Open Football Memory](https://a7med-itw.github.io/football-memory/) · [Development status](DEVELOPMENT_STATUS.md) · [Content register](THIRD_PARTY.md)

All 149 playable clubs have an offline crest. The [season register](SEASON_SOURCES.md) covers 80 European top-flight clubs and 352 Gulf clubs. The published Gulf set has 30 Saudi, 20 Qatari, 17 Emirati, one Bahraini and one Kuwaiti club. Another [283 draft records](src/content/pending.json), including the 47 Omani clubs, await artwork. Two historical Bayern variants unlock after mastery.

Crest sources include [football-logos.cc](https://football-logos.cc/ar/) and [Wikimedia Commons](https://commons.wikimedia.org/). Credit to football-logos.cc is required for its images. This is an independent, non-commercial fan project. All marks belong to their owners and are excluded from the [MIT code license](LICENSE). See [third-party terms](THIRD_PARTY.md) before reusing any material.

## Practice

Choose a name, type it, or match a name to a crest. Keys 1–4 select answers. Press Enter to advance. Facts have separate review schedules. A 20-question placement run prioritizes missed clubs on this device. Placement and solo speed drills do not grant XP or competitive points.

FSRS targets 90% recall. Under New today, select Adjust crest counts. New crests default to 15 per day. Set this to 0 for reviews only. Set due reviews per round to any number from 1 to 999, or 0 to continue through all due reviews. Starting another round preserves scheduled dates. Preferences are local to this account and device.

Use the Clubs filters to browse the catalogue by region or country. Open a club to see its sources. The game uses only reviewed, bundled artwork.

Mastery requires 30 days of stability plus unhinted typed and reverse recall on separate scheduled days. Practice in both modes to unlock history. An incorrect response resets independent evidence. Clearing site storage removes unsynced work.

## Local development

Use Node 24 and pnpm 11.25.0. Run these commands from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Visit [the local Vite app](http://localhost:5173/football-memory/). Guest mode needs no environment variables. The service worker runs on production previews and secure deployments.

```sh
pnpm test
pnpm build
node scripts/budget.mjs
pnpm exec playwright install chromium
pnpm e2e
pnpm audit --prod
pnpm dlx deno@2.9.9 check --no-lock --node-modules-dir=none supabase/functions/push/index.ts
```

With Chrome already installed, LOCAL_CHROME=1 pnpm e2e uses it directly. See [test coverage](TEST_PLAN.md) and [architecture](ARCHITECTURE.md).

## Production sign-in

The [Supabase provider settings](https://supabase.com/dashboard/project/fkxikgihmcgnqjvqrnws/auth/providers) require credentials created in the project owner’s developer accounts. Use the return URL `https://fkxikgihmcgnqjvqrnws.supabase.co/auth/v1/callback` for both providers. Auth redirects back to `https://a7med-itw.github.io/football-memory/`.

- In [Google Auth Platform](https://console.cloud.google.com/auth/clients), configure the audience and OAuth branding. Create a Web application client. Add the callback as an authorized redirect URI. Configure the ID and secret in Supabase and enable Google. In testing mode add permitted testers before testing.
- In [Apple Developer](https://developer.apple.com/account/resources/identifiers/list), associate a Services ID with a primary App ID enabled for Sign in with Apple. Configure the Supabase hostname and return URL for web authentication. Generate the signed client secret using a Sign in with Apple key in a trusted environment. Configure the Services ID and secret in Supabase and renew the secret before it expires, at least every six months. Keep the signing key private.
- Keep provider secrets out of Pages, Git, logs and chat. Test sign-in on the production origin, confirm the account and username form open, then verify friend search and sign-out with separate accounts.

## Supabase setup

1. Create or select a free Supabase project. From a trusted workstation link the Supabase CLI and run `supabase db push`, or apply the SQL migrations in filename order in the SQL editor. Run `node scripts/seed.mjs` and execute the resulting SQL as database owner before deploying each catalogue revision. This synchronizes the reviewed artwork register and publication status, retains existing fact edits and keeps drafts and retired IDs out of new matches. Reviews survive publication changes.
2. Enable email magic links and configure [Google](https://supabase.com/docs/guides/auth/social-login/auth-google) and [Apple](https://supabase.com/docs/guides/auth/social-login/auth-apple) under Auth → Sign In / Providers. The sign-in page reads enabled providers from the public Supabase Auth settings endpoint when opened. No rebuild is required after enabling a provider. Supabase's [default SMTP service](https://supabase.com/docs/guides/auth/auth-smtp) restricts delivery to the project team. Configure custom SMTP and test a real delivery before setting VITE_PUBLIC_EMAIL_ENABLED=true to remove the team-only notice. Register the Supabase callback shown by the provider screen in Google Cloud. Store the OAuth secret only in Auth. Allow the local Vite URL and the exact Pages URL above as redirects, including the trailing slash. PKCE email links must open in the initiating browser.
3. Copy .env.example to .env.local. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY. Only public configuration belongs here. Sign in, transfer any guest history from Account, then choose or edit your username under Account. Use 3–24 Latin letters, digits or underscores. Friends can search by at least two leading characters, or use the invitation code or link. The service retries pending events after reconnection.
4. Grant the first administrator an app_metadata role of admin using the Auth Admin API in a trusted environment. Refresh the session to expose Admin in Account. Do not set privileges in user_metadata. The dashboard manages public player profiles, competition suspension and aggregate statistics.
5. Verify two different accounts can exchange a friend invitation and play a match. Timed matches use server time. Private rooms require the host to start with 2–4 players. League Battle draws from the selected league. Async opponents must be friends. Only competitive points affect the leaderboards.

See [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) and [security notes](SECURITY.md).

## Notifications

In-app notifications use the database and Realtime. For optional push, generate a VAPID pair privately. Set VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and an independent random PUSH_WEBHOOK_SECRET of at least 32 characters in Edge Function secrets. Deploy with `supabase functions deploy push`. JWT validation is disabled solely for this webhook. Configure a [database webhook](https://supabase.com/docs/guides/database/webhooks) on INSERT into public.notifications to POST the default payload to the push function with the matching x-push-secret header.

Set VITE_VAPID_PUBLIC_KEY in the frontend environment. Test opt-in and opt-out from Account in the production app. Only configured HTTPS push services receive messages. Delivery is best effort. The inbox remains authoritative. Monitor database, Realtime and Edge quotas before increasing activity. The app requires no paid API or scheduled worker.

## Content maintenance

Review [the content policy](CONTENT_POLICY.md). Keep clubs awaiting artwork in src/content/pending.json. To promote a club, move its record to src/content/clubs.json with the reviewed current image first. Add the local file to public/crests, its source URL, era, usage classification and shipped SHA-1. Update coverage tests, inspect the image and run the catalogue suite. Apply the seed before release. Admin CSV and JSON support edits to facts and sources within the Git-reviewed crest set. Published database facts override bundled facts after refresh. Coordinate concurrent edits as the last admin save wins.

## Pages

In Settings → Pages select GitHub Actions. Set the optional public VITE variables as repository Actions variables, then rerun the workflow. With no project variables the public build runs in guest mode. Pushes to main test and publish dist. Pull requests only run verification. See [Pages workflow documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
