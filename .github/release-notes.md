> **Test build.** This is a pre-release for testing what's coming in v0.6.0. Things may change before the real release. For the stable version, use the latest non-test release.

## New in this test build

- **Fixed: the bot-pack fixes didn't run on most PCs.** The grenade and flash fixes, and the CS2 skins and bot drop plugins when used with CS2-Bot-Improver, had to be built on your PC with the .NET 10 SDK. Without it they were skipped, so flashes still didn't blind bots. They now come ready-built with the app; your SDK is only used if you have it.
- **Fixed: grenades from a spot where nobody is.** The pack starts a lineup grenade where the lineup was recorded, not where the bot is, so a molotov could fly out of A main while everyone was at donut. A lineup grenade now only happens when the bot that throws it is standing there, within the same distance the pack itself uses to start a lineup.
- **New: time the game gets to load** (Settings, next to "Players join one by one"): 2 to 15 minutes, 3 by default. Until then the app keeps waiting and doesn't call the game stuck. Before, Steam had 2 minutes to open the game before the app treated it as closed, which on a slow PC could cancel the match and even switch the bot pack or the LIGA plugins off as if they had crashed. The "looks stuck" messages also wait for this time now. A game that really closes is still noticed right away. The app now needs to miss it twice in a row, so one slow process check on a busy PC no longer counts as a crash.
- **Fixed: bots' grenades (CS2-Bot-Improver).** The pack's grenade-lineup system created grenades out of thin air: no buying, no limit, so one bot could throw two smokes and two HEs in a few seconds. Now a bot has to own the grenade, and throwing it uses it up (four at most, two flashes). Bots buy their own grenades with their own money at the end of freeze time, at real prices. They skip them on save rounds, and buy just one on pistol rounds. One thing remains: these lineup grenades still leave without the bot switching to the grenade first, because the pack throws them without the animation.
- **Fixed: flashes didn't blind bots (CS2-Bot-Improver).** Two of the pack's plugins cancelled almost every flash on bots. A bot that saw a flash coming had up to a 95% chance to ignore it, and bots got two seconds of immunity after their own team's flash, which also covered enemy flashes. Bots now get the game's own blindness, which already depends on where they were looking. Flashes from a bot teammate's lineup still don't blind its own team.
- **Removed: "Set it up by hand instead"** under Play in game. The desktop app sets everything up itself.
- **Fixed: grenades from dead teammates (CS2-Bot-Improver).** Its grenade-lineup system creates the grenade itself a moment after a bot throws. If the bot died in that moment, the grenade still appeared and could hurt or blind you. A small plugin now removes any grenade whose thrower is already dead. Grenades thrown just before someone dies still land as normal.
- **Travel fatigue (LANs):** every LAN wears a team down a little: the trip there (most from another continent, least at home) and each day it plays. It halves every 9 days, so one event doesn't matter, but back-to-back LANs pile up and the team plays up to about 4% worse at LANs until it rests. Online matches aren't affected. Teams take it into account: they turn down LANs that would wear them out ("tired from travelling"). Teams likely to make the Major rest before it ("resting before the Major"), more the likelier they are to be invited. Teams on the bubble for the Major or a better Major stage chase big LANs for ranking points anyway. The team page and the match page show how tired a team is. You can turn it off in Settings → World simulation.
- **CS2-Bot-Improver fixes.** It hooks into CS2 by signatures, so each CS2 update breaks it until its author ships a new release, and an old copy crashes CS2 while loading. Now:
  - before every CS2 match the app checks for a newer release and downloads it first;
  - it always takes the Windows package (a release also has a Linux one);
  - it sets the CounterStrikeSharp settings the pack needs for the match ("FollowCS2ServerGuidelines" off, console commands and variables unlocked);
  - it switches off leftovers from older or manual installs that crash CS2 (an old RayTrace plugin, BotHider) for the match;
  - if CS2 still closes while loading, the status line shows the lines from CounterStrikeSharp's log that say why;
  - if it switched itself off after crashes, it comes back on by itself once a newer release is out.
