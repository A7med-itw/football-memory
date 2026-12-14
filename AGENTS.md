# Contributor guide

Use Node 24 and the pinned pnpm version. Run pnpm install --frozen-lockfile, pnpm test and pnpm build. Run pnpm e2e after installing Chromium for changes to user flows. Keep TypeScript strict. Localize both directions, including accessible names. Write migrations instead of mutating deployed tables. Test grants and RLS with separate users.

Read CONTENT_POLICY.md before changing data. Review the diff for secrets. Keep generated builds and local account state out of Git. Update DEVELOPMENT_STATUS.md after milestones, record unresolved external steps, and commit scoped changes. Never accept client scores or treat a service key as browser configuration.
