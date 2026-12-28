# Study Squad 2026.12.28-2 · The Crime book lives in the hall's bookcase

1. The Crime book is now a **real book in the bookcase** of the study hall: second row, first from the left, red with
   gold bands and a small tag with its name. Tap it → Read or DOWNLOAD PDF. Every new topic adds the next book beside it.
2. The separate shelf card under the hall scene is gone.

---

# Study Squad 2026.12.28-1 · Speaking topics never close

1. **The Speaking Corner is open again.** The Crime topic had closed on 21 Nov, so everyone saw "NO CASE THIS WEEK".
   A topic now opens on its start date and **stays open**: record Part 1 and listen back whenever you like.
2. When there are two topics or more, tabs under the stage let you switch between them. The newest one opens first.
3. The page no longer shows the week's dates, and voices no longer depend on the end of the week.
4. Part 2, Part 3 and the word tests are still to come: their buttons say so.

---

# Study Squad 2026.11.16-4 · Speaking Corner, part 2: record Part 1 and listen back

1. **The stage**: the Speaking Corner opens on the stage with you at the mic. While you record, the ON AIR sign
   lights up.
2. **Part 1 · 6 quick questions**: tap the mic and answer out loud. A timer, a live waveform and a bar with the
   sweet spot (0:20–0:30) show while you talk; it stops by itself at 0:40. Listen to your answer, Redo it, or Skip
   a question. The first tap asks for the microphone; if it's blocked, the app tells you how to allow it.
3. After the last question: **6 / 6 ANSWERED** with your total and average time, play each answer, "Redo one",
   then **SEND TO SQUAD**. Sending stamps your case file (1/6). Unsent answers stay on your phone even if you close
   the app.
4. **Listen back**: your answers (with "save my voice" to keep a file) and the squad's answers, newest first.
   Voices download only when you press play. Voices are kept for 2 weeks after the week ends.
5. Zinat: the voices need a **new database rule**: see CLAUDE.md rule 2. Publish it **before** merging this.

---

# Study Squad 2026.11.16-3 · Books live only on the shelf

1. The Speaking Corner no longer has a "Read the book" button. **A book opens only from the shelf in the study hall**:
   tap its spine, then Read (or DOWNLOAD PDF).
2. Messages in the Speaking Corner now point to the shelf.

---

# Study Squad 2026.11.16-2 · Sign-in says what is really wrong

1. If the app can't sign in, it now says **why**. Only a network problem shows "is your VPN on?". If Anonymous
   sign-in is off in the Firebase console, it says so (with the error code), so nobody hunts for a VPN problem.

---

# Study Squad 2026.11.16-1 · Speaking Corner, part 1: the case file, the book and the shelf

1. **SPEAK is no longer "coming soon".** It shows this week's case file (Week 1 · CRIME, 0/6 to close the case),
   the three speaking parts, the three word tests and who has closed the case. Recording and tests come in the next
   updates: for now their buttons say so.
2. **Read the book any time**: "Read the Crime book" opens the flip-book full screen. Swipe page by page; the PDF
   button on top downloads it. Back closes the book.
3. **The squad shelf** sits under the study hall: one book per week, NEW on this week's. Tap it to see what's inside,
   read it or download the PDF.
4. Weeks come from `content/weeks/` (listed in `content/weeks/index.json`, which `tools/book/build_book.py` now
   writes). A new week = a new JSON file + its book, no code change.
5. Tests: every week file is listed and has its book; hub, reader, PDF, shelf and Back are checked.

---

# Study Squad 2026.11.14-1 · Safer database: every phone signs in first

1. **The app now signs in to Firebase before it reads or writes anything** (anonymous sign-in: no name, no
   password, nothing to type). Nobody sees a difference, but it lets us lock the database to the app only.
2. If sign-in fails (usually no VPN), the app says "Can't sign in — is your VPN on?" and tries again every 5 seconds.
3. Zinat, after this version is on **every** phone: turn on Anonymous sign-in (Firebase console → Authentication →
   Sign-in method) if it is not on yet, then publish the new rules from CLAUDE.md rule 2.
