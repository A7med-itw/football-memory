# Football Memory

تدرّب على تمييز شعارات الأندية، واكتب أسماءها بالعربية أو الإنجليزية. يعمل التدريب المحلي بعد أول تحميل حتى مع انقطاع الشبكة.

[Open Football Memory](https://a7med-itw.github.io/football-memory/) · [Development status](DEVELOPMENT_STATUS.md) · [Content register](THIRD_PARTY.md)

The catalogue includes 80 European and 20 Gulf clubs. Fact practice covers all 100. Crest practice uses 28 current images with provenance and two historic Bayern Munich variants. Club marks are excluded from the [MIT code license](LICENSE).

## Practice

Choose a name, type it, or match a name to a crest. Keys 1–4 select answers. Press Enter to advance. Facts have separate review schedules. A 20-question placement run prioritizes missed clubs on this device. Placement and solo speed drills do not grant XP or competitive points.

FSRS targets 90% recall with up to 15 new crests daily. Mastery requires 30 days of stability plus unhinted typed and reverse recall on separate scheduled days. Practice in both modes to unlock history. An incorrect response resets independent evidence. Clearing site storage removes unsynced work.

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

## Supabase setup

1. Create or select a free Supabase project. From a trusted workstation link the Supabase CLI and run `supabase db push`, or apply the three SQL migrations in filename order in the SQL editor. Generate the initial catalogue with `node scripts/seed.mjs` and execute its SQL once as the database owner. The insert preserves existing overrides. Match creation requires these published club facts.
2. Enable email magic links and Google in Auth. Set VITE_GOOGLE_AUTH_ENABLED=true only after configuring OAuth. Supabase's [default SMTP service](https://supabase.com/docs/guides/auth/auth-smtp) restricts delivery to the project team. Configure custom SMTP and test a real delivery before setting VITE_PUBLIC_EMAIL_ENABLED=true to remove the team-only notice. Register the Supabase callback shown by the provider screen in Google Cloud. Store the OAuth secret only in Auth. Allow the local Vite URL and the exact Pages URL above as redirects, including the trailing slash. PKCE email links must open in the initiating browser.
3. Copy .env.example to .env.local. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY. Only public configuration belongs here. Sign in, transfer any guest history from Account, then choose a public username in Arena. The service retries pending events after reconnection.
4. Grant the first administrator an app_metadata role of admin using the Auth Admin API in a trusted environment. Refresh the session to expose Admin in Account. Do not set privileges in user_metadata. The dashboard manages public player profiles, competition suspension and aggregate statistics.
5. Verify two different accounts can exchange a friend invitation and play a match. Timed matches use server time. Private rooms require the host to start with 2–4 players. League Battle draws from the selected league. Async opponents must be friends. Only competitive points affect the leaderboards.

See [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) and [security notes](SECURITY.md).

## Notifications

In-app notifications use the database and Realtime. For optional push, generate a VAPID pair privately. Set VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and an independent random PUSH_WEBHOOK_SECRET of at least 32 characters in Edge Function secrets. Deploy with `supabase functions deploy push`. JWT validation is disabled solely for this webhook. Configure a [database webhook](https://supabase.com/docs/guides/database/webhooks) on INSERT into public.notifications to POST the default payload to the push function with the matching x-push-secret header.

Set VITE_VAPID_PUBLIC_KEY in the frontend environment. Test opt-in and opt-out from Account in the production app. Only configured HTTPS push services receive messages. Delivery is best effort. The inbox remains authoritative. Monitor database, Realtime and Edge quotas before increasing activity. The app requires no paid API or scheduled worker.

## Content maintenance

Review [the content policy](CONTENT_POLICY.md). Edit src/content/clubs.json and public/crests through Git. Include the source, era, license label and original SHA-1. Run the catalogue suite and inspect the new files. The dashboard imports JSON arrays and CSV with JSON-encoded aliases and crests. Use its export as a template. Only assets already reviewed in Git can be selected in the dashboard. Published database entries override bundled facts after refresh. To update both, import the reviewed JSON through Admin after publishing the Git release. Coordinate edits to the same club because the last admin save wins.

## Pages

In Settings → Pages select GitHub Actions. Set the optional public VITE variables as repository Actions variables, then rerun the workflow. With no project variables the public build runs in guest mode. Pushes to main test and publish dist. Pull requests only run verification. See [Pages workflow documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
