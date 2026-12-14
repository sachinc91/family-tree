# Working on this project

## Testing: keep it light

For a small change, do **not** run the full browser suite. CI runs every test on each push to
`master`, and a failure blocks the deploy.

1. Type-check only the folders you changed: `cd <folder> && corepack pnpm exec tsc --noEmit -p .`
2. Run the quick test (one end-to-end journey in Chrome): `corepack pnpm test:quick`
3. If the change is inside one feature, run that spec instead:
   `corepack pnpm --filter @family-tree/e2e exec playwright test <spec name>`

Run the full suite (`corepack pnpm test:e2e`, about 10 minutes) only when asked, or when a change
touches stored data, a migration or sign-in. Ask first.

## Ground rules

See `docs/handover.md`. Pushing to `master` deploys the live site, so ask before pushing.