4. Tests: the fake database now refuses reads and writes without a signed-in user, like the new rules.

---

# Study Squad 2026.11.13-1 · Ghosts on the board and the shelf · Arian's mole

1. **Ghosts can write on the room board** (above the study hall). Their line is signed with their name and a
   little ghost. Same limits as everyone: English, 40 letters, 20 a day.
2. **A ghost can hide behind things on the bottom shelf** of the bookcase: drag yourself onto a cup, the plant,
   the clock… and you slip behind it, with only your head and eyes peeking over the top.
3. **Arian has a mole** next to his moustache, on his right cheek (both his normal and his ghost picture).
4. Fix: the board now shows new lines while it is open.

---

# Study Squad 2026.11.11-12 · New app icon + opening animation

1. **New app icon** (the pixel note ball on purple) in every size: 180 (iPhone), 192, 512 and 1024.
   Phones that already have the app on the home screen keep the old icon until it is removed and added again.
2. **Opening animation**: when the app opens, the note ball flies in and opens into "THE STUDY SQUAD" (3 s).
   Tap to skip. If a phone won't play it (e.g. iPhone in Low Power Mode), the last picture shows for a moment.
   The home-screen app now starts on the same purple, so the opening is one smooth piece.
3. Settings gear: smaller and clearly a gear. PROGRESS icon: bars in the skill colours (blue, pink, green).

---

# Study Squad 2026.11.11-11 · Pixel icons everywhere

1. Every icon in the app is now pixel art, like the rest of the app: no more phone emoji.
   New pixel icons: pencil, settings gear, close ✕, tick, notepad, lock, finish flag, bell, light bulb, envelope,
   calendar (PLAN), chart (PROGRESS), download, star, pizza, party hat, lantern, ghost.
2. Messages at the bottom of the screen (toasts) use words only.
3. CLAUDE.md has a new "Design system" section (colours, fonts, icons, tabs, where things go on ME).
   The tests now fail if an emoji icon comes back.

---

# Study Squad 2026.11.11-10 · ME: clearer tabs, MY BANDS, weekly tests + to-do

1. ME has two tabs: **🗓 PLAN** (what I'm going to do) and **📈 PROGRESS** (what I've done). The open tab is lavender
   and raised, so you always see where you are.