- **Bots ask for your drop (CS:GO and CS2):** your team's AWPer waits for your AWP when you're holding one and you aren't the AWPer. A bot that can't afford a rifle asks for one when you can drop it and still buy your own. Drop it (G) in freeze time and it goes straight to them. In CS:GO the bot holds off buying while it waits, and buys the best gun it can afford if nobody drops. In CS2 whatever it bought instead is refunded when your drop arrives. You can turn it off in Settings → Bots. CS2 builds the plugin once with the .NET SDK, like the skins plugin.
- **The IGL listens to whoever's playing best:** "Best player on the team" in the veto now goes by the highest rating over the last 90 days (5+ maps), not the skill numbers.
- **A finished veto is final:** its picks and bans are saved the moment it ends. Cancel, close or come back later, and the match uses those maps with no second veto, whether you play, watch or simulate it.
- **Faster match setup with CS2-Bot-Improver:** the game files it replaces are renamed aside instead of copied, files already in place are skipped, and putting things back is a rename too. The status line now says how long each step took ("Game folder ready in … s").
- **Pros made from Major history start at 160–170+ overall:** about 178 for a finalist at the time and 188 for the MVP, less a little for each year after the fourth.
- **Fixed: StatTrak counts climbing far too fast.** The kills from a game you played were counted every time the app read the game's log, and the broadcast overlay reads the growing log after every round. So round 1's kills were counted again after round 2, again after round 3, and so on. A continued game was also counted twice. Now each map's kills are counted once, when you record the result, weapon by weapon. Counts already on your items stay as they are.
- **No more broadcast spoilers:** the map list when watching a match always shows every map of the series (all three in a best of three) from the start, so you can't tell whether it goes the distance.
- **Coaches in roster packs:** exported packs include each team's coach (name, country, birth date, tactics, motivation, development). Importing creates coaches who aren't in the world yet and hires them.
- **Set the starting ranking:** at the start of a world, the Rankings page has "Set the starting ranking". Put the teams in the order you want; invites and seeding use it from day one, and it fades out over six months as real results take over.
- **Your player's words are yours.** The AI no longer writes quotes, lines or feelings for a player you play: your career player, anyone you pug as, or co-op characters. If a story wants your side, the journalist asks a question and you answer in your own words, or choose No comment. Your answer goes in the story exactly as you wrote it. Made-up quotes in stories written before this update are taken out when you open them.
- **Advancing a day is about 3× faster.** The check for whether a team should hold its lineup before a Major ran a 700-run invite simulation for every team, every day. It now runs once a day. Past weekly rankings are reused while nothing they depend on has changed. Prize lookups and date maths are cached too. In testing, a day went from about 750 ms to 200–250 ms in a 2025 world, and from about 220 ms to 75 ms in a 2016 one. Rankings come out exactly the same.
- **Fixed: AI casters talking as if a finished map was still going.** They now get the match format (MR12 or MR15, first to 13 or 16, overtime) and are told plainly when it's map point, when the map is over, and when the series is over. Lines written before the map ended are thrown away, and the casters wrap the map up instead. The written (non-AI) caster lines also close out the map properly now.
- **Fixed: teams running out of players, and Majors that never started.** A benched player was counted as an open roster spot being filled, so a team with one benched player never looked for a replacement. And with "Teams make their own moves" off, short teams waited for you to approve a signing. Over a few years most teams ended up with 3–4 players, events couldn't fill, and some Majors (London 2018 in testing) sat as "upcoming" forever. Now short teams find a fifth player after two weeks (not your team; switch in Settings), and an event that's missing teams takes late replacements from the ranking instead of waiting forever.
- **Matches start much faster:** the app no longer copies the whole LIGA plugin package (CounterStrikeSharp and its .NET runtime are thousands of files) into the game folder before every match. Files already there from the last match are left alone, so after the first match only what changed is copied. The window also stays responsive while a match is being set up, and the status line says how long the plugin step took.
- **A played match is never lost:** each map you record and each finished game's result is saved with the match straight away, whether the lobby is open, minimized or closed. Opening the match again brings everything back. Nothing simulates or broadcasts the match you're playing, and the date can't move on until you finish or cancel it.
- **AI casters in your matches:** with the AI storyteller set up, the two casters talk to each other on the broadcast overlay between rounds about the match, the event, the ranking, the Major and the news.
- **Every sticker in the game:** 11,660, including every real team sticker and player autograph from each Major, each available from its release date.
- **Major stickers for your world:** the teams at each Major of your world get stickers (from 2014), and the players who play there get autographs (from 2015), with Champion autographs for the winners (from 2022). You can switch them off in the sticker picker.
- **Stickers add to a skin's value.**
- **Players who join later:** give a new player a "Joins the world" date. They arrive that day as a free agent with a new pug account, silently or with a notice. They're listed in their own **Joining later** tab on the Players page.
- **Overlay layout** (thanks to milis): show or hide each part of the broadcast overlay, drag parts where you want them, and pick the scoreboard columns.
- **Skins in the game are now your choice, off by default.** Turn them on in Settings → Game installs after reading the warning. The app limits the risk, but showing items you don't own breaks Valve's server rules and is still a risk to your Steam account.
- **Stickers** (thanks to DEYA ninvorce): up to four per weapon skin. They show in CS2 matches.
- **Separate CS:GO and CS2 loadouts.**
- **The Wallet tab is always there**, even in saves without a career player (thanks Tagatel8 for the report).
- **A clearer message when a match doesn't start properly** (no plugins, no bots): the app says why and what to do.
- **Co-op is turned off:** LIGA Thru Ages is single-player for now.

## Download

| File | What it is |
|---|---|
| **LIGAThruAges-Setup-x.y.z.exe** | **Recommended.** Installs the app with Start menu and desktop shortcuts. Run it again to update; your saves are kept. |
| **LIGAThruAges-Portable-x.y.z.exe** | No install. Put it in any folder and run it. |

Windows 10 or 11 (64-bit). The exe isn't code-signed yet, so Windows SmartScreen may say "Windows protected your PC": click **More info → Run anyway**.

## First-time setup (inside the app)

1. **New game** on a save slot, or try a sample world.
2. To play or watch matches in Counter-Strike: open **Settings → Game installs & LIGA plugins**.
   - Click **Detect** next to each game you own (CS 1.6, Condition Zero, Source, CS:GO legacy, CS2), or **Browse…** to pick its folder.
   - Click **Install** under *LIGA plugins* to download the server plugins from GitHub.
   - For CS2 bots, use the **Download** buttons for the bot plugins.
3. The app copies its plugins and configs into the game for each match and puts your original files back afterwards.

You can run the whole sim (seasons, Majors, transfers, pugs, careers) without any game installed.

## What's in this build

See the [README](https://github.com/InsaneToe/Liga-Thru-Ages/blob/main/README.md) for the full feature list. Highlights since v0.4: HLTV-style news with comments that match each story, a Matches tab with sim buttons, AI casters, analyst desk and interviews (with your own API key), Valve VRS accuracy fixes, ESEA Finals from Season 56, party effects in pugs, benched players winning their spot back through pugs and scrims, and lineups held for the Major. Also updated to Electron 45.
