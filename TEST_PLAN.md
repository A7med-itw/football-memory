# Verification

- Unit tests cover Arabic marks and aliases, incorrect answers, daily cutoffs, both directions, hints, lapse resets, history gating and placement size.
- Storage tests simulate duplicate submissions, lost acknowledgments, two account namespaces and replay in different orders.
- Run SQL against an isolated PostgreSQL instance with an Auth shim. Check RLS as anonymous, learner, second learner and administrator. Reject direct score writes, repeat answers, closed challenges and overflow joins.
- Use Playwright against the production preview. Exercise RTL and LTR on desktop and small screens, keyboard choices, writing, reload, offline navigation and recovery. Measure static payload and scheduling throughput.
- Before launch use a staging Supabase project to verify email links and Google and Apple redirects, two-device conflict recovery, room updates, notification opt-out, admin edits and revocation. Check the deployed subpath and installed PWA after an update.
- A passing local suite does not certify club rights, provider settings or deployment.
