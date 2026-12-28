# Study Squad

A study-together web app for six friends preparing for IELTS (Milad, Shaghayegh, Farzad, Niloufar, Arian, Zinat)
plus up to 10 read-only "ghost" guests. Static site on **GitHub Pages, served from `main`**: merging to `main` = live
on everyone's phone. No build step, no framework. Data lives in Firebase Realtime Database (`study-squad1`).

The owner (Zinat) is learning Git and Claude Code: explain each Git step in one line, in Persian, as you do it.

## Files

| File | What | How to read it |
|---|---|---|
| `index.html` | the whole app: CSS (top ~660 lines), HTML screens, one `<script type="module">` | **~3,200 lines. Never read it whole.** Grep the section header, then read only that range |
| `assets.js` | `window.ASSETS` = pixel art as base64 PNGs + layout numbers | **Never read it.** Lines are huge base64. Grep key names only: `grep -o 'ASSETS\.[a-zA-Z]*' assets.js` |
| `version.json` | `{"version": "..."}`, polled by phones to show the "new version" banner | |
| `CHANGES.md` | release notes, newest on top | |
| `content/weeks/` | Speaking Corner weeks: one `week-NN-<topic>.json` each + `index.json` (the list the app loads). Fields: `SCHEMA.md` | Add a week with `python3 tools/book/build_book.py content/weeks/<file>.json books/` (writes the book and the list) |
| `books/` | `<weekId>.html` (flip-book, shown in an iframe) + `<weekId>.pdf` | Built by `tools/book/build_book.py`; never edit by hand |
| `docs/SPEAKING_SPEC.md` | Speaking Corner spec, built in slices (§8) | `docs/mockups/` = the UI references |
| `tests/smoke.cjs` | smoke tests (headless Chromium) | `npm test` |
| `tests/fake-firebase/` | in-memory Firebase that enforces the live rules | |

Section headers inside `index.html` (grep these: `grep -n -- '-------- \|======== ' index.html`):
data store · time math · session actions · ghost guests · routing · start / sign-in / setup · profile ·
MY GOALS · ME, MY ROAD · PRACTICE TESTS · daily reminder · pixel icons · render: home ·
the climb (together) · notes + board · speaking corner · speaking: stage, recorder, Part 1, listen back · render: hall · events · update check · boot.

## Rules that broke production before (do not repeat)

1. **Bump the version in three places together**, in every PR that changes app files:
   `const APP_VERSION` (top of the module in `index.html`), `version.json`, and `<script src="assets.js?v=...">`.
   Format `YYYY.MM.DD-N`. If they differ, phones run a new `index.html` with an old cached `assets.js` → white page.
   `npm test` checks this.
2. **Database writes must target `squad/<section>/<key>` or deeper**, or `voices/<week>/<member>/<clip>` (speaking
   voices: audio lives outside `squad/` so lists load without it). The live rules refuse writes to `squad` or to a
   whole section (e.g. a transaction on `squad/ghosts`). New sections under `squad/` need no rule change.
   Every phone signs in with Firebase **Anonymous Auth** (`signInAnonymously`) before it touches the database.
   Rules (Firebase console → Realtime Database → Rules), with `voices` added for the speaking recorder:
   `{"rules":{"squad":{".read":"auth != null","$section":{"$key":{".write":"auth != null"}}},"voices":{"$week":{".read":"auth != null",".write":"auth != null && !newData.exists()","$member":{"$clip":{".write":"auth != null"}}}}}}`
   (a whole `voices/<week>` may only be deleted; topics have no end date, so a future clean-up must count from each voice's `at`). Export a JSON backup before any rule change.
   **Publish rules only after the auth version is live on all phones** (a phone still on the old version can't sign
   in, so it would lose all access). Anonymous sign-in must be enabled in Firebase console → Authentication.
   `tests/fake-firebase/` enforces these rules (no reads or writes without a signed-in user).
3. **Change files in place; never replace them wholesale** with copies made elsewhere. Files built from an old copy
   silently undid a merged fix once. Always start from the latest `main`.
4. Anything `index.html` needs at startup from `assets.js` must have a fallback (`A.x || {}`): a missing asset must
   not stop the app from booting.
5. New data under `squad/` must also be added to the `state = {...}` defaults in **both** `makeFirebaseStore()` and
   `makeDemoStore()`, and to the demo seed if the feature needs data to show.

## Design system

- **Pixel art everywhere.** Fonts: Pixelify Sans (titles, numbers, buttons) + Nunito (body text).
  Colours: `--ink #2E2622`, `--cream #F6EBDD`, `--card #FBF3E8`, `--lav #C9B6F2`, `--yellow #F6D772`, `--green #6CCB7E`;
  skills: Listening `#7FB3E6`, Reading `#6CCB7E`, Writing `#F2A3AE`, Speaking `#F6D772`, Vocab `#C9B6F2`, Grammar `#F0A65A`.
  Cards: 2.5px ink border, 18px radius. Buttons: ink border + a 3–5px ink shadow under them.
- **Icons are pixel art, never emoji or a vector icon font.** Use `pi("name", size)` in rendered HTML and
  `<i data-pi="name"></i>` in static HTML; draw a new icon as a row grid in `ICONS` (section *pixel icons*, colours from `PIX`).
  A tick inside a CSS box uses `var(--pi-check)`. Plain-text messages (toasts, hints) use words, no emoji;
  ✓ may appear as a text character there. `npm test` fails if an emoji shows up in `index.html`.
- **Tabs:** top-level switch = `.mx-mtab` (open tab lavender and raised); second level = `.mx-sub` (underlined);
  small filters = `.mx-tabs` (lavender when on). Never two tab bars that look the same.
- **Where things go on ME:** PLAN = what I decide (MAIN GOAL, WEEKLY PLAN). PROGRESS = what happened (this week,
  time, road, practice tests + MY BANDS). Rarely used things live behind ⚙ (Settings).
- Charts: darker steps of the skill colours (`SC_COL`), checked for colour-blind safety; labels in ink.

## Conventions

- Time: Tehran (UTC+3:30); the day flips at **04:00** (`dayKey`, `SHIFT`). The week starts **Saturday** (`weekStart`).
  Friday is party day.
- UI text in English. Pixel style; fonts Pixelify Sans + Nunito.
- Keep changes surgical: edit the relevant function, don't reformat or reorder unrelated code.
- `CUP_START = "2026-11-07"`: the first cup stands for that week; earned cups start the week after.

## Workflow

1. `git checkout main && git pull`, then a branch: `feature/<name>` or `fix/<name>`. One purpose per branch.
2. Make the change. Bump the version (rule 1). Add a section on top of `CHANGES.md`.
3. `npm test` must pass. For a new feature, add a check to `tests/smoke.cjs`.
   In a Claude Code cloud session Playwright is preinstalled: just `node tests/smoke.cjs`.
4. Commit, push, open a PR into `main`. **Never merge**: Zinat checks it on her phone first.
   CI (`.github/workflows/test.yml`) runs the same tests on every PR.

Demo mode: if Firebase can't load, the app runs on local demo data (yellow "DEMO MODE" bar). Tests use this.