2. **PLAN** has two parts, underlined under the tabs, edited in place (no other page opens):
   - **MAIN GOAL**: exam date, target band, mock exams, practice-test target, hours a day.
   - **WEEKLY PLAN**: ‹ › to change week, **PLAN NEXT WEEK** on top, then
     1 Daily goal · 2 Each day · 3 **Tests this week** (+ CHOOSE THIS WEEK'S TEST: it goes straight into PRACTICE TESTS)
     · 4 **To-do this week** (add, tick, delete; saved right away) · SAVE. Next week is filled in from your main goal.
3. **PROGRESS**: weeks to IELTS + studied / tests done / days goal hit · **This week** (hours, planned tests, to-do
   done; tap → day by day) · Where your time went · MY ROAD · **📝 Practice tests**.
4. **Practice tests** says what to do: 1 do a Cambridge test · 2 tick the parts you did · 3 add your score
   (✎ add score in PRACTICE TESTS). ADD A TEST and ALL TESTS are right there.
5. **MY BANDS** (new): tap ▾ to open a chart of your band in Listening, Reading, Writing, Speaking and overall.
   Three tabs: **WEEK** and **MONTH** (the average of each week / month) and **ALL** (every test ● and mock ■).
   L and R scores out of 40 become bands with the usual Academic tables. Tap a point to see its bands.
   Also on top of the PRACTICE TESTS page.
6. Mock exams are planned only in MAIN GOAL.
7. My study time (fix a day, start fresh) moved to **Settings (⚙)**. Ghost guests and the clean-up are there too,
   only for Zinat.

---

# Study Squad 2026.11.11-9 · ME: PLAN | PROGRESS

1. ME has two tabs: PLAN (what I'm going to do) and PROGRESS (what I've done).
   (First version; 2026.11.11-10 above finishes it.)

---

# Study Squad 2026.11.11-8 · Back button

1. Back (the phone's back button or the swipe from the screen edge) now stays inside the app:
   - a sheet or window that is open (note, mailbox, cups, board, study sheet, mock, plan, tests…) closes first;
   - on CLIMB, STUDY HALL, ME, SPEAK or any page inside ME, Back returns to HOME;
   - on HOME, Back leaves the app as usual. On the start screen, Back from the PIN or ghost step returns to the tiles.
2. In-app ‹ back and ✕ buttons step the history back too, so Back never needs pressing twice.

---

# Study Squad 2026.11.11-6 · Fix my data

1. ME → **My study time**: the days of this week (Saturday → today) with their time. Tap **edit** to correct a day.
   Only your own days, only this week, at most 12 hours a day. Not while your timer is running.
   Skills: if you add time, the extra shows as "untagged"; if you lower it, every skill shrinks by the same share.
   The "What I studied" list keeps its original lines.
2. **Start fresh from today** (with a confirm step): deletes your own study time, skills and log lines before today.
   Goals, plans, tests and mocks stay. Your road starts today, and your days before it are not empty spots on the climb.
3. Every edit or fresh start posts a short line on the room board, e.g. "Farzad edited Monday: 1h 20m → 2h 05m".
4. Zinat only: **Clear history before 7 Nov**, for everyone. Shows how many days, entries and log lines it will delete,
   asks for a backup first (Firebase console › Realtime Database › ⋮ › Export JSON, or ⬇ Download backup here),
   and deletes only data dated before Saturday 7 Nov. Everyone's road then starts on 7 Nov.
5. Ghosts can't do any of this.
6. Edits can change this week's climb, lanterns, empty spots and cup.

---

# Study Squad 2026.11.11-4 · Update fix

1. Fix: after tapping UPDATE some phones showed a white page with an empty red bar. The new index.html was running
   with the old assets.js still in the phone's cache. assets.js now carries the version in its address, and UPDATE
   refreshes it before reloading.
2. Fix: the error bar now shows its message even when the app fails during startup.
3. Fix: creating a new ghost was refused by the database rules (it wrote the whole ghost list); it now writes only its own spot.

---

# Study Squad 2026.11.11-3 · Ghost touches

1. A ghost dropped on the rug slips under it: only the top of its head and its eyes peek out (now and then it bobs).
   New ghosts appear in front of the table, not under the rug.
2. The ghost-name field in the note is now a small dashed line under TO, with a tiny ghost next to it.
3. A note thrown to a ghost that is in the hall flies to the ghost and sticks to its body (up to 3 balls show).
   A ghost's note to one of the six flies from the ghost to that person's desk.

---

# Study Squad 2026.11.11-2 · Ghost guests

Replace these files in the GitHub Pages repo: index.html, assets.js, version.json (and this CHANGES.md).
This version includes everything in 2026.11.11-1 (below).

## Ghost guests (up to 10 friends outside the six)
1. A tiny grey ghost sits under the six tiles on the start screen. Tap it to come in as a ghost.
2. NEW GHOST: pick a name (2–14 letters, not one of the six, not taken), your own password (4+ characters)
   and your colour from 10. Colours other ghosts already have are greyed out. At most 10 ghosts.
3. I'M BACK: the ghost's name (capital letters don't matter) + password. The phone remembers the ghost until you tap Leave.
4. Ghosts see every page through Zinat's eyes, read-only. Any change (timer, goals, board, lanterns, settings…)
   is blocked with "Ghosts can look, but not touch."
5. Ghosts can send notes to any of the six or to another ghost: 5 notes a day. Their notes are signed under the text
   with their name and a dot in their colour.
6. The six send a note to a ghost by typing its exact name under TO (capital letters and extra spaces don't matter).
   There is no list: when the name matches, a dot in the ghost's colour appears and the note can be sent.
7. A ghost has its own mailbox: MAIL in the hall shows the ghost's notes, never Zinat's.
8. Ghosts float over the rug in the hall with a small name under them. A ghost can drag itself with a finger;
   everyone sees where it lands. A ghost whose phone hasn't checked in for 3 minutes disappears from the hall.
9. Only Zinat can let a ghost go: ME → Ghost guests → Let go (tap twice). The ghost's notes go with it, and its phone
   is sent back to the start screen.

Note on safety: PINs and ghost passwords are checked on the phone, and the database itself is still open.
Before sharing the link with people outside the squad, lock the database (Firebase Anonymous Auth + Security Rules).

---

# Study Squad 2026.11.11-1

Replace these files in the GitHub Pages repo: index.html, assets.js, version.json (and this CHANGES.md).
Phones on the old version see the "new version" banner within 5 minutes.

## THE CLIMB · together (no more race)
1. Six wooden steps: Sat (bottom) → Thu (top). Friday has no step: it is party day.
2. At 4 AM everyone stands on the same step. Reach your own goal for the day (floor 30 min) → you climb that day's step.
   Until then you wait one step below, dimmed (on Saturday morning: on the floor).
3. Didn't reach it? At 4 AM a faint unlit lantern takes your place on that day's step and you move up with everyone.
4. A step lights up when at least 3 of 6 climbed it.
5. Removed from CLIMB: trail map, players grid, pairs, START button.

## Lanterns
6. Study double your goal on a day (Sat–Thu) → you earn a lantern. It hangs from the front of the table at your seat
   in the study hall until you give it.
7. Hang it on a friend's faint unlit lantern from the last 2 days (tap the blinking one, or pick from the list) and confirm:
   it lights up and that day counts as reached for your friend. It can't be undone. Each person can receive one a week.

## The week's result (counted on Friday)
8. Empty spots = faint unlit lanterns nobody lit, for everyone who has joined.
9. 3 or fewer → FRIDAY ROOFTOP for all six of us, and a gold cup on the shelf that Friday.
10. 4 to 6 → no party, a silver cup on the shelf. More than 6 → no cup.
11. Four bulbs over the roof: one goes out for every empty spot. The status card says "on track", "lanterns can still save
    the party" or "no party this week". Anyone can write the Friday plan; it shows on the rooftop sign.

## Friday Rooftop
12. Neon sign, two strings of lights, confetti, movie screen + projector, tall speaker with music,
    long table with pizza and goblets; the six of us standing behind it.

## Squad cups
14. Gold or silver cups (see 9–10) go on the bottom shelf of the study-hall bookcase on Friday.
15. The first cup (gold) stands in the middle under a brass plaque: "FOR FRIENDSHIP & COMPANIONSHIP". It is there from the start and stands for the first week (week of 7 Nov): that week adds no second cup.
    Earned cups start with the week of 14 Nov (first one possible on Friday 20 Nov).
16. Ten small things keep the shelf company until cups take their place, left to right:
    Cambridge books, hourglass, plant, photo of the six of us, glass of tea, globe, candle, radio, word books, alarm clock.
17. Tap the shelf → the list of all cups (week, gold/silver, empty spots, Friday plan). Cups are computed from the study data; nothing new is stored.

## Study hall
18. Desk lamps: a green banker's lamp beside every seat (all on the right of the chair), lit when that person reached today's goal.
19. A small hand-knotted Persian rug under the table (medallion, corner pieces, rosette border); the old green rug is gone.
20. Spirits: from your planned start time (profile) a mint spirit of you floats over your empty seat.
    It leaves when you sit down (studying or paused), reach today's goal, or the day ends (4 AM).
    No start time → no spirit. No spirits on Friday. A start time after midnight still belongs to that day.
21. Notes live inside the room: a small writing table (paper, inkwell, quill) = WRITE; a wooden letterbox = MAIL.
    When mail waits, a letter peeks from the slot, the red flag goes up and wiggles, and the count shows on the brass plate.

## New Firebase data (under squad/, old data untouched)
lanterns/{weekStart}/{receiverId} = {from, day, at}
party/{weekStart} = {text, by, at}
If your database rules list allowed paths, allow these too.
