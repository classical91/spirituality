# Sacred Pathways

**A personal spiritual, psychological, relationship, and self-mastery operating system.**

Sacred Pathways is an interactive, browser-based reflection toolkit built with Vite, React, and Tailwind CSS v4. It is built primarily for personal daily use — not as a generic public product — and bundles self-contained portals for spiritual study, inner work, relationships, self-mastery, daily practice, and symbolic systems into one explorable app. Personal language (affirmations, identity statements, relationship reflections) is intentional and kept throughout; the goal is a clear, well-organized tool for one person's ongoing practice, not a neutral reference site.

## Portals, by purpose

**Daily Practice**
| Path | Portal | What it's for |
|------|--------|----------------|
| `/daily-practice` | **Daily Practice Flow** | The "use this today" hub — morning alignment, midday resets, evening wind-down, and an emergency reset flow, each linking straight into the relevant portal. |

**Self-Mastery**
| Path | Portal | What it's for |
|------|--------|----------------|
| `/neville` | **Neville Alignment Portal** | Living in the End, SATS, revision, mental diet, and the Self-Concept Language Studio for identity/self-talk work. |
| `/sexual-energy` | **Sexual Energy & Self-Mastery** | Desire, fantasy, porn-pattern awareness, masturbation/celibacy discipline, urges, and relapse recovery. |

**Relationships**
| Path | Portal | What it's for |
|------|--------|----------------|
| `/relationship-hub` | **Relationship Hub** | The single source of truth for relationship content — attachment, dating/attraction, mixed signals, boundaries, emotional safety, intimacy, shadow patterns, and relationship practice (marriage, dynamics, scripting). |

**Inner Work**
| Path | Portal | What it's for |
|------|--------|----------------|
| `/inner-atlas` | **InnerAtlas** | Nervous system, neurotransmitters, mood, psychology frameworks (attachment, CBT, stoicism, somatic work, shadow integration), and emotional regulation. |

**Spiritual Study**
| Path | Portal | What it's for |
|------|--------|----------------|
| `/topics` | **Spiritual Topics & Dictionary** | A searchable concept library — definitions, comparisons ("contentment vs fulfillment"), practices, and reflection questions for spiritual, emotional, relationship, and self-concept terms. Acts as an index and navigation layer that links out to the deeper portals rather than duplicating them. |
| `/sacred-moral-atlas` | **Sacred Moral & Mythic Atlas** | Biblical foundations, Ten Commandments, seven deadly sins, antidote virtues, Dante's Inferno, angelology, demonology, and the Infernal & Mythic Codex. Every section has its own URL (`?section=<id>`, e.g. `virtues`), and so does every Demonology Atlas article (`?section=<article-id>`, e.g. `samael`) and Codex card (`?section=codex-<id>`). The list sections, the Infernal Codex, Angelology, Prayer Themes and the demonology timeline switch between cards (or lanes) and a sortable table, and every table exports the rows it is showing as CSV. (Legacy `/biblical`, `/angelology`, `/demonology`, `/infernal-codex` redirect here.) |
| `/wisdom` | **Wisdom Atlas** | Spiritual teachers and inner-work traditions — Neville Goddard, Joseph Murphy, Florence Scovel Shinn, Emmet Fox, Thomas Troward, Ernest Holmes, Abdullah, Carl Jung, Alan Watts, Michael Singer, Joe Dispenza — plus the esoteric Ascended Masters library. (Legacy `/frameworks` redirects here.) |

**Symbolic Systems**
| Path | Portal | What it's for |
|------|--------|----------------|
| `/chakra` | **Chakra Visualizer** | Seven energy centers across three traditions (Hindu, Ra / Law of One, Alice Bailey), with affirmations, blockage patterns, and stretch references. |
| `/sacred-systems` | **Sacred Systems Atlas** | Crystals, sacred geometry, the pineal gland, Mer-Ka-Ba, prana, dimensions, the full natal chart (planets, signs, houses, aspects), and numerology — a browsable library where every concept has its own page (`?section=<concept-id>`, e.g. `astro-house-12`). |

Each portal carries its own symbolic / wellness safety note — content is for personal reflection and study, not for medical, psychiatric, religious, or spiritual authority.

## Stack

