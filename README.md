# CrewCove — Find Your People. Build Something Real.

Project-first student collaboration platform with deterministic compatibility matching (40/25/20/10/5 weights), live team skill-gap analysis, application workflows, and member-only Kanban collaboration workspaces.

## Demo Mode Disclosure
CrewCove currently runs in **Demo Mode** using browser `localStorage` (`crewcove_demo_v1`).
- No passwords are collected or stored.
- Demo accounts and data are local to your browser and are **not** production authentication or cloud storage.
- An **unverified** draft Supabase schema and RLS policy file is provided in `supabase/schema.sql` for future backend integration.

## Local Development & Verification
```bash
npm install
npm run dev
```

Run type-checking, unit tests (16 engine tests), and production build:
```bash
npm run typecheck
npm test
npm run build
```

Run Playwright E2E tests (8 workflow assertions) against the production preview:
```bash
npm run preview
# In a second terminal:
npx playwright install chromium
npm run test:e2e
```

## Netlify Deployment
`netlify.toml` and `public/_redirects` are preconfigured for SPA routing (`npm run build` -> `dist`). Test with a draft deploy (`npx netlify deploy --dir=dist`) before promoting to production.
