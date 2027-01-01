# LIGA Thru Ages

An Electron fork of the Counter-Strike esports manager sim LIGA, played across every era of CS. The owner (InsaneToe) and
players care about realism, era accuracy and numbers that are always right, in a world that reacts to what happens.
Players build and share rosters, so their saves matter more than anything else here.

**Standing instruction:** if you notice a bug while working on something else, fix it too.

## Hard rules

- **Never change saved player data on load.** Don't write a migration that changes overall, skills, potential or
  aggression in existing saves without asking the owner first. A new scale or formula goes to new worlds only, or is
  opt-in. (Version 0.8.0 rescaled every overall, upset players, and had to be undone in 0.8.1 with `ovrRestore()`.)
  Migrations that fix derived data (awards, cached results, labels) are fine. Each one runs once behind an `S.xxxV` flag
  in `normalize()`.
- Twitch, AI, Discord-bot and voice tokens stay in localStorage. They never go into a save.
- Skins are local-only (`sv_lan 1`).
- RCON only ever sends sanitized `say`, `bot_difficulty`, `bot_add_t|ct`, and `humans_join_team` / `mp_humanteam` with
  CT, T or any.
- Co-op games always run with `-insecure`.
- Discord bot messages always set `allowed_mentions: {parse: []}`.
- The AI writing features (news, interviews, casters) must never write words for the user's own players. Describe what
  they did; don't quote them.
- There's a Discord access code for one feature. Only its PBKDF2 hash is stored. Never put the code itself in code,
  comments, notes or the README.
- Don't reproduce FACEIT, ESEA or HLTV logos or brand marks. Match the style only.
- Don't quote song lyrics or copyrighted text in game content.
- Don't commit secrets. Don't push tags (the release workflow creates them).

## Layout

- `app/index.html`: **the whole game**. It's one large file (about 18,600 lines). The code is the
  `<script id="app">` block. Edit it with targeted replacements and check that each replacement matched exactly once;
  don't rewrite big parts of it.
- `main.js`, `preload.js`: the Electron main process and IPC (saving, slot backups, `league:saveSync`).
- `launcher/`: the game launcher.
  - `match.js` writes configs and bot profiles for CS2, CS:GO, CS:S, CS 1.6 and CZ.
  - `games.js` holds the game definitions.
  - `broadcast.js` is the stream overlay; it has `OVERLAY_BUILD`.
  - `discordbot.js` is the Discord bot, including slash commands like `/pickem`.
- `test/run.js`: the launcher test (`npm test`).
- `tools/`: checks for the app (see Testing).
- `build/`: **stale**. These are old fragments, untouched since 0.5.14. Don't edit them; `app/index.html` is the live code.
- `.github/workflows/`: builds the Windows installer and portable exe on every push to `main`. It publishes a release
  when `package.json` has a version with no release yet.
- `.github/release-notes.md`: the notes for the release.

### Inside app/index.html

- `S` is the whole world state (the save). `fresh()` makes a new one. `normalize()` runs on load and holds the migrations.
  - Watch out for the temporal dead zone: `normalize()` runs before some `const`s are defined, so use plain inline
    checks there.
- `commit()` saves and re-renders. `render()` is `withMemo(render0)`. `VIEW` is the current page and `UI` holds view state.
- `ACT` holds the click handlers. Buttons use `data-a="name"` plus data attributes, and the handler gets them as `d`.
- Two caches:
  - `CACHE` (a Map) is cleared on commit. Keys usually include `today()`.
  - `smemo(key, fn)` memoizes a value for one `withMemo(...)` pass. Wrap heavy loops and ticks in `withMemo`.
- Days:
  - `today()` returns an ISO date. `dn(iso)` turns it into a day number and `fromDn(n)` turns it back.
  - `advanceTo(iso)` simulates up to that date.
  - Daily hooks go in `dayStart(iso)`, each in its own `try/catch`.
  - Monthly things go in `monthlyTick`.
- News and messages:
  - `addNews(text, kind, {pid, team})` posts a news item.
  - `inboxAdd({from, subj, body, kind, ref})` sends a message to the career player; it does nothing without one.
  - `ask(text, yes, label)` shows a confirm dialog.
- Lookups:
  - The career player is `S.career.pid`. `pl(id)` returns a player and `tm(id)` returns a team.
  - `starters(T)`, `benchOf(T)` and `lineups(t, m)` give lineups.
  - `vrs(iso)` returns the ranking for that date.
  - `eventMvp(t)` and `eventMvpRows(t)` pick event MVPs.
  - `suggestMoves()` / `S.sugg.list` hold roster suggestions.
  - `interestedTeams(pid)` lists the teams that would want a player.
- **Before adding a function, grep for its name.** Two new functions have already collided with existing ones
  (`mapLine`, `pugBan`).
- Big worlds have about 14,000 players, so avoid loops over all players on every render or every day. Filter first,
  cache, or run weekly.
- Debugging: `window.__cslm.vT.dbg('name')` evaluates any name in the app's scope, from the page or from tests.

## Testing

Run both checks before every commit:

```
node tools/check_syntax.js                              # must print OK
python tools/smoke_test.py 2025-03-01 2025-04-20        # must print ERRS []
```

For a specific change, write a small JS expression and run it against a sample world:

```
python tools/run_js.py 2025-03-01 path/to/check.js
```

See `tools/examples/rumours.js` for an example.

- The Python tools need `pip install playwright`. If Chrome isn't installed, also run `playwright install chromium`.
- Test with a world that has history: simulate forward first.
- Check real numbers, not just that nothing threw an error.
- To run the game itself: `npm start`, or `Run from source.bat`.

## Releasing

Every change ships as a full release (no pre-releases) from `main`. The installed app updates itself from a plain
version number.

1. Bump the build string in two places so they match:
   - `appBuild()` in `app/index.html`
   - `OVERLAY_BUILD` in `launcher/broadcast.js`

   The format is `'2026.12.31-N'`; increase N.
2. Bump `"version"` in `package.json`, e.g. 0.9.6 to 0.9.7.
3. Update `.github/release-notes.md`. **Keep only the last 3 versions, combined under one heading.**
   - The first line is `> **Version X.** The app updates itself from 0.5.1 on. On 0.5.0 or a test build, install this
     one by hand once.`
   - Then `## New in this update`, then one `###` section per topic. The newest goes on top.
   - Drop the sections of the version that falls out of the last 3.
4. Update the one README block `- **New in this update (A to B):**`. Its sub-bullets cover the same 3 versions. It sits
   just before `- **Benched players can win their spot back`.
5. Write the notes for players: plain words, what changed and why it matters to them. Leave out internal tweaks the
   owner asks to keep out of the notes.
6. Commit with a message like `0.9.7: <what changed>`, then push `main`.
7. The workflow builds and publishes `v<version>` with `LIGAThruAges-Setup-<v>.exe` and `LIGAThruAges-Portable-<v>.exe`.
   It takes about 5 to 10 minutes. You can check progress at
   `https://api.github.com/repos/InsaneToe/Liga-Thru-Ages/releases/latest`.
   - If the Windows runner gets stuck in the queue, push an empty commit to start it again. The workflow won't publish
     twice if the release already exists.

## Working with the owner

- The owner reports bugs from play, often with screenshots, and usually about their own save. Find the root cause in the
  code, not just the symptom.
- If old saves hold data that was saved while a bug was live, fix it with a one-time migration. Remember the hard rule:
  never touch player ratings.
- Keep explanations short and concrete: what was wrong, what changed, and what they'll see.
