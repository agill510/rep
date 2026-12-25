# Rep

**Workout counter.** Rep counts reps all day instead of timing workouts. Do ten push-ups between meetings, tap +, and it keeps the streak, the totals and the body map.

[Open the live app](https://rep.anmolgill.cv) · [Case study](https://anmolgill.cv/work/apps/rep)

![Screenshots](docs/screenshots.png)

## What it does

- Counter rows with − / + for 27 exercises, plus your own custom ones. Tap the count to add a whole set.
- Streaks, a month calendar, and badges for streaks and total reps.
- A body map that shades each muscle by its share of your reps. Tap one to see which exercises fed it.
- Weight and best-set tracking against where you started, with a pop-up for each new PR.
- Steps from the phone (Core Motion on iPhone, Health Connect on Android) and one daily reminder at a random time in the afternoon.
- Works without a connection. Signing in adds sync between devices.

**Look:** Pixel art: Jersey 15 and Silkscreen with Inter, lime `#3DF115` on near-black.

## Run it

You need Node 22 or newer.

```bash
git clone https://github.com/agill510/rep.git
cd rep
npm install
EXPO_PUBLIC_PREVIEW=1 npm run web        # in the browser, with sample data
npm start          # then scan the code with Expo Go
```

Steps and reminders need a development build (`npx eas-cli@latest build --profile development`), not Expo Go, and do not run on the web.

## Set it up for real

Copy `.env.example` to `.env`. Everything in it is optional.

### Accounts and sync

Accounts use [Supabase](https://supabase.com): a six-digit code by email, and one private row per person protected by row-level security.

1. Create a Supabase project and run `supabase/001_app_state.sql` in its SQL editor.
2. Put the project URL and publishable key in `.env`.
3. In Supabase, add `{{ .Token }}` to the Magic Link email template so the email contains the code.
4. For EAS builds, add the same variables to your EAS environment.

### Build for the web

```bash
pip install pillow
npm run build:web  # writes an installable site to web-app/
```

The web build asks for an account, so set up Supabase first. If you publish your own version, change the bundle ids in `app.json` and the privacy, terms and support links in `src/ui/Legal.tsx`.

## Find your way around

Expo SDK 58, React Native and TypeScript. One codebase for iPhone, Android and web.

- `src/App.tsx`: app shell and tabs
- `src/screens/`: one file per screen
- `src/ui/`: theme, shared components and motion
- `src/lib/`: data, stats, storage and sync
- `src/lib/muscles.ts`: which muscles each exercise works, and by how much
- `src/lib/strength.ts`: starting points, PRs and best sets
- `src/lib/reminders.ts`: the daily reminder schedule

```bash
npm test
npm run typecheck
npm run lint
```

## License

The code is under the [MIT License](LICENSE). Data, fonts and services from other people keep their own terms: see [NOTICE.md](NOTICE.md).

The Rep name and logo identify the original app. Please use your own if you publish a version.

Made by [Anmol Gill](https://anmolgill.cv).
