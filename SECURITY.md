# Security

Report sensitive issues privately to the repository owner. Exclude tokens, email addresses and raw user logs from public issues.

Only publish the Supabase project URL, publishable key and public VAPID key. Keep privileged credentials in provider secret storage. Rotate leaked keys, invalidate affected sessions and audit writes. Do not log authentication callbacks or push endpoints.

Enable RLS on every exposed table. Restrict function execution by role, fully qualify objects in definer functions and derive owners from auth.uid(). Use app-controlled administrator claims. Check membership and deadlines before grading. Clients cannot submit points. Treat all study data as self-reported.

Inspect third-party artwork for scripts and external dependencies before ingestion. Serve static assets locally. Never import executable HTML. Escape spreadsheet formulas. Require HTTPS and explicit consent for push.
