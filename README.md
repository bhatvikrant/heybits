# HeyBits

A daily tracker: habits, tasks, mood, a photo, what you learned, and a rating out of ten. It opens and takes entries with no signal, and syncs when the signal is back.

React, Vite, Tailwind and Convex, the same base as UnMoney.

## Run it

```bash
npm install
npm run dev:all
```

That starts the app on http://localhost:5173 with a Convex backend on this machine only. The first time, while it is running, set up local sign-in in a second terminal:

```bash
npm run auth:setup
```

Google sign-in needs `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET` set on the Convex deployment.

## Test

```bash
npm test
npm run test:e2e
```

`npm test` covers the day rules, the offline store and the backend. `test:e2e` drives the real app and needs `dev:all` running and `auth:setup` done. It signs in through a password provider that exists only on a local deployment with `E2E_AUTH=1`; production builds leave out the hook that calls it.

## Where things are

- `shared/` has the rules both sides use: dates, when a day ends, streaks, what is due.
- `convex/` is the backend. Every function checks who is signed in and touches only their rows.
- `src/store/` keeps a copy of the data in the browser and queues changes until they can be sent.
- `src/components/day/` is the Today screen and the day card.

## How days work

- A day ends at 3 am unless changed in More.
- Skipped habits do not count for or against a streak or the day's total.
- Editing a habit's days applies from today. Earlier days stay as they were.

## Deploy

Live at https://heybits.vikrantbhat.com. Every push to `main` builds on Vercel (project `heybits`), which also pushes `convex/` to the Convex production deployment `patient-minnow-734`. Vercel holds that deployment's `CONVEX_DEPLOY_KEY` for production only, so preview builds of other branches fail until a preview key is added.

`SITE_URL`, `JWT_PRIVATE_KEY` and `JWKS` are set on the production deployment. Google sign-in there needs an OAuth client (Web application) with this redirect URI:

```
https://patient-minnow-734.convex.site/api/auth/callback/google
```

Its ID and secret go on the deployment as `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`.

`vercel.json` holds the security headers. Its Content-Security-Policy names the inline script in `index.html` by hash; `tests/unit/csp.test.ts` prints the new one when that script changes.