| Tool | Version | Purpose |
|------|---------|---------|
| [Vite](https://vite.dev/) | 8 | Dev server and build |
| [React](https://react.dev/) | 19 | UI components |
| [Tailwind CSS v4](https://tailwindcss.com/) | 4 | Utility styling via `@tailwindcss/vite` |

No external client routing or state library — routing uses the browser History API and persistence uses `localStorage`.

## Getting started

```bash
npm install
npm run dev        # starts dev server at http://localhost:5173
```

## Build

```bash
npm run build      # outputs to /dist
npm run preview    # preview the production build locally
```

`preview` runs `vite preview --host 0.0.0.0`, which serves on Vite's preview port (4173) and ignores `PORT` — pass `--port` to change it. `start` runs `node server.mjs`, which serves `/dist` with SPA fallback and hosts the daily API below; that one does respect `PORT`, defaulting to 3000, and is what production runs.

## Linting

```bash
npm run lint
```

## Tests

```bash
npm test           # node's own test runner, no framework
```

The suite is deliberately narrow: this app is mostly data, so the tests pin the
invariants that break navigation silently — daily rotation coverage, portal
paths, and the `?section=` routing contracts the portals depend on. They are
plain Node tests over the data and `src/lib` modules, with no DOM or renderer.

```bash
npm run test:e2e   # Playwright browser tests (e2e/), Sacred Moral Atlas only
```

The browser tests cover the Sacred Moral Atlas's tables, dialogs, article URLs,
Back/Forward and CSV export at a 390px phone, a tablet and a desktop viewport.
They build the app and serve it with `vite preview` themselves. `@playwright/test`
is pinned to the version whose Chromium build the cloud sessions have
preinstalled; anywhere else, run `npx playwright install chromium` once first.
They are not in CI yet — see below.

## Page dates

Every page ends with **Last updated** and a date. The dates live in
`src/data/pageUpdates.json`, one per page, each with a hash of every file the
page is built from: its component and everything it imports, data and CSS
included. After changing a page, run:

```bash
npm run stamp-pages   # gives each changed page today's date (Vancouver time)
```

and commit the JSON with the change. `npm test` fails while a page's files no
longer match its hash, so a change cannot merge green with a stale date.

The dates are committed rather than read from git at build time because the
production build has no history to read — Railway builds from a snapshot, and
CI checks out a single commit. `node scripts/pageUpdates.mjs --from-git`
rebuilds every date from git history, given a full clone.

## Continuous integration

GitHub Actions runs `npm ci`, `npm run lint`, `npm test`, and `npm run build` on every push to `main` and every pull request — see `.github/workflows/ci.yml`. The Playwright suite (`npm run test:e2e`) is not part of CI yet: it has run reliably in the cloud development environment but not yet on GitHub's runners, which would also need a `npx playwright install --with-deps chromium` step. A red test fails the build, so a change that breaks a routing or data invariant cannot merge green.

## Deployment

The app itself is a static SPA. `server.mjs` serves it — with the SPA fallback that makes `/chakra`, `/psychology` and friends resolve to `index.html` — and adds the one read-only endpoint under [Daily API](#daily-api). Deploy the repo, not just `/dist`, anywhere that runs Node 22+:

- **Railway** — uses the included `railway.json`, which runs `npm run start`.
- **Netlify** — drag-and-drop `/dist`, or connect via Git with build command `npm run build` and publish directory `dist`. Add a `_redirects` file with `/* /index.html 200` if needed.
- **Vercel** — framework preset Vite; SPA rewrites are automatic.
- **GitHub Pages** — push `/dist` contents to a `gh-pages` branch (note: nested routes need a 404 fallback hack).

The last three serve `/dist` as static files, which is still fine for the app — it only loses `/api/daily`, and nothing in the app itself calls it.

`server.mjs` also owns the caching policy, in `staticHeaders`: fingerprinted files under `/assets` are immutable for a year, and HTML is never cached so a deploy can't leave a visitor pointed at asset URLs that no longer exist. A static host serving `/dist` applies its own defaults instead, so set the equivalent rules there if you deploy that way.

## Daily API

`GET /api/daily?date=YYYY-MM-DD`

Today's prayer and today's reading, the same two the home screen shows.

```json
{
  "date": "2026-09-10",
  "dayOfYear": 253,
  "prayer": { "type": "Virtue", "title": "Faith", "prayer": "…" },
  "reading": {
    "id": "wis-shinn",
    "lens": "Symbolic",
    "title": "Florence Scovel Shinn",
    "summary": "…",
    "path": "/wisdom/teachers?section=shinn"
  }
}
```

`date` is the **caller's** calendar day and defaults to the server's. Main Hub's
Daily Dashboard asks in Vancouver time, so it sends one.

This endpoint exists so the dashboard does not have to run a second rotation of
its own — a copy in another repository would drift from this one the first time
a prayer was added. Both rotations now resolve in `src/lib/daily.js`, which the
home screen and the server both read.

`reading.path` is produced by `src/lib/portalPath.js`, the same resolver
`App.jsx` navigates with, so an "Open Reading →" link lands exactly where
tapping the card here lands — including for the portals that were folded into
other pages.

There is no authentication, because there is nothing personal here: every
visitor to the home screen already sees both of these.

## Cosmic Theme API

`GET /api/cosmic?date=YYYY-MM-DD`

One theme for the day, read from today's transits against a natal chart. Main
Hub's Daily Dashboard shows it beside the prayer.

The chart in this example is an invented one, as it is in the tests — see below
for why there is not a real one anywhere in this repository.

```json
{
  "date": "2026-09-14",
  "precision": "exact-degree",
  "theme": "Public tides",
  "interpretation": "Moon stands opposite your natal Sun in Taurus today — it stirs your work where people can see it. In the sky today the Moon is square Pluto and letting go through the day: an old reaction comes up at full size. Underneath it, Jupiter is still conjunct your natal Ascendant in Leo: more room than usual, for as long as it lasts.",
  "badges": [
    { "label": "Love", "active": false },
    { "label": "Career", "active": true },
    { "label": "Money", "active": false },
    { "label": "Inner Work", "active": true }
  ],
  "transits": [
    "Transiting Moon in Scorpio opposite natal Sun in Taurus",
    "Moon square transiting Pluto, 0.2° and separating",
    "Transiting Jupiter in Leo conjunct natal Ascendant in Leo"
  ],
  "path": "/sacred-systems?section=natal-chart"
}
```

`date` is the caller's calendar day, exactly as it is for `/api/daily`.

### The chart lives in the environment, not in this repository

**`NATAL_CHART`** holds it, as JSON. This repository is public and a birth chart
is not: committing one here would publish it, and go on publishing it from the
history even if it were taken back out. So the deployment has the chart and the
source has the shape of one.

```
NATAL_CHART={"placements":[{"body":"Sun","sign":"Taurus","degree":8.42,"house":10},{"body":"Moon","sign":"Pisces","degree":21.07,"house":8}]}
```

Each placement is a body, sign, degree within that sign, and house. `longitude`
(0–360) may be supplied instead of `degree` (0–30). When every placement has a
valid degree, natal aspects use exact longitudes, a tight three-degree orb, and
the highest-impact close contact names the theme. The response then says
`"precision":"exact-degree"` and prints each natal orb under **Read from**.

Legacy sign-and-house charts remain readable and say `"precision":"whole-sign"`;
they keep the earlier broad daily-theme behaviour rather than pretending to
have exact orbs. `Ascendant` and `Midheaven` are placements like any other.
Anything the reader cannot make sense of (a sign that is not a sign, a house
outside 1–12) is dropped rather than failing the chart, and a chart with nothing
readable left is treated as no chart at all.

**No chart set is a setup step, not an outage.** The endpoint still answers
`200`, with an empty `theme` and a `message` naming the variable to set, so a
dashboard shows a sentence rather than a red error over something nobody has
filled in yet. The boot log says the same thing.

### Where a theme comes from

`src/lib/ephemeris.js` says where the planets are. Astronomy Engine's bundled
VSOP87/ELP model is used rather than a network ephemeris, because a theme for the
day should not stop being available because a third party is down. A benchmark
test holds all ten transiting bodies within 0.01° of independent Swiss Ephemeris
positions. Retrograde is measured rather than looked up — a body is retrograde
when its longitude is shrinking — so it remains correct around station dates.

`src/lib/cosmicTheme.js` reads those positions against the chart. An exact chart
first ranks active natal contacts by orb, transiting-body weight, and natal-point
weight; the strongest contact names the theme. A legacy sign-only chart keeps
the earlier three-layer reading until its private configuration is upgraded:

| Layer | What it is | How often it moves |
| --- | --- | --- |
| The chapter | The slowest body contacting the chart — Saturn, Pluto and the rest | Months |
| The day | The Moon's contact with the chart, by sign | Every two or three days |
| The hour | The Moon's aspects to the other moving bodies, by degree and orb | Within a day |

The theme is named from the day layer: where in a life it lands, then what the
Moon is doing there. The paragraph carries all three, so two mornings in one
week do not read identically even when the theme itself has not moved.

Everything is a table. There is no generated prose and no randomness — the same
chart and the same date give the same theme, today and in ten years — and a day
is read at midday UTC, so it has exactly one sky however often it is asked.
A caller may pass `timezone` (IANA) to read it at local noon in that zone instead
— Main Hub does, so the theme and `/api/transits` read the same sky.

## Transit Forecast API

`GET /api/transits?date=YYYY-MM-DD&days=14&hour=12&minute=0&timezone=America/Vancouver`

A separate, quantitative layer beside the Cosmic Theme — which stays exactly as
it is. The Cosmic Theme names the day from one lead contact; the forecast lists
**every** natal transit within orb for the start date plus the next `days` days
(default 14, so fifteen snapshots), each with a signed Worth, and totals each day.

All parameters are optional. `hour`/`minute` are the local wall-clock time each
day is read at (default 12:00) in `timezone` (IANA; default `FORECAST_TIMEZONE`,
then `TZ`, then UTC), converted to UTC before any position is calculated.

```json
{
  "startDate": "2026-09-27", "futureDays": 14, "includeStartDate": true,
  "hour": 12, "minute": 0, "timezone": "America/Vancouver",
  "precision": "exact-degree",
  "worthModel": "Approximation inspired by Café Astrology's transit presentation; not their unpublished formula.",
  "snapshots": [{
    "date": "2026-09-27", "instant": "2026-09-27T19:00:00.000Z",
    "positive": 556, "negative": -829, "total": -273, "transitCount": 14,
    "strongestPositive": { "...": "a transit" }, "strongestNegative": { "...": "a transit" },
    "transits": [{
      "transit": "Saturn", "natal": "Moon", "aspect": "opposition",
      "transitLongitude": 11.826, "orb": 0.626, "allowedOrb": 3,
      "applying": true, "retrograde": true, "tone": "negative", "worth": -338
    }]
  }],
  "path": "/sacred-systems?section=natal-chart"
}
```

`negative` is a signed sum (never an absolute value) and `total = positive +
negative`. Transits are sorted by absolute Worth. Only placements with an exact
degree are used. The engine's records also carry `natalLongitude`; the endpoint
drops it so the chart is not published one contact at a time.

**Worth is not Café Astrology's number.** Their coefficients are not public.
`src/lib/transitForecast.js` computes

```
worth = round(polarity × 500 × TRANSIT_PLANET_WEIGHT × NATAL_POINT_WEIGHT
              × ASPECT_WEIGHT × (1 − orb / allowedOrb)^ORB_DECAY_EXPONENT)
```

with every coefficient in a named table. Trines and sextiles are positive,
squares and oppositions negative; a conjunction's polarity comes from
`CONJUNCTION_RULES` — specific pairs first, then a fractional lean for each
transiting body — and one no rule covers is reported as `neutral` with Worth 0. Allowed orbs come from `TRANSIT_ORBS` × per-body/per-point factors. The
aspect angles themselves live in `src/lib/aspects.js`, shared with the Cosmic
Theme.

**Every answer names the transits it was read from**, and the card prints them
under "Read from". That line is the whole difference between a reading and a
horoscope, and it is what makes this endpoint checkable: the positions are in
the response, and anyone with an ephemeris can see whether they are right.

## Wisdom Teachers API

The Wisdom Teachers are moving out of the code and into Postgres
(plan: `docs/plans/wisdom-teachers-to-database.md`). This first step adds the
database, the copy script and the API. **The page still renders the
hard-coded data**; switching it to the API is the next step.

| Route | What it does |
|---|---|
| `GET /api/wisdom/teachers` | Published cards in display order, plus `categories` and `categoryNotes`. No profiles. |
| `GET /api/wisdom/teachers/:id` | `{ card, profile }` for one teacher, or 404. |
| `GET /api/wisdom/search-text` | `{ id: lowercase text }` for the full-profile search. |
| `PUT /api/wisdom/teachers/:id` | Admin. Create or replace a teacher; body `{ "card": {…}, "profile": {…} }`. Validated against the whole library; 422 lists the problems. |
| `DELETE /api/wisdom/teachers/:id` | Admin. Hides the teacher; the row is kept. |

Reads are cached for five minutes and carry an `ETag`. Writes need
`Authorization: Bearer $ADMIN_TOKEN`; with `ADMIN_TOKEN` unset, every write is
refused. Without `DATABASE_URL` (local dev, CI, or a database that does not
answer at startup) the API serves `seed/wisdom-teachers.json` read-only, and
writes answer 503.

**Setting it up on Railway**

1. Add a Postgres service to the project and give the web service its
   `DATABASE_URL` (a variable reference to the Postgres service).
2. Set `ADMIN_TOKEN` on the web service to a long random string.
3. Copy the teachers in once: `railway run npm run seed:wisdom -- --db`.
   The tables are created on first start or first seed.

**The copy script** (`npm run seed:wisdom`) rewrites
`seed/wisdom-teachers.json` from `src/data/wisdomTeachers.js` and
`src/data/wisdomProfiles/`. With `-- --db` it also adds any teacher the
database lacks, and never touches one it already has, so edits made through the
API survive a rerun. `-- --db --overwrite` replaces every row with the code's
copy and republishes hidden teachers. A test fails if the JSON file drifts from
the code, so rerun the script after editing a teacher in code.

**Tests**: `npm test` covers the API against the JSON backup. To also run the
Postgres tests, point `TEST_DATABASE_URL` at a throwaway database (they drop
and recreate the wisdom tables): `TEST_DATABASE_URL=postgres://… npm test`.

## Project structure

```
src/
  App.jsx                    # Routing shell — maps URL → portal
  HomePage.jsx               # Landing page with search and the daily cards
  main.jsx
  index.css
  Chakra3DVisualizer.jsx
  BibleConceptAtlas.jsx
  PsychologyPortal.jsx
  InnerBalanceAtlas.jsx
  WisdomAtlas.jsx
  VitaminsMineralsAtlas.jsx
  TopicsPortal.jsx           # Spiritual Topics & Dictionary (/topics)
  components/
    PortalCard.jsx           # Home grid card
    GlobalSearch.jsx         # Cross-portal search bar
    PortalErrorBoundary.jsx  # Recovery screen when a lazy portal fails to load
    TopicCard.jsx            # Topic browse card
    TopicDetail.jsx          # Topic full-page detail view
    SafetyNote.jsx           # Reusable wellness / symbolic disclaimer
    BackButton.jsx
  data/
    portals.js               # Portal catalog (routes, copy, search terms)
    searchIndex.js           # Curated cross-portal Deep Search index
    spiritualTopics.js       # Topics & Dictionary content (pure data module)
    wisdomTeachers.js        # Wisdom Atlas teacher cards + helpers (card layer)
    wisdomProfiles/          # One long-form teacher profile per file, loaded on demand
      index.js               #   loader + session cache; see "Wisdom Atlas" below
    hinduChakras.js
    raChakras.js
    baileyChakras.js
  hooks/
    useRoute.js              # History-API routing hook
  SettingsPortal.jsx         # Settings — manage prayers and affirmations (/settings)
  lib/
    relationshipRouting.js   # Relationship Hub ?section= resolution
    library.js               # The editable prayer/affirmation library (see below)
    storage.js               # localStorage helpers (recent topics)
```

## Settings — your library (`/settings`)

`prayerPool.js` and `src/lib/affirmations.js` are the lists the app ships with. Settings is the screen that makes them yours: it lists every prayer and every affirmation and lets you **add** your own, **edit** the wording, **delete** what you do not use, and **restore** anything you removed. The home screen's Daily Prayer and Refreshing Affirmation rotate through whatever is left, so an edit shows up there immediately — no reload, and across tabs.

Reached from the home screen's "Manage prayers & affirmations" button, or directly at `/settings` (`?section=affirmations` opens that tab). It is deliberately not a portal: it edits the content the portals draw from rather than being a place to read, so it stays out of the home grid and the search index.

`src/lib/library.js` owns the whole thing:

- **Shipped entries are never rewritten.** Deleting one hides it and editing one stores the new wording beside it, so "restore" can always put the original back — and so the next release's edits to the source files still land.
- **Ids come from the text**, not from the array index, so inserting a prayer above a hidden one cannot move somebody's "hidden" flag onto a different prayer.
- **Your own entries** are stored whole and are deleted outright.
- Everything lives in `localStorage` under `sacred-pathways:library:prayers` and `sacred-pathways:library:affirmations`. "Reset to defaults" throws the overlay away.
- Screens subscribe with `subscribe()` and read the cached snapshot through `useSyncExternalStore`; `reloadFromStorage()` is for changes made behind the module's back (another tab, a test).

The `/api/daily` and `/api/affirmations` endpoints keep serving the **shipped** lists. The library is per-browser and the server has neither `localStorage` nor a single user, so `lib/daily.js` reads `prayerPool` directly and is unaffected by anything done in Settings.

## Routing

Each portal has a real URL (`/chakra`, `/astrology`, etc.) backed by `window.history.pushState` — back/forward buttons work, links are shareable, and unknown paths fall back to the home page.

## Wisdom Atlas (`/wisdom/teachers`)

Each teacher is stored in two layers, in two places:

| Layer | Where | Read by |
|-------|-------|---------|
| Card — `id`, `name`, `era`, `tradition`, `category`, `lineage`, `color`, `essence`, `core`, `keyIdeas`, `practice`, `bestFor`, `misunderstanding`, `complements`, `relatedTeachers`, `trap`, `prompt`, `books`, `note` | `teachers` in [`src/data/wisdomTeachers.js`](src/data/wisdomTeachers.js) | the library cards, Traditions, Compare, and the atlas chunk |
| Profile — `overview`, `context`, `teachings`, `practiceSteps`, `example`, `distinctions`, `cautions`, `relatedNotes`, `reading`, `reflectionQuestions` | one file per teacher in [`src/data/wisdomProfiles/`](src/data/wisdomProfiles) | only that teacher's page at `?section=<id>` |

The profile layer is 86% of the atlas's data — about 490 kB of 570 kB across 53
teachers — and nothing that browses the library needs it. So it is not bundled
with the atlas: each profile is its own chunk, fetched when that teacher's page
opens (~9 kB) and cached for the session. Keeping the atlas chunk at ~120 kB
instead of ~620 kB is the whole point of the split, so **don't put profile
fields back in `wisdomTeachers.js`** — a test fails if you do.

The one thing that reads across both layers is the library search, which matches
the long-form text as well as the cards. It can't do that from the atlas chunk
alone, so the first keystroke fetches the profile chunks in parallel and re-runs
the filter: shallow matches appear immediately, deeper ones a moment later.
Anyone who only browses never downloads them.

### How to add a teacher

1. Append the card to `teachers` in [`wisdomTeachers.js`](src/data/wisdomTeachers.js) with a stable kebab-case `id` and a `category` from the `categories` list.
2. Create `src/data/wisdomProfiles/<id>.js` exporting the profile layer as its default export — copy the shape from a neighbour.
3. Add `'<id>': () => import('./<id>.js'),` to the `loaders` map in [`wisdomProfiles/index.js`](src/data/wisdomProfiles/index.js). The map is written out by hand rather than globbed so each import gets its own chunk and Node can load it in a test.
4. `npm test` checks all of it: one profile per teacher and no orphans, a file on disk for every id in the map, no field in the wrong layer, and the long-form shape (`teachings` needing `title`/`explanation`/`significance`, and so on) — see [`src/data/__tests__/wisdomTeachers.test.js`](src/data/__tests__/wisdomTeachers.test.js).

## Relationship Hub (`/relationship-hub`)

The Relationship Hub is the **single canonical home** for relationship education. Other portals (Chakra, Sexual Energy, Psychology) and the Topics dictionary link *into* it rather than holding their own copies. Do not create another top-level relationship portal.

### Ownership rules

The Hub has three content tabs, each owned by one component:

| Tab | Owner value | Component | What it holds |
|-----|-------------|-----------|---------------|
| Relationship Clarity | `clarity` | [`src/RelationshipClarityPortal.jsx`](src/RelationshipClarityPortal.jsx) | Understanding what is happening — reflections, red flags, standards, inventories, tools. |
| Relationship Patterns | `patterns` | [`src/RelationshipPatterns.jsx`](src/RelationshipPatterns.jsx) (content in [`src/data/relationshipPatterns.js`](src/data/relationshipPatterns.js)) | Repeating psychological dynamics, one page per pattern. |
| Relationship Practice | `practice` | [`src/RelationshipPractice.jsx`](src/RelationshipPractice.jsx) (+ [`RelationshipFoundations.jsx`](src/RelationshipFoundations.jsx)) | Healthy skills and lived application — foundations, skills, marriage, dynamics, scripts. |

Navigation metadata is centralized in [`src/data/relationshipIndex.js`](src/data/relationshipIndex.js). That module holds **navigation + search metadata only** — the full educational content stays in the components above. It exports:

- `claritySectionIds`, `patternSectionIds`, `practiceSectionIds` — the authoritative routable `?section=` IDs per tab. `resolveOwner(section)` maps a section to its owning tab, and [`src/lib/relationshipRouting.js`](src/lib/relationshipRouting.js) builds on it: `resolveSection(section)` returns the `{ tab, sub }` the hub renders, and `sectionForTab(tab)` is the `?section=` value that opens a tab's own index.
- `relationshipSections` — curated nav entries (`{ id, title, category, owner, section, summary, tags }`) that back the overview chips and global search.
- `relationshipCategories` — the overview categories with their clickable topic chips, derived from `relationshipSections`.
- `relationshipSearchEntries` — generated global-search entries (see below).

Each section id must appear in exactly one owner's `*SectionIds` list so a `?section=` value never routes ambiguously.

**The URL owns the hub's navigation state.** Every screen inside the hub — each tab, each Clarity concept, each pattern, each Practice tab — has its own `?section=` value, and the components derive what they render from it rather than keeping their own copy. Tab switches push a new URL through `onNavigate`, so each step gets a browser history entry and back/forward, refresh, and shared links all land on the screen the visitor was actually looking at. A control that changes what is on screen without publishing a `?section=` breaks that; [`src/lib/__tests__/relationshipRouting.test.js`](src/lib/__tests__/relationshipRouting.test.js) pins the resolve/round-trip contract.

### How to add a Clarity topic

1. Append a concept object to the `concepts` array in [`RelationshipClarityPortal.jsx`](src/RelationshipClarityPortal.jsx). Give it a stable kebab-case `id`, a `group` (one of `CONCEPT_GROUPS`), and the fields for its render type — reflection (`question`/`explanation`/`fear`/`secure`/`practice`), `redflag: true` (`flags`/`green`), or `inventory: true` (`intro`/`items`). Optional `note` renders a grounding/safety callout.
2. Add the same `id` to `claritySectionIds` in [`relationshipIndex.js`](src/data/relationshipIndex.js) so its deep link routes to the Clarity tab.
3. To surface it as an overview chip, add a `relationshipSections` entry with `owner: 'clarity'` and `section: '<id>'`.

### How to add a Pattern

1. Append a pattern object to `relationshipPatterns` in [`src/data/relationshipPatterns.js`](src/data/relationshipPatterns.js). Each pattern is its own page, so it needs a stable kebab-case `id`, `name`, `kicker`, `icon`, `color`, `keyInsight`, `intro`, `items` (`{ label, desc }`), `whyItForms`, `practices`, `reflection`, `related` (`{ id, label }` pointing at other routable sections), and optionally `note` (safety callout) and `sources` (`{ label, url }`). `RelationshipPatterns.jsx` renders the library and the detail page from that data — there is no content to add to the component.
2. Add the `id` to `patternSectionIds` in [`relationshipIndex.js`](src/data/relationshipIndex.js) so `/relationship-hub?section=<id>` opens the page. [`src/data/relationshipPatterns.test.js`](src/data/relationshipPatterns.test.js) fails if you skip this, or if a `related` entry points at a section nothing owns.
3. Optionally add a `relationshipSections` entry with `owner: 'patterns'` for an overview chip.

### How to add a Practice section

1. Add a tab to `PRACTICE_TABS` in [`RelationshipPractice.jsx`](src/RelationshipPractice.jsx) and render it from `renderTab()`. The tab id is the `?section=` value, and switching tabs publishes it.
2. Add the tab `id` to `practiceSectionIds` in [`relationshipIndex.js`](src/data/relationshipIndex.js) so `/relationship-hub?section=<id>` opens that tab.
3. Optionally add a `relationshipSections` entry with `owner: 'practice'`.

### How relationship sections enter global search

`relationshipIndex.js` maps `relationshipSections` to `relationshipSearchEntries` (`{ id, portalId: 'relationshiphub', section, title, summary, tags, lens }`). [`src/data/searchIndex.js`](src/data/searchIndex.js) spreads that array into the global index, so any curated section is searchable automatically. Titles carry a `— relationship lens` suffix so terms shared with the Psychology portal (e.g. *attachment*) stay distinguishable in results.

### How dictionary entries link to canonical Hub content

Short dictionary entries in [`src/data/spiritualTopics.js`](src/data/spiritualTopics.js) (Forms of Love, Compatibility, Consent, Codependency vs Interdependence, Relationship Grief, Closure, Trust Repair, Reconciliation, …) stay concise and point to the canonical section via `portalLinks: [{ portalId: 'relationshiphub', section: '<hub-section-id>', label }]`. Do **not** copy full Hub content into the dictionary — link out instead.

## Spiritual Topics & Dictionary (`/topics`)

The Topics portal is a **data-driven concept library**. It exists to make the app easier to navigate — organizing the ideas that live across Neville, the Relationship Hub, InnerAtlas, the Chakra Visualizer, and other portals into searchable, cross-linked topic pages — *without* re-hosting that content. Deeper dives always link out to the owning portal.

### How topic data is structured

Every topic is one plain object in [`src/data/spiritualTopics.js`](src/data/spiritualTopics.js). That module imports nothing (no components, no portal catalog, no search index), so it stays a pure content module and can be spread into the search index without a circular import. Key fields:

| Field | Purpose |
|-------|---------|
| `id` | kebab-case slug; also the `?section=` deep link (`/topics?section=receptivity`) |
| `title`, `summary`, `category` | card + header copy (`category` is one of `TOPIC_CATEGORIES`) |
| `type` | `'concept'` or `'comparison'` (comparisons render through the same detail view) |
| `definition`, `keyIdea` | 1–2 paragraphs + the single core idea |
| `distinctions` | `[{ label, explanation }]` — carries the "X vs Y" content |
| `signs` | `{ balanced: [...], imbalanced: [...] }` |
| `practices`, `reflectionQuestions` | small concrete exercises + prompts |
| `relatedTopicIds` | ids of other topics (rendered as related-concept links) |
| `portalLinks` | `[{ portalId, section, label }]` — links into existing portals |
| `tags`, `lens` | search keywords + the display lens |
| `note` | optional grounding / safety / interpretation note |

### How to add a topic

Append one object to the `spiritualTopics` array — **that's the whole change.** No routing, component, or search edits are needed: the deep link and the global-search entry are generated automatically.

```js
{
  id: 'example-topic',
  title: 'Example Topic',
  category: 'Inner Foundation',       // one of TOPIC_CATEGORIES
  type: 'concept',                    // or 'comparison'
  summary: 'One sentence shown on the card and in global search.',
  definition: ['A short paragraph.', 'Optionally a second.'],
  keyIdea: 'The single thing to remember.',
  distinctions: [{ label: 'X vs Y', explanation: '…' }],
  signs: { balanced: ['…'], imbalanced: ['…'] },
  practices: ['…'],
  reflectionQuestions: ['…'],
  relatedTopicIds: ['self-trust'],
  portalLinks: [{ portalId: 'inneratlas', section: 'self-trust', label: 'Self-trust' }],
  tags: ['example', 'concept'],
  lens: 'Reflection',
}
```

### How to create an internal portal link

Use a `portalLinks` entry with a **real** `portalId` and `section`. At render time the detail view calls the app's `onNavigate(portalId, { section })` — the same navigation contract every portal uses — so it deep-links correctly and keeps browser history working. Do **not** hardcode a URL. Confirm the `section` value against the target portal's existing section IDs (grep the portal or `src/data/searchIndex.js`) before adding it.

### How search entries are generated

`spiritualTopics.js` exports `spiritualTopicSearchEntries`, one `{ id, portalId: 'topics', section, title, summary, tags, lens }` per topic. `src/data/searchIndex.js` spreads that array into the global index, so searching a term like `receptivity` or `sovereignty` returns the topic page and opens it via `/topics?section=<id>`.

### Topic entry vs full portal section

A **topic entry** is a concise concept guide (definition, comparison, a few practices) that lives entirely in data and links out for depth. A **full portal section** is a rich, interactive experience inside a dedicated React portal (Neville's SATS tool, InnerAtlas's neurotransmitter pages, etc.). When a concept already has a real home, add a *topic* that links to it rather than copying the section.

## Persistence

The Topics portal remembers recently viewed topics under `sacred-pathways:recent-topics` (key prefix `sacred-pathways:`). Nothing is sent anywhere — it's local-only progress for a smoother return visit.

Settings stores the prayer and affirmation library under `sacred-pathways:library:prayers` and `sacred-pathways:library:affirmations` — your own entries, your edits to the shipped ones, and the ones you removed. Same local-only deal: clearing site data returns the lists to what the app ships with.

The home page used to keep a recent-portals list of its own. That UI is gone, so the writes and readers behind it were removed rather than left storing data nothing reads; `getRecentTopics`/`recordTopicVisit` are what remain in `storage.js`.

## Content safety

Every portal carries a contextual safety note:

- **Chakras / InnerBalance / Psychology** — symbolic wellness framing, not medical or psychiatric advice.
- **Astrology** — symbolic framework for self-reflection, not prophecy or diagnosis.
- **Biblical / Dante / demonology** — historical, literary, and symbolic study material, not religious authority.

If any content raises concerns about your physical or mental health, consult a licensed healthcare professional.

## Known limitations

- Content is English-only
- No user accounts; only local persistence (`localStorage`)
- Stretch image links open Google Images — results are not curated by this app
- No offline service worker yet

## Roadmap ideas

- Favorites / saved reflections per portal
- Journal export (PDF / Markdown)
- More reflection lenses (seasons, doshas, Enneagram)
- Dark/light mode toggle
- i18n support
