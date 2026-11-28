# CS League Manager (desktop)

Build your own Counter-Strike world: teams, players, seasons, Swiss-stage Majors and tiered events, VRS rankings and Player of the Year. Then play any map out with bots in **CS 1.6, Condition Zero, CS: Source, CS:GO or CS2**, and the score and every player's stats are filled in automatically.

The game launcher is based on [LIGA Esports Manager](https://github.com/playliga/prototype) and uses LIGA's [plugin package](https://github.com/playliga/plugins).

## Requirements

- Windows 10 or 11
- [Node.js 22 LTS](https://nodejs.org/) (only needed to build or run from source)
- Steam, with the games you want to use installed

## Run it

```bash
npm install
npm start
```

To build a Windows installer (`dist/CS League Manager Setup.exe`):

```bash
npm run dist
```

## First-time setup (in the app)

1. **Settings → Game installs & LIGA plugins**
   - Click **Detect** next to each game you own, or use **Browse…** to pick its folder.
   - Click **Install from GitHub** to download LIGA's plugins. If LIGA Esports Manager is already installed, its plugins are found and used automatically.
2. Create teams and players (or **Generate a sample league**), then create tournaments.

## Playing a match in game

1. Open a match. In a map's row, click **Play in game**.
2. Pick the game and click **Launch**. The app:
   - backs up the game files it is about to change,
   - copies LIGA's server plugins and configs into the game folder,
   - writes both lineups into `botprofile.db` (each player's skill, aggression, reaction time, teamwork, aim and weapons) and the bot list,
   - for CS2, packs the bot profiles into `overrides/liga.vpk` and adds it to `gameinfo.gi` (CS2 ignores a loose `botprofile.db`),
   - starts the game on the map with live logging to the app.
3. In game you spectate. Type **`.ready`** in chat to go live.
4. When the map ends, the result appears in the match window. Check the player mapping and click **Use this for map N**.
5. Your original game files are restored automatically, even after a crash (on the next start).

Raw logs of every launched match are saved in the data folder (`File → Open data folder`, then `match-logs`). You can re-import them with **Import log**.

## Match rules, buying and career mode

- **Settings → Match rules:** pick MR12, MR15, MR8 or Custom, then fine-tune overtime, money, freeze time, round time, buy time and bomb timer. You can also turn friendly fire and free defuse kits for every CT on or off; free kits only work in CS:GO and CS2. These rules apply to simulated maps and to launched matches.
- **Settings → What bots may buy:** untick weapons to ban them. In CS:GO and CS2 they are banned outright (`mp_items_prohibited`). In 1.6, CZ and Source a weapon group is switched off when nothing in it is ticked. Banned weapons are also removed from every bot's preferences.
- **Career:** open a player and choose **★ Play as this player**, or pick one on the Career tab. The Career page shows your matches, results, ratings and trophies. When you launch one of your team's matches, tick **Play as … yourself**: your bot sits out, you join your team in game, and your stats are credited to your player. Switch players or stop at any time.

## Your world

- **Time:** as time passes:
  - players develop each month: young players grow toward their potential (faster when they play matches and pugs), players peak around 24–27, then decline, faster after 30;
  - pugs are played each week;
  - each new season, some veterans retire and new prospects appear.
- **The calendar is fixed:** the in-world date only moves when you press **+1d / +1w / +1m** (or Next day on the Overview).
  - Tournaments start on their date, and every team plays one series per day: the first match day is the start date, then one more day per round or bracket match. The next stage starts the day after the previous one ends.
  - Matches can't be opened before their day. When a day passes, the rest of that day's matches are simulated; switch this off in Settings to play everything yourself.
  - Time stops on any day your career team plays, so you always play (or choose to simulate) your own matches.
  - **Copy last season's calendar** on the Tournaments page brings the previous year's events into the new year.
- **Eras:** the world's start date picks the game. 2000–2008 is CS 1.6 and 2009–2012 is CS: Source, both with ESEA pugs; 2013–2023 is CS:GO and 2024 onwards is CS2, both with FACEIT. The game changes automatically as the years pass (you can switch this off), and MR15 or MR12 rules follow. Everyone starts pugs at the baseline: ESEA rank C or 1,200 FACEIT Elo.
- **Countries and regions:** every player has a country with a real flag. A team's region (Europe, Americas, Asia or Oceania) comes from where its starters are from, using Valve's plurality rule. A team's flag is its home country if you set one, otherwise the nationality most of its starters share, otherwise its region.
- **Profiles:** click any team or player.
  - Team pages have a world-ranking sidebar, the roster banner, titles, and tabs for Roster, Matches, Events, Achievements, History (roster timeline and transfers) and News, plus rank history, the last 5 matches and prize money.
  - Player pages cover skill and potential, skill history, career spells (when they joined, left or were benched), matches, achievements and pug stats.
- **Valve VRS:** a port of Valve's published model (github.com/ValveSoftware/counter-strike_regional_standings): bounty offered and collected from prize money, opponent network, LAN wins, a 6-month window with linear decay, seeding from 400 to 2,000, Glicko with a fixed RD of 75, rosters linked by 3+ shared players, and 5 matches needed to be ranked. Tournaments now have prize pools, a region and a game.
- **Pugs:** ESEA in the 1.6, CZ and Source eras, FACEIT in the CS:GO and CS2 eras. Unsigned players who climb get "scouted" and appear in the scouting report and the news. Your career player can queue pugs. Create open events with the **CPL-style open LAN** template.
- **Names:** player names come from real first and last names for about 25 country groups. Nicknames are styled for the region (Brazilian "-zera" nicks, CIS, Nordic, Chinese, Mongolian and so on), and team names fit their region. No two players or teams ever share a name.
- **Quick generation:** **+1 team / +5 teams** on the Teams page (in the region tab you're viewing), **+10 prospects / +10 free agents** on the Players page, and fuller dialogs for region, country, strength, age and roster style.
- **Pug rules:** pugs are matched within your region (Europe, Americas, Asia or Oceania). If not enough players there are free, you can't queue until they are. Every player has a daily pug limit (8 by default, set in Settings), and nobody pugs on a day their team has a match. Everyone else's pugs are simulated day by day under the same rules.
- **Manual-only players:** add players to "Players you queue yourself" on the Pugs page (or press **Manual pugs** on a player's page). They never play simulated pugs, so you can run several players and their stats come only from games you play. Your career player is always on that list.
- **Playing pugs yourself:** on the Pugs page, **Find a match** puts your career player in a lobby with nine players near their rating. Captains ban maps in turn until one is left, then you play it in game (you join your team; type `.ready`), or simulate it. Your Elo or ESEA points and stats update from the real result. "Simulate today's pugs for everyone else" runs the rest of the ladder for the current day.
- **Maps:** each game has its own real map pool and file names, taken from LIGA (for example, Mill and Strike in 1.6, Freight and Karnak in CZ). Edit the pools in Settings.

## Where things are stored

`%APPDATA%\CS League Manager\`

- `league.json` is your whole league, saved automatically. `league.prev.json` is the previous save.
- `config.json` holds game paths and the plugin folder.
- `plugins\` holds LIGA's plugin package, if installed from here.
- `match-logs\` holds server logs from launched matches.
- `restore-manifest.json` lists game files waiting to be restored.

Use **Settings → Export JSON** for backups. The exported JSON is the same format as the web version, so you can move a league between the two.

## Notes

- **Firewall:** the first launch may trigger a Windows Firewall prompt. The app listens on port 27017 on your local network address to receive the game's log; allow it on private networks.
- **Game updates:** a CS2 update can change `gameinfo.gi`. If launching fails with a gameinfo error, update this app or report it.
- **Maps:** the league uses CS2 map names. For older games they are swapped for an equivalent, following LIGA's table (for example, de_mirage becomes de_cpl_strike in 1.6).
- Only the 10 players in the match are written as bots. Bot difficulty templates follow LIGA's (Easy … Elite), chosen from each player's skill.

## Project layout

| Path | What it is |
| --- | --- |
| `app/index.html` | The league manager UI (same page as the web version; desktop features switch on when `window.cslm` exists) |
| `main.js` | Electron main process: storage, dialogs, IPC |
| `preload.js` | The `window.cslm` bridge |
| `launcher/games.js` | Per-game paths and settings (mirrors LIGA's `GameSettings`) |
| `launcher/steam.js` | Steam and game discovery (registry and `libraryfolders.vdf`) |
| `launcher/plugins.js` | Find or download LIGA's plugin package |
| `launcher/match.js` | Prepare files, launch the game, collect the live log, restore files |
| `launcher/vpk.js` | VPK writer for CS2 |
| `launcher/logs.js` | UDP/HTTP log receiver |
| `launcher/files.js` | Backup manifest and plugin install |
| `test/run.js` | Renders every game's configs into fake installs from LIGA's templates |

Run the launcher test against a checkout of `playliga/plugins` (no game needed):

```bash
node test/run.js path/to/plugins/config path/to/payloads.json
```

## Credits and licences

- Game launching, plugin layout, CS2 VPK approach, bot templates and map table are adapted from **LIGA Esports Manager** by Steve Rivera ([playliga/prototype](https://github.com/playliga/prototype)), licensed under the Business Source License 1.1 (see `LICENSE-LIGA.txt`). Under that licence, this project must not be offered as a paid product that competes with LIGA. It is free and non-commercial.
- LIGA's plugins ([playliga/plugins](https://github.com/playliga/plugins)) are GPL-3.0. They are downloaded at runtime, not bundled.
- Flags come from [flag-icons](https://github.com/lipis/flag-icons) (MIT), bundled in `app/flags`.
- The VRS model is ported from Valve's [counter-strike_regional_standings](https://github.com/ValveSoftware/counter-strike_regional_standings).
