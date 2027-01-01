# HeyBits

A daily tracker: a week planned by the hour, habits, tasks, goals, focus sessions, mood, a photo, what you learned, and a rating out of ten, with a week, month and year to look back on. It opens and takes entries with no signal, and syncs when the signal is back.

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

The daily quote asks Claude (Haiku 5.5) when `ANTHROPIC_API_KEY` is set on the Convex deployment. Without it, quotes come from the checked list in `shared/quotes.ts`.

The evening reminder needs a key pair to sign notifications with. While `dev:all` is running:

```bash
npm run push:setup
```

Without the pair, Profile does not offer the reminder. `npm run push:setup -- --prod` makes one for the live site. It never replaces a pair, because browsers that agreed to the old one would stop getting reminders.

## Test

```bash
npm test
npm run test:e2e
npm run quotes:check
```

`npm test` covers the day, week and quote rules, the offline store and the backend. `test:e2e` drives the real app and needs `dev:all` running and `auth:setup` done. It signs in through a password provider that exists only on a local deployment with `E2E_AUTH=1`; production builds leave out the hook that calls it. `quotes:check` compares every credited quote with the book on Project Gutenberg; run it after adding one.

## Where things are

- `shared/` has the rules both sides use: dates, when a day ends, streaks, what is due.
- `convex/` is the backend. Every function checks who is signed in and touches only their rows.
- `src/store/` keeps a copy of the data in the browser and queues changes until they can be sent.
- `src/components/day/` is the plan, a past day and the day card, `today/` the Today screen, `plan/` and `art/` (every drawing) the screens of those names, `review/` the week, month and year, `goals/` the goals, `more/` the reminder and export, `quote/` the daily quote. `src/pages/Plan.tsx` is the week planner.
- `shared/schedule.ts` lays a day out by the hour, finds free time, re-plans a day and works out a goal's pace. `src/lib/picture.ts` draws the timetable that can be saved.
- `shared/review.ts` works out the month, the year in review and what counts for a goal. Nothing it returns is stored.
- `convex/reminder.ts` books each evening's run and decides whether to send. `convex/push.ts` sends it. `public/push.js` shows it on the device.
- `src/lib/export.ts` makes the export in the browser, from the copy already there plus the photos.
- `shared/quoteAi.ts` holds what Claude is asked for the quote and the checks on its answer. A line Claude writes never carries a name.

## How days work

- A day ends at 3 am unless changed in Profile.
- The day score is the share of the day's list that is done.
- Skipped habits do not count for or against a streak or the day's total.
- A habit can have set days or a number of days a week. With a number it is on the list every day, and a day counts it only when it was done or could no longer be put off. Its streak is in weeks, and skipping covers the week.
- The tiles on Today leave out anything with nothing to say. A habit is set against day ratings only with at least 8 rated days on each side and a gap of 0.7.
- Moving a task from today leaves it there as not done, with a copy on the new day. A task still to come just changes day.
- Editing a habit's days applies from today. Earlier days stay as they were.

- A ritual is a habit with a group (morning, skin, hair, body, food, evening). The Rituals screen lists them with their days; on those days they are on Today’s plan like any habit.
- The milestones at the top of Today are life areas. Each opens its goal, or a new one with a few steps filled in (`goals/starters.ts`).
- Always remember (`src/pages/Remember.tsx`, opened from Profile) is a fixed list to read. Everyone who signs in sees the same one.
- The to-do list belongs to no day. It never expires, and it counts towards no score, streak or points. One that was missed is crossed off instead of ticked.

## Deploy

Live at https://heybits.vikrantbhat.com. Every push to `main` builds on Vercel (project `heybits`), which also pushes `convex/` to the Convex production deployment `patient-minnow-734`. Vercel holds that deployment's `CONVEX_DEPLOY_KEY` for production only, so preview builds of other branches fail until a preview key is added.

`SITE_URL`, `JWT_PRIVATE_KEY` and `JWKS` are set on the production deployment. Google sign-in there needs an OAuth client (Web application) with this redirect URI:

```
https://patient-minnow-734.convex.site/api/auth/callback/google
```

Its ID and secret go on the deployment as `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`. The reminder's `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` come from `npm run push:setup -- --prod`.

`vercel.json` holds the security headers. Its Content-Security-Policy names the inline script in `index.html` by hash; `tests/unit/csp.test.ts` prints the new one when that script changes.
