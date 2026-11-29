# CS League Manager (desktop)

Build your own Counter-Strike world: teams, players, seasons, Swiss-stage Majors and tiered events, VRS rankings and Player of the Year. Then play any map out with bots in **CS 1.6, Condition Zero, CS: Source, CS:GO or CS2**, and the score and every player's stats are filled in automatically.

The game launcher is based on [LIGA Esports Manager](https://github.com/playliga/prototype) and uses LIGA's [plugin package](https://github.com/playliga/plugins).

## Co-op (experimental)

Play the same world with friends. One person hosts; everyone else joins with their own copy of the app (same version).

**Host**
1. Open **Co-op**, enter your name, and press **Start hosting** (default port 27050, optional password).
2. Give friends one of the addresses shown (for example `192.168.1.20:27050`).
   - Same house / LAN: works as is.
   - Over the internet: forward **TCP 27050** on your router to your PC and give friends your public IP, or use a virtual LAN (Tailscale, ZeroTier, Radmin VPN) and give them that address.
   - For matches they play in game, they also need to reach your game server: **UDP 27015** (forward it too, or use the virtual LAN). If you use a virtual LAN, pick its address under "Game server address for matches".
3. You control everything: time, tournaments, teams, transfers, settings. Your app is the only one that saves the world.

**Guest**
1. Open **Co-op** → **Join a game**: the host's IP and port, your name, and your in-game (Steam) name.
2. Create a player (they start as an unsigned prospect) or play as an existing one, if the host allows it.
3. You can look at everything, play your player's pugs (on your own PC, in game or simulated), add friends and make parties. Results go to the host's world.
4. Your own league is saved and put away while you're connected, and comes back when you leave.

**Team matches with guests:** when a guest's player is in a lineup, the host's match window shows a box for them. Leave it ticked and launch: their bot sits out, and they get a **Your match is ready → Join server** prompt that starts their game and connects to the host's server. Their stats are matched by their in-game name.

Players that guests play are never used in simulated pugs, and the host remembers who plays whom, so a guest who rejoins with the same name gets their player back. Chat is on the Co-op page.

**Pugs together:** add each other as friends (Co-op page, or from a pug scoreboard), invite the other person's player to your party, and press **Find a match**. The party leader queues; everyone in the party sees the queue, the match pop (everyone has to accept) and the veto (the leader bans). Before the server starts, each person picks **Play** or **Spectate** for their own player; anyone who spectates has their player played by a bot. The host presses **Start server** (or **Simulate**): the host's game is the server, the host plays if their player is in the lobby and set to Play and spectates otherwise, and everyone else gets the **Join server** prompt. Both players' Elo, stats and daily pug counts update from the one match. The host's game has to be open for this, since it's the server.

Limits for now: joining the host's game server needs the game to accept the connection (CS2/CS:GO servers run with `-insecure`; the guest's game is started with `-insecure` too).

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
- **Quick generation:** **+1 team / +5 teams / +1 empty team** on the Teams page (in the region tab you're viewing), **+10 prospects / +10 free agents** on the Players page, and fuller dialogs for region, country, strength, age and roster style (including teams with no players yet). A team with no players forfeits its matches.
- **Pug rules:** pugs are matched within your region (Europe, Americas, Asia or Oceania). If not enough players there are free, you can't queue until they are. Every player has a daily pug limit (8 by default, set in Settings), and nobody pugs on a day their team has a match. Everyone else's pugs are simulated day by day under the same rules: each player either sits the day out or plays a random number of pugs from 1 up to the limit.
- **Interested teams:** scouted and unsigned players show which teams would want them, with an interest level and the reasons: an open spot, a clearly weaker starter, the player fitting the team's level, the same region, a losing run, or the need for an AWPer. Teams that are winning, recent champions, or teams whose roster only just came together only show interest for a clear upgrade. Moving regions only comes up for a team at the player's level. **Sign…** opens the team editor with the player added and the starter they'd replace benched, for you to confirm.
- **Manual-only players:** add players to "Players you queue yourself" on the Pugs page (or press **Manual pugs** on a player's page). They never play simulated pugs, so you can run several players and their stats come only from games you play. Your career player is always on that list.
- **Playing pugs yourself:** on the Pugs page, **Find a match** puts your career player in a lobby with nine players near their rating. Captains ban maps in turn until one is left, then you play it in game (you join your team; type `.ready`), or simulate it. Your Elo or ESEA points and stats update from the real result. "Simulate today's pugs for everyone else" runs the rest of the ladder for the current day.
- **Dates:** every date field can be typed straight in; dialogs update when you leave the field (or press Enter), not on every digit. Generated teams sign their players on the day they're created, and older worlds have back-dated signings moved to the world's first day.
- **Pug lobbies like FACEIT:** teams are named after their captain (team_<captain>), and the captain is listed first with a C. Players in their region's top 100 get a red #rank pill (top 1,000 in Settings for big worlds). Players who queued together are bracketed.
- **Premades:** each day some players queue together and stay together all day: mostly teammates, then friends and countrymen at a similar rating. Simulated pugs keep premades on one side, and a premade plays as many games as its least keen member. Inviting a friend who's in a premade brings the whole group into your party if there's room; if not, they show as Unavailable. ESEA rank S players always solo queue.
- **Event MVPs:** every finished event names an MVP from the whole event, with playoff maps counting 1.35× and the final 1.8×, and a small edge for the champions and finalists (the way MVPs almost always come from deep runs). Shown on the event page and in the news.
- **Player of the Year, HLTV style:** each map counts by its event's importance (Major 1, S 0.6, A 0.3, B 0.1, C 0.04; online ×0.85), with playoff and final maps weighted up. The weighted rating is pulled toward 1.00 until a player has enough big-event maps, so stats padded at small events don't carry. Placements, MVPs and standout events add points scaled by importance (a Major title is worth about 25 C-tier titles), and title points shrink for players who were passengers. Importance values are editable in Settings.
- **Pug seasons count from your world:** a new world always starts in ESEA/FACEIT Season 1, inside the real season window (ESEA Jan–Apr, May–Aug, Sep–Dec; FACEIT quarterly), so starting in July gives a short first season. FACEIT starts again at Season 1 when the CS:GO era arrives.
- **FACEIT-style pug profiles:** a player's pug tab shows the season card (level, Elo, country and region rank, matches, win rate), recent performance over the last 30 matches (Elo graph with a hover card per match, average rating, swing, consistency, K/D/A, K/D, K/R, HS%, ADR, win rate) and recent matches. ESEA gets the same layout with ranks, points and RWS. Simulated pugs get a map, score and box score; matches you play use the real stats. Swing and consistency are estimates.
- **Season timelapse:** every 7 days the top 10 of each leaderboard (world and regions) is saved. "▶ Timelapse" on the Pugs page plays it back as a bar-chart race, with a week slider and past seasons.
- **Era themes:** the app's look follows the era: 1.6's olive VGUI, Source's grey and orange, CS:GO's blue-grey, CS2's black and gold. Pick a favourite (or the original manager look) under Settings → Theme.
- **Overall (out of 200):** a player's overall is skill + aggression, the way LIGA's own total XP works (its bot templates raise skill and aggression together, up to 100/100 at Elite, and its training picks either with equal odds). When a player's skill grows, their aggression baseline grows with it; it drops a little with age-related decline. Past ~85 aggression adds little in matches (recklessness), but it still counts toward the overall.
- **Potential grows:** players up to 27 raise their potential a little each month by playing opponents better than them (more for under-21s). High-level pugs and training in an academy under a stronger main roster help too.
- **Age rules and academies:** main teams sign players from 17; 14–16 year olds can only play for an academy. Use "Create academy" on a team page to get "{Team} Academy" (signs the best young free agents in the region, generates the rest). One team per organisation per event. Academy standouts get call-up suggestions when the main team struggles. Other teams may try to poach them. An academy that ranks in the world top 20, ranks above its parent or wins a big event can be suggested to go independent under a new name. You can also do that yourself with "Go independent…". Everything is a suggestion you approve.
- **Women's teams and events:** players are male or female. "Create women's team" makes "{Team} fe"; you can also make an independent women's team in the team editor. Men can never join a women's team. A woman can sign for a men's team; it's rare, and she plays under a spotlight (critics in the news, a little pressure) until a strong run of form proves them wrong. If a wave of top women appears, teams take them more seriously. The women's circuit is generated by era: ESWC Female (2006–12), Intel Challenge Katowice, WESG Female, DreamHack Showdown, Female Esports League, ESL Impact (2022+), with prize money estimated. Women's events don't count toward Valve's VRS; their invites use a women's ranking. New worlds get a women's scene from 2004 and academies from 2014.
- **Calendars true to their era:** a new world (and every year after, announced each October) gets the season as it was at the time. 2000–2008 is the open-LAN era: CPL Summer/Winter (up to $200,000 in 2003), WCG, ESWC, CPL Europe, DreamHack, ASUS Open, ClanBase EuroCup, ESL Pro Series, mostly Bo1. 2008–2012 brings Intel Extreme Masters, WEG, Arbalet Cup and ESEA LANs, with Bo3 playoffs. From late 2013 come the Valve Majors with their real names and prize money ($250,000, then $1,000,000 from 2016, $2,000,000 in 2021, $1,250,000 from 2023) and the CS:GO circuit (ESL One, ECS, ESL Pro League, DreamHack Masters, BLAST Pro Series, StarSeries, EPICENTER, ELEAGUE). 2020s: BLAST Premier, IEM Cologne/Katowice at $1,000,000, Gamers8, then CS2's PGL, BLAST Bounty/Open/Rivals, Esports World Cup, YaLLa Compass, CCT, European Pro League and more. Later years keep two Majors and grow prizes slowly. Formats follow the era too (open Bo1 group stages early, GSL groups and Bo3 playoffs later, Swiss and Bo5 finals in the modern era, Major formats from 16 teams to Valve's 3-stage 32). Small events are thinned out to fit your world's size, and you can choose Light / As it was / Packed. Teams are invited from the rankings 1–2 weeks before each event: the best teams go to the big events and mostly skip small ones; a team can't be in two at once; events that can't get 4 teams are called off. Use **Generate calendar…** on the Tournaments page for any year.
- **Tournament length:** you only set a start date. The end date is worked out from the stages (one series per team per day: a Swiss stage takes wins + losses − 1 days, a single-elimination bracket one day per round, a double-elimination bracket about twice that) and shown on the calendar, the event page and the Overview.
- **Every match moves the VRS:** results count the day they're played; prize money counts once the event ends.
- **Tournament pages (HLTV-style):** a banner with the event's status, tabs for Overview, Results, Stats and Manage, and an info bar (dates, prize pool, teams, location, format). The Overview shows the stages with their dates, the teams attending (VRS rank on the start date and now, and how each got in, such as "VRS (Europe)" for Major invites), Swiss stages as record columns (0:0, 1:0, 0:1…) with green advancing and red eliminated boxes, the prize distribution (filled in as teams are knocked out), the VRS ranking for the event's teams (points and rank changes from this event, with a "Show VRS without event" toggle), and VRS invite stakes for the next Major (each team's invite chance with a deep run and without one). Results lists every series by day, Stats has the event's player stats and maps, and Manage holds participants and seeding.
- **Match pages (HLTV-style):** click any match for lineups with IGL and AWPer badges, a player-vs-player stat comparison over the past 3 months, map win/pick/ban stats with a radar chart, a simulated veto, recent results, head to head, a VRS forecast (points and rank if either team wins), and VRS invite stakes for the next Major. **Play / enter result** is on that page. Simulated series now go through a real veto, and each team has hidden map strengths that drift a little every season.
- **Team pages:** also show map win statistics for the past 3 months (with the team's first pick), a weekly world ranking chart, peak rank, time at peak, and weeks in the top 30.
- **Major forecast (Major tab):** follows Valve's Major rules (github.com/ValveSoftware/counter-strike_rules_and_regs). 32 teams are invited from the regional VRS lists: 16 to Stage 1, 8 to Stage 2, 8 to Stage 3. Each region gets one Stage 3 invite per team it had in the previous Major's playoffs, and one Stage 2 invite per team it had in Stage 3 that missed the playoffs. So regions that do well gain invites and regions that do badly lose them. The Stage 1 split is set in Settings (Valve used Europe 6, Americas 6, Asia 4). Oceania teams are on the Asia list. Invitations use the VRS a set number of days before the Major (56 by default) and are sent automatically if the Major has no teams yet; slots a region can't fill go to the best remaining teams as last-chance qualifiers. Before the invite date, the page simulates how points could move and shows each team's chance of a Stage 1, 2 or 3 invite.
- **Suggested roster moves:** once a week the Teams page lists a few suggestions: benching a starter in a real slump when a better option is on the bench or available, signing a free agent for an open spot, or a standout at a weaker team being bought by a better team. Each comes with its reasons. Nothing happens until you press **Approve**. Teams in the middle of an event are left alone, and dismissed suggestions stay hidden for 60 days. Players lean toward teams of their own nationality. You can turn this off in Settings.
- **No double-booking:** a team can't enter a tournament whose dates overlap another event it's still in. It won't appear in the team pickers, and Major invites skip it. Once a team is knocked out it's free again: the next day after an online event; after a LAN it gets two days off before an online event and three before another LAN.
- **Player development:** small, realistic changes each month. A top prospect gains roughly 4–6 skill a year, players in their early twenties about 2, and players peak around 23–25 before slowly declining. Skill can't grow past potential. The other bot attributes move too: **aggression** follows confidence (form and results up, slumps and age down), **reaction time** is sharpest in the early twenties and slows from 27, **teamwork** builds with time on the same team, winning and experience, and **attack delay** creeps up in slumps and with age. Player pages show each attribute with its change over the last 3 months. In simulated matches aggression counts almost as much as skill (until it tips into recklessness above about 85), and aggressive players take more of the fights.
- **Pug seasons:** ESEA runs 3 seasons a year (Jan–Apr, May–Aug, Sep–Dec) and FACEIT 4 (one per quarter). The Pugs page has the current season's leaderboard for the world and each region (5 games to qualify), and past seasons with their champions. Players in their region's top 100 get a rank tag next to their name, such as **#12 EU**.
- **Soft resets and placements:** each new season pulls ratings toward the baseline (1,200 Elo or 1,150 ESEA points) instead of wiping them. Most players move only a little (they keep about 90% of their distance from the baseline). The pull gets stronger the higher you are: level 10 / A-rank players keep about 78%, falling to 55% at the very top. Form over the last 50 games (win rate and performance) adds or takes up to 40, and players inactive for 4+ months are pulled further. Everyone then plays 10 placement matches with their rating hidden ("?" badge, "Placement 3/10") and with 1.5× rating swings. Leaderboards show players once their placements are done, and each player's pug card lists their past resets.
- **Matchmaking queue:** "Find a match" starts a queue with a timer (about 8 seconds, with an estimate shown) before the match pops with a sound. You have 15 seconds to accept while the other nine accept one by one; if you don't, you're removed from the queue, and if someone else doesn't, you go back to the front of the queue. Pug rooms are dark (orange for FACEIT, green for ESEA), and FACEIT levels show as skill gauges coloured by tier (1 grey, 2–3 green, 4–7 yellow, 8–9 orange, 10 red). The sound can be turned off in Settings.
- **Friends and parties:** after a pug you can add people from the scoreboard. Whether they accept depends on how you played (and whether you won, were on their team, and how far above you they are). Friends show as online, done for today, match day or offline: every player decides each day how many pugs they want (0 means offline), and that same number drives the simulated pugs. Invite online friends to a party (up to 5); the party is always on your team. Friends who hit their games for the day turn down invites and leave the party after the match. ESEA rank S players have to solo queue. Everyone else's pugs are now simulated when the day closes, so friends are online during the day.
- **Season history:** when a pug season ends, every player's season (final rating, peak, games, win %, average rating or RWS, world and regional rank) is saved. The Pugs page can show the leaderboard of any past season, and the player page lists all their seasons.
- **Retirement requests:** nobody retires without your say. Players who want to retire show up on the Overview and Players pages with a request; you can let them go or tell them to keep playing. Refused players ask again every year, more often with age: sometimes from 30, more at 33 and 35, a lot at 37, and every single year from 40, with increasingly desperate messages. Success, form and a good team make them ask less; no team or low skill makes them ask more. You can switch requests off in Settings.
- **Major regions, Valve's way:** a team's Major region is the majority of its players across Europe, Americas and Asia (Oceania counts as Asia; ties go Europe, then Americas, then Asia), and a team that appeared on another region's VRS list in the three calendar months before the invite date isn't eligible for an invite.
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
