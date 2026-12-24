> **Version 0.5.32.** The app updates itself from 0.5.1 on. On 0.5.0 or a test build, install this one by hand once.

## New in 0.5.32
- **Fixed: rosters changed by themselves with "Teams make their own moves" unchecked.** Several things still acted on their own:
  - The form watch benched starters and could buy their replacement from another team.
  - Short-handed teams signed players, and could carry out a transfer suggestion.
  - Academy players past the age limit were moved up or let go.
  - Contracts ran out.
  - Stand-ins were brought in at events.
  - New academies and women's teams signed free agents.

  Now, unchecked, nothing on any roster changes by itself. Each of these waits for you in the suggestions. Ones that can't wait (a short team, a team that needs a stand-in) are marked urgent and go to the top. Contracts roll over a year instead of running out. In a four-month test with the box unchecked, not one player changed team.
- **Players people control are never moved by the game.** That's your player, co-op players, and now Discord-linked players too (they were missing from this list). This holds whether teams make their own moves or not, including stand-ins.
- **Fixed: a ban you chose could become a lifetime ban.** Banning a cheater for 7 days turned into life when he was a tier-one pro caught at a Major or S-tier event. That lifetime rule now applies only to the automatic anti-cheat; the length you choose stands. A player who cheats again after his ban and gets caught still gets a repeat-offender ban, as before.
- **Discord bot: "Missing Permissions" fixed and explained.**
  - The invite link now asks for everything the bot needs: View Channel, Send Messages, Embed Links, Read Message History and Send Messages in Threads. Before, it only asked for the second and third, so private or locked channels failed. Adding the bot again with the button updates its permissions.
  - **Check permissions** in the bot's box works out what the bot may do in the results channel, the way Discord does, and names exactly what's missing and where to allow it. It also runs by itself when the bot comes online.
  - A post that fails (results, tracked players, the test message) now says why in the bot's box instead of failing silently.
  - Clearer messages when the commands can't be set up.
- **No more sudden freezes at the venue.**
  - The world isn't saved while you're walking around; it's saved the moment you leave. The every-two-minutes save was what froze the screen for a moment.
  - All rooms are prepared when the venue opens, so walking into one never stalls. The LED screens' pictures are prepared with them.
  - Movement keys are read by their place on the keyboard and are let go of on the window: a key released while a button or dialog had focus, or while you switched windows, no longer keeps you walking.
  - In a 40-second walk through several rooms, talking to people, the slowest frame was 12 ms.

## In 0.5.31
- **The venue runs a lot smoother.** A frame in a full arena now takes about 12 ms instead of about 31, and the worst frames dropped from 56 ms to 16 ms (measured on software rendering; a graphics card is faster still).
  - The crowd that sits still is drawn once instead of being redrawn every few frames, which caused the stutter. The fans who cheer, fidget or hold up phones still move.
  - The coloured stage light, the darkness, the vignette and the overhead layer are drawn as two pictures made once per room, instead of five full-screen layers every frame.
  - The LED screens' picture is made once; only the light sweeping across them moves.
  - Walking around moves at the same speed on any monitor. On a 144 Hz screen you used to move faster and the app tried to draw 144 frames a second.
  - If a computer still can't keep up, the venue switches itself to plain resolution.
  - Where people can walk is worked out when you enter a room, not the first time someone walks, and only one person picks a new route each frame.
- **Clearer steps as a player.**
  - On match day a checklist in the top right shows what to do before your match: talk to your teammates, go over the plan with your coach, warm up on the practice PCs, eat, then go to the stage and walk out. Each step says where it is and what it helps (confidence, sharpness, energy), and ticks off when it's done.
  - A green arrow points to the next step, or to the door that leads there. Click a step and you walk there, through doors and all.
  - The hint at the bottom says what's next.
  - The first time, a short "How it works" explains match day; the button at the top shows it again.
  - On a day your team doesn't play, the list suggests things worth doing at the event.
  - Click the list's title to fold it away.

## In 0.5.30
- **Fixed: a league team that forfeited once kept forfeiting all season.** A team that fell to 4 players was marked as out of the event, and signing a fifth never brought it back. Now, in leagues and online events, a team plays again as soon as its own roster can field a lineup, and the news says it's back. Matches already forfeited stay forfeited. At a LAN outside a league a withdrawal still stands, as it would in real life.
- **Short teams sign someone fast when they have matches coming.** A team below five with a match in the next week signs a player the next day instead of waiting two weeks. A running league no longer stops it either, since leagues allow signings. A running cup or LAN still does, and stand-ins cover it there.
- **Trials never leave a team short.** A trial that didn't go well still ends without a contract, unless letting him go would leave the team without five players. Then he stays.
- **Checked: stats from the game across both halves.** In 1.6, CZ, Source, CS:GO and CS2, a whole map through halftime now reads exactly right on the overlay and in the result: every round, the score, and each player's kills, deaths, assists, headshots and ADR.

## In 0.5.29
- **Fixed: the broadcast froze at the halftime score in 1.6, Condition Zero and Source.** LIGA's plugin restarts the round at halftime and often holds back the `.ready` line, so the overlay took every second-half round for warmup and the score stayed at, say, 6–6. Now any round that reaches the app after the restart counts, the same way the app's own score keeper already worked. Round stats, the scoreboard and the casters all follow the second half again.

## In 0.5.28
- **No more hidden skill in public opinions.** Casters, analysts, predictions, pick'em reads, title odds and betting prices now judge a team only by what anyone could see: its ranking points, how its starters have been rating over the last 90 days (a player with few maps counts for less), and its last 10 results. To know how good a team really is, open its page and learn the players.
- **Discord `/team` and `/me`** no longer show team rating, player skill or potential. They show each player's rating over the last three months instead.
- **Fixed:** ranking points showed as 0 in the team merge window and in Discord `/rankings` and `/team`.

## In 0.5.27

- **CS2-Bot-Improver: bots can't carry more grenades than the rules allow.** The pack's buy plugin hands out grenades without the game's buy checks, so a bot could end up with five or six. LIGA's fixes for the pack now apply the game's own limits to bots:
  - `ammo_grenade_limit_total` in all (4 by default);
  - `ammo_grenade_limit_flashbang` flashes (2);
  - `ammo_grenade_limit_default` of each other kind (1);
  - one fire grenade (a molotov or an incendiary, never both).

  It checks when bots pick up or buy something, at the end of freeze time, and again shortly after. Anything over the limit is taken away and its price paid back, and the bot keeps smokes and flashes first.
- **Read what the casters said, after the match.** Every caster line from the broadcast is saved with the match. Open the match page and expand **Commentary** to read it map by map, followed by what the analyst desk said.
- **The broadcast hands over to the analyst desk.** On the broadcast overlay, when a series ends at an event with an analyst desk, the casters finish what they're saying, sign off and throw to the desk. The analysts then talk the series through: how it was won, the player of the series, the best player on the losing side and what's next. They use the AI when the AI casters are on, and the real numbers otherwise. Their lines show in gold with a 📺 and "Desk" on the overlay. Events without analysts end as before.
- **Time played.** Each save now shows on the main menu how long you've played it (with the world open, on any screen) and how much of that was in matches you played (from launching the game until you're back). The main menu also shows your total time in the app on this PC, the menu included.
- **Discord: scores for tracked players.** Each day, the bot posts yesterday's scores for your tracked players to the results channel: the match, the result, and each player's kills, deaths and rating.
  - Everyone played by someone on Discord is tracked.
  - You can track anyone else with **Track on Discord** on their player page.
  - The list, with a button to stop tracking, is under Bets → Discord → Players.

## In 0.5.26

- **The venue, rebuilt.** Walking around a LAN event is no longer one flat room with circles in it. It's now a full venue with four areas, joined by doors you walk through. The buttons in the top bar take you straight to each one.
  - **The arena** (or the LAN hall, the expo stage or the TV studio) has:
    - the stage, with the LED wall showing who's up next;
    - glass booths with the teams' colours (and the players in them when a match is on);
    - the trophy, the casters' desk and the admins' table;
    - the photographers' pit, the production desk, and stands full of fans in team colours, with phone lights and moving stage lights in modern arenas.
  - **The concourse** (the foyer at a LAN party, the expo floor at an expo) has:
    - the merch stand and racks of team shirts;
    - food and drinks stalls with café tables;
    - an aim-challenge booth with a leaderboard and a gear booth;
    - the photo wall, a meet-the-players signing table, and an info desk;
    - fans walking around.
  - **Backstage** has your team room (practice PCs, tactics board, sofa, fridge), catering, the other team's room (door shut), the players' lounge with players from other teams, the tournament office, and a physio and quiet room. At a 2000s LAN party it's the tournament area behind the stage.
  - **The press room** has the press-conference table on a riser, rows of journalists with laptops, cameras at the back, a flash-interview spot and the journalists' desk.
- **Who can go where.** You get a player's pass when your team plays at the event, and security only lets players and staff backstage and into the press room. Without a pass you're a visitor in the public areas. Before your own LAN match you start backstage in your team room, then walk out.
- **Things to do, with real effects.** Each of these works once a day; coming back to the venue doesn't repeat it.
  - Warm up on the practice PCs: a 20-second aim session that adds sharpness (more for a better score) and costs a little energy.
  - Eat at catering or a food stall, have a coffee, or (at a LAN party) grab an energy drink or nap in the sleeping area for energy.
  - A massage from the physio gives energy, and a few quiet minutes or going over the plan with your coach gives confidence. A pep talk with your teammates and checking your setup on stage help too.
  - Hold a press conference: three questions from the floor (about your opponent, your form, your future or the fans), with your answers deciding the fans you win, your confidence and the headline.
  - Do a flash interview or a signing session, sign jerseys at the merch stand, get photographed at the photo wall, film with a content creator, give a journalist a quote, or get a shout-out from the casters, for fans.
  - Try the aim challenge on the concourse. A top-three score wins fans, and the leaderboard is there for everyone.
- **People to talk to.** The real casters, analysts and interviewer from your talent list are here, along with players from the teams at the event (they remember if you were teammates), your teammates, coach and opponents, plus admins, security, photographers, production crew, vendors, volunteers, journalists, cosplayers and fans.
  - Each one shows their portrait when you talk to them.
  - What they tell you is true: today's schedule, the event's format and prize money, the highest-ranked team here, who's in the best form, or which players have asked to leave their teams.
- **Better to look at and to control.** Furniture is drawn in depth with soft shadows and lighting that suits each room, and every era gets its own furniture, from CRTs to 500 Hz panels. People are drawn as figures with their own hair, skin, glasses and team kits, matching their portraits, and they walk with you, turn to face you and idle.
  - Hold Shift to hurry, click anywhere to walk there, and pick answers with the number keys.
  - It stays sharp on high-resolution screens.

## In 0.5.25

### Fixes
- **Discord bot: "You are being rate limited".** The bot sent its whole command list to Discord every time it started: on each launch and after each change to the token or server ID. Discord limits how often a bot may do that, and after a few restarts it refused, so the bot never came online.
  - **Only when it changed:** the bot now compares Discord's copy of its commands with its own and only sends them when they differ, which in practice is only after an update that adds commands.
  - **Waits instead of failing:** when Discord says to slow down, the bot waits as long as Discord asks (up to 30 seconds) and tries again.
  - **Online anyway:** if the limit lasts longer, the bot still comes online with the commands it already has, says so on the Discord tab, and updates the list a few minutes later.
- Discord activity is back to counting up to 25 messages a day, as in 0.5.23. The change to 50 in 0.5.24 was a misunderstanding.

## In 0.5.24

- **Discord activity: up to 50 messages a day count** (was 25), still at most one every 45 seconds. The bonus scale is stretched to match: the more someone talks, the closer their player gets to the +0.4 skill a month limit, and a full 50 a day gets the most out of it.

## In 0.5.23

- **People in your Discord can play as a player.**
  - **Getting a player:** `/claim` asks for an existing player, and `/create` asks for a new one (nickname, country, role, age; they start as a free agent with room to grow). You approve or decline each request in the game, with an optional note, and they get a DM with your answer.
  - **`/me`** shows their player: team, skill and potential, form, next matches, training and activity bonus.
  - **`/request`** makes a decision for their player: hand in a transfer request, leave the team, move to a team, be benched, start in the lineup, change role, retire, or something else. You approve each one in the game, and an approval takes effect straight away.
  - **`/train`** sets the week's training focus (aim, utility, teamplay, mental or rest). Any focus except rest gives a small boost to that month's development.
  - **`/chat`** sends you a message. You reply in the game, and your reply reaches them by DM.
  - **Notifications by DM:** news about their player, the result of each of their matches with their rating, and a reminder on match days.
  - **The more they talk, the better their player gets.** Messages in your server count (the bot never reads them; at most one every 45 seconds and 25 a day (50 from 0.5.24)). Over 30 days that adds up to as much as +0.4 skill a month, on top of normal development. Counting needs the Server ID to be set.
  - `/unlink` lets them stop. Their player's page shows "Played by … on Discord".
- **Everything on one screen for the host.** Bets → Discord now has:
  - **Requests:** waiting and decided, with Approve and Decline.
  - **Players:** who plays as whom, their team, skill, activity and training, with Chat and Unlink.
  - **Chat:** a conversation with each person.
  - **Activity:** every command anyone used, with what they did.
  - **Accounts & bets:** edit anyone's balance, delete accounts, void any bet (the stake goes back, and winnings are taken back if it had won), set your own prices on a match, or close and reopen betting on it.
  - New requests and messages pop up while you play, and the Discord tab shows how many are waiting.
- **More links on the Bets pages.** Team names in bet lists link to the teams, and Discord players on the leaderboard link to the player they play as.
- **`/matches` shows where the world is.** The title carries the world's date, and matches that just finished are listed at the top.

## In 0.5.22

- **Your world has a Discord bot.** The fan hub web page is gone. It needed friends to reach your PC directly, which rarely worked. In its place, the app runs your own Discord bot while it's open. It only connects out to Discord, so there's no port forwarding, VPN or firewall to set up. Set it up once under **Bets → Discord**. A step-by-step guide is there, and it takes about three minutes.
  - **Commands in your server:** `/matches` lists upcoming matches with prices and pick counts. `/bet` and `/pick` take a match, a team and an amount; start typing a team name and pick from the list. `/balance` and `/mybets` show your account, and `/leaderboard` shows the richest bettors and the pick'em table. `/rankings` lists the top teams with tiers, `/team` shows a roster with skill and recent ratings, `/results` shows recent results, and `/world` shows the date and what's on.
  - Everyone in the server gets 1,000 fake credits on their first command. Their bets and picks show on your Bets tab and are saved with the world.
  - Bets are announced in the channel. Picks, balances and bet lists are only shown to the person who asked.
  - **Optional results channel:** after each day, the bot posts the finished matches that had bets or picks, with who won what.
  - If the game is busy simulating, the bot shows "thinking…" and answers as soon as the game is free.
  - The bot token stays on your PC, never in a save or roster pack, and the bot can't ping anyone.
- **The page never jumps back to the top.** Clicking a team, player or event no longer resets your scroll. A new page opens at the height you were at, so a ranking list in the side column stays under your mouse, and going back returns you to exactly where you were on that page. Paging through long lists doesn't jump either.

## In 0.5.21

- **Find players faster in the team editor.** "Add player" is now a search box. Type any part of a nickname, real name, team, tag, country or role (accents don't matter) and the list narrows as you type. Players whose nickname matches come first. The list is sorted A to Z by nickname; you can switch to Z to A, best first or youngest first, and tick "Free agents only". Players who can't join say why, and after you add one the search box stays ready for the next.
- **Every event has its own trophy.** Each event series now gets a trophy drawn from its name: the cup, handles, stem, base and gem differ from series to series, and the same series keeps the same trophy year after year. The metal shows the tier: gold for Majors, silver-gold for S-tier, silver for A, bronze for B, steel for C. The plate carries the event's initials, and hovering shows its exact name, tier and the day it was won. The trophies show on team pages, in the team's placements, and in the player's titles.
- **Trophy cabinet on player profiles.** A player who has won an event, whether starter, sub or stand-in on the winning roster, has a Trophy cabinet on his page. It shows each trophy with the event's name and date.
- **Merge look-alike teams.** Teams with the same name, or very close ones ("Vitality" and "Team Vitality", a letter off), can be merged:
  - **When you name a team** in the editor like one that already exists, the app asks whether to merge them.
  - **Teams → Look-alike teams** lists every such pair.
  - **The merge window** shows both teams side by side with their players, ranking, titles and series. You pick which one to keep and the name and tag after the merge. Players on both teams under the same nickname are marked "on both" and can be treated as one person.
  - **What moves:** the kept team takes the other's players, results, titles, history and ranking.
  - **When it's blocked:** two teams that have played each other, are drawn to, or are both in an event that isn't over can't be merged, and the window says why.
- **Roster import: look-alike names.** When a pack's team has the same or a very close name as a team already in the world, the import asks you to choose: update that team and keep its name, update it and take the pack's name, or add the pack's team as a separate team.

### Fixes
- **Wrong Major trophies.** A team you made or imported later could show real-history Major trophies just because it had the same name as a past champion. Real history now only counts for teams that were in the world from the start.

## In 0.5.20

- **Bets & Pick'em (fake money).** A new Bets tab. Every match in the next two weeks with both teams known has a price for each side, worked out from both teams' strength, recent form and ranking points, with a small bookmaker's margin. Click a price, then bet some of your credits or make a free pick'em pick. The price locks in when the bet goes on, and bets close when the first map starts. Winnings are paid when the match ends. A bet on a match that disappears or changes teams is refunded. You start with 1,000 credits; if you go broke with nothing riding, you get 100 back once a week. The tab also has your bet history, a leaderboard, and pick'em tables for each event.
- **Fan hub: friends play along from a browser.** Bets → Fan hub runs a small web page on your PC. Friends open it in any browser (phone too), pick a name and a PIN, and get their own 1,000 credits. They can see the rankings with tiers, every team's roster with skill and recent rating, recent results, and the matches coming up, and they bet and make picks there. Their bets and picks show in your game and in its leaderboards, and their accounts are saved with the world. The page can't change anything else in the world, and PINs are stored only as a hash.
  - On the same Wi-Fi or LAN, the local address works. Friends elsewhere join the same Tailscale, Radmin or ZeroTier network, or you forward the port. On Windows there's a button that allows the app through the firewall.
- **Swing for matches you play.** Matches played in the game now get a Swing estimate, worked out the same way as for simulated matches. Each kill moves the round-win chance by how many players are left on each side: the killer gets that change, the victim loses it, and at the end of the round the survivors share what was left.
- **Team tiers.** Team pages show a tier: Tier 1 (S-Tier, the top 20), Tier 2 (A/B-Tier, roughly #21–75), Tier 3 ("Open Qualifier Warriors", #76–150) and Tier 4 ("Five Friends and a Dream", unranked or past #150).
- **Set a player's Elo.** "Stats & Elo" on a player's page (and the quick stat editor) can set their FACEIT Elo or ESEA rank. It can only be changed on the day you set it: once the calendar moves on, it's locked, and the editor tells you so.
- **Teams stay ranked without five players.** A team with a short roster keeps its place in the Valve ranking (and in the world ranking in earlier eras), as long as it has at least one player and hasn't disbanded.
- **Play in a different game from the league.** Settings → Games, eras & maps has "Play matches in". For example, keep a CS:GO-era league but play its matches, pugs and scrims in CS2. Maps the game doesn't have are swapped for the closest one.
- **Roster packs keep ranking points.** Exporting rosters now saves each team's current ranking points, and importing gives them back, fading over six months like any set points.
- **Import: overlapping rosters.** When a pack has players who are already on a different team, the import now asks for each team: move them to the new team, keep them where they are, or (when most of a roster matches) treat it as the same team and rename it.
- **128 more countries** to choose from, with regions.

### Fixes
- **Loans work again.** Suggested loans came back the next day after you accepted them, and manual loans did nothing. The skin-lending code had taken over the player-loan functions. They're now separate, and both kinds of loan work.
- The fan hub never lets a dropped connection take the app down.

## In 0.5.19

- **Your player grows from how you play.** A player you play by hand used to need a lot of maps before his form counted, so a great month with a few games could still cost him skill. Now every map counts:
  - Each official map moves skill by (rating − 1) × 0.06, and each pug by (rating − 1) × 0.04. The better you play, the bigger the gain; the worse, the bigger the loss (capped at ±0.8 a month). Ten pugs at 1.5 are about +0.2 skill; ten at 0.7 about −0.12.
  - A strong month past your potential lifts the potential too.
  - While you keep playing (a map in the last 14 days), age only takes half its usual share. More than 14 days without a game, it takes the full share, plus a growing penalty the longer you're away (up to −0.25 a month).
  - The Career tab shows last month's breakdown: your play, age, and time out of play.
  - Simulated players develop as before.

## In 0.5.18

- **Set a team's ranking points.** A ✎ next to each team's points in the rankings, and "Set points" on the team page, let you type what the team should stand on (VRS, or the world ranking in earlier eras). It works for a team you just made too: with a full lineup it's ranked straight away. Like a starting ranking, the points you set fade into what the team earns over six months, so results take over. Points you set are marked ✱ with how much they still weigh, and you can remove them.
- **Stand-ins on team pages.** The Roster tab lists anyone standing in (or playing as a sub) at an event that's on or coming up. The History tab shows each stand-in spell as an orange bar on the roster timeline (players who were never on the roster get their own row, marked *), plus a list of every stand-in and sub with the event and dates.

## In 0.5.17

- **No more silly transfer requests.** "Wants to play at a higher level" now only comes from a standout on a team outside the top 30. If his team is heading for the Major, he stays: at most a rumour that he could look around after it. Once the Major is over, the rumour can turn into a request, or fade. Bigger teams can still come in for a player who's doing well, through normal transfer talks.
- **Stand-ins and subs are marked.** A player who played an event as a stand-in, or as his team's sub, gets a * next to his name in the event's lineups and stats, and a "Stand-in" or "Sub" tag on his matches and in his recent events. His Career tab has a new "Stand-in and sub appearances" list. Stand-ins from earlier events are marked too; subs are recorded from this version on.
- **Broadcast talent, in depth.**
  - **Play or work.** A talent's page has "Start competing" (they're a free agent teams can sign), "Back to pugs only" and "Stop playing". Signed for a team, they leave the desk and drop out of events they were booked for. They come back when they're teamless again or retire. Nobody works an event and plays in it: a talent booked for an event is never picked as a stand-in at the same time.
  - **Fully editable.** The editor now also sets gender, "On the scene from", "Retires on" and how much they play. A new Delete button removes a talent for good; their player profile stays as a normal player.
  - **Future talent.** Set "On the scene from" to a later date and they join then. Until that day they're listed under "Coming to the scene" and never booked. The day they arrive, the news says so.
  - **Retiring.** Besides "End career", you can set a retirement date and they step away on that day.
  - **Import and export.** The talent page has Export (every talent as a JSON file) and Import (adds new ones, updates those with the same nickname and name).

## In 0.5.16

- **Co-op: no more 169.254 addresses.** The host's Co-op tab no longer lists 169.254.x.x addresses. Windows gives those to network adapters that have no connection, and nobody can reach them. A friend who types one is told to use the Tailscale (100.x.x.x) address instead, and "ENETUNREACH" now explains itself.

## In 0.5.15

- **Co-op: each address says who can use it.** The host's Co-op tab now labels every address: Tailscale, Radmin or ZeroTier (only people in that same VPN network can reach it), home network (same house only), and your address on the internet (works after you forward the port on your router). A friend who tries a VPN address without being in that network is told exactly that, and how to get in.

## In 0.5.14

- **Co-op: the firewall button goes further.** When Windows' first "allow access" prompt is closed or cancelled, Windows adds a rule that blocks the app, and that rule wins over any allow rule. "Allow through Windows Firewall" now removes those block rules and allows the app itself on every network type, as well as the ports.
- **Co-op: "No answer" explains how to find the cause.** Ping the host's address first: no reply means the VPN isn't connecting you two (same Tailscale network, or the host shares their PC with you). A reply means a firewall on the host's PC.

## In 0.5.13

- **Co-op: joining over a VPN.**
  - The Host IP box now takes "100.112.11.117:27050" (address and port together), and commas typed for dots work too. Before, that gave "getaddrinfo ENOTFOUND".
  - The host's Co-op tab has an "Allow through Windows Firewall" button. Windows asks for permission once, then the app opens the co-op port and the game server (27015) on every network type. Windows treats VPN adapters like Tailscale, ZeroTier and Radmin as public networks and blocks them, which was the usual cause of "No answer".
  - "No answer" now says what to check.

## In 0.5.12

- **Coach languages.** The coach editor now has the same language box as the player editor: pick the native language, add languages, and set how well they speak each one (0–100, from "a few words" to "fluent"). Thanks Tagatel8.

## In 0.5.11

- **Discord is on.** Discord shows "Playing LIGA Thru Ages". Hover or click to see the year and era, or in a match the score: FACEIT or ESEA for pugs, the two teams for official matches. Switch it off under Settings → This PC.
- **Co-op: VAC off, always.** Every game in co-op starts with -insecure: the host's server (now 1.6 and CZ too) and every guest's game. The app no longer falls back to Steam's own connect link, which would start the game with VAC on. If it can't find your game, it tells you how to start it with -insecure yourself. Before your first co-op match the app asks you to add -insecure to the game's launch options in Steam, so it's on even when Steam starts the game.
- **Co-op: watch the broadcast together.** When someone's match is on the broadcast (the host's, or a guest's pug), everyone in the game gets a 📺 Watch button in the top bar. It opens the same live broadcast, and the host relays a guest's broadcast to everyone else.
- **Co-op: teams belong to the host, unless handed over.** The team editor and every roster decision are the host's. On the Co-op tab the host can hand a team to a guest, who then manages it: roster, bench, roles, sub starts, name and look. Only free agents can be signed that way. The host and the AI leave a managed team alone, and the host can take it back. A guest can be a manager without a player of their own.

## In 0.5.10

- **Fixed: put on the wrong team in game.** When you joined, the game could put you on the enemy team, and you got a 6v4, or a 4v6 with one bot missing. Now humans are locked to your team's side while you join, and the lock is lifted once you're on it, so the halftime swap still moves you along with your team. If you somehow end up on the other side, the app tells you which side to pick. All games.
- **AWPer and IGL.** An AWPer can also be the in-game leader, the one combination allowed, like a few real AWP callers. Set it in the player editor or the quick stat edit (tick "Also the in-game leader" under Role). He counts as the team's caller and its AWPer, and doing both costs him a little in his own play. Teams never set this up on their own.
- **1.6 map pool.** 1.6 now plays a pool of seven maps (Dust II, Inferno, Nuke, Train, Mill, Tuscan, Strike to start). Like Active Duty, it slowly rotates: every 5 to 19 months one map (now and then two) drops out for another from Cache, Cobblestone, Dust, Fire, Overpass, Russka and Vertigo, and a map that came in stays at least a year. The news covers each change, and events keep the pool they started with. Aztec and Prodigy stay out: the bots can't find their way on them.
- **Co-op (experimental).** Switch it on under Settings → This PC and a Co-op tab appears. The host opens their world with a password, and a friend joins and creates or picks a player to play as.
  - The host still runs time, transfers and events, but can't edit, sign, release or re-contract a guest's player.
  - Time can't move on while a guest is in a match, or until every guest says they're ready. If someone isn't, the host can give them a 30-second countdown.
  - Everyone sees who is in a match.
  - When your players meet, you can play together on the host's server or let one of you play. Every game in co-op runs with VAC off and the shared map has no skins, so nothing can touch a Steam account.
  - The password never crosses the network.

## In 0.5.8

- **Your life as a player (Career tab).** Three numbers now follow your player from day to day and change how he plays in every simulated map, by up to a few percent either way:
  - **Energy**: official matches, scrims, pugs, LAN travel and hard practice wear you out; rest brings it back. Under 40 you play worse. Three days running under 15 is a burnout: for two weeks practice does nothing and energy comes back slowly.
  - **Sharpness**: matches, scrims, pugs and practice keep you sharp; days off dull you.
  - **Confidence**: your match ratings move it, up or down.
- **Contract and money.** Your team pays you every month (from your market value and what the team can afford), into your wallet. You can ask for a raise every four months; the odds show your form, your place in the team and what the team earns. Sponsor money now goes into your wallet too.
- **Setup and staff.** Buy a better monitor and mouse when the era has them: 120 Hz from 2010, 144 Hz from 2013, 240 Hz, 360 Hz, 500 Hz. The newest kit is worth about a percent and stops helping once it's two steps behind. Hire an aim coach (practice counts 40% more), a sports psychologist (bad games hurt half as much) or a physio (energy comes back faster and age takes less off your skill). Staff are paid monthly and leave if the money runs out.
- **New things to do each week.** Take days off, a night out with the team (confidence and teamwork, but the press may notice before a LAN), gym and diet (fitness slows the decline that comes with age). There are now four actions a week, and each shows what it costs in energy.
- **Goals every half-year.** Three personal goals that fit where you are, for example a rating target over 15 maps, winning an event of your team's level, getting back into the lineup, a pug rating or a fan count. Each one met wins fans and confidence; missing one costs a little confidence.
- **Give a sub a start.** On any team's Roster tab, "Give a sub a start…" plays a sub or benched player instead of a starter for a whole event or a single match. Teams also do it on their own at B and C-tier events that can't hurt their Major chances. If it's your player who gets the chance, you get a message.
- **Quick stat edit.** A ✎ next to each player on the Players page and on team rosters opens skill, aggression, reaction, attack delay, teamwork, potential and role, without loading the profile.
- **Timelapse export: top 30.** The daily snapshot now keeps the top 30; the race still shows 10 or 20. The season export takes everyone in the top 30 on any day (or 20, or 10), and a new "One day" export gives the top 30 at the end of the day the slider is on (rank, player, country, team, flag, rating). Days recorded before this update have their top 20 in the snapshot, and the rest comes from each player's daily record where it exists.

## In 0.5.7

- **Avatars: many more hairstyles, no more headsets or hats.** 34 men's and 24 women's styles, redrawn with proper strands, curls and coils: buzz, fades, French crop, quiff, pompadour, curtains, flow, man bun, mullet, waves, cornrows, twists, locs, afro and high top; long straight, wavy and curly, bangs and curtain bangs, ponytails, buns and space buns, bob, lob, pixie, shag, wolf cut, half-up, braids, box braids and afro puff. Either gender can pick any style. New options in the editor: highlights (tips, a streak, ombré or roots) with their own colour, parting on the other side, four new beards (horseshoe, boxed, mutton chops, anchor) and six new hair colours. Headsets and hats are gone.
- **Edit coaches.** A coach's page has an Edit button: name, real name, country, birth date, tactics, motivation, development, languages, which team they coach (or none), retired, or delete. Roster exports already carried each team's coach; with free agents ticked they now also carry the coaches without a team ("freeCoaches"), and importing them works.
- **Live verification for any player.** From the Anti-cheat tab or a player's profile you can send any player you don't control for a live verification: six matches over two days on FACEIT's (or ESEA's) PCs. Cheats don't work there, so a cheater plays at his real level. Drop below 80% of the online numbers and it's a ban. A good player who only cheated a little can get through, and now and then a cheat is found on the PC itself. Honest players are cleared and marked verified.
- **Fixed: reported cheaters sat on the watch list for months.** Players you don't control were only ever decided by you, so a case left alone just waited to be cleared. Now, if the reports keep coming, the anti-cheat refers the case within a few weeks on its own: a live verification for anyone with games to compare, a demo review for the rest. A case that reopens after a clearing can be referred again.

## In 0.5.6

- **Stand-in offers for your player.** When your player is a free agent, a team a player short at an event can ask him to stand in. It has to be an event that's running or starts within three days, in his region, and he has to be one of the first free agents the team would look at. The offer comes to your inbox with Accept and Decline. Accept and you play that team's matches at the event yourself: the calendar stops on each one, like on your own team's. Leave it unanswered until the team's next match and it lapses, and the team takes someone else. Nothing happens without your answer. Turn it off in Settings ("Stand-in offers"). Second accounts are never asked.

## In 0.5.5

- **Fixed: a broadcast could spoil its own result.** Opening a broadcast drew the page before the broadcast existed, so the header, sidebars and news showed the finished match: the event "OVER", the winner's news, the new ranking. They stayed that way until you left and came back. The page is now drawn again the moment the broadcast starts, so everything looks live until it ends.
- **Fixed: your challenge account could be picked as a stand-in.** A team short of a player took it and the match was simulated without you. Stand-ins are now never taken from a player someone controls: not your player, not a co-op player, and none of their second accounts. They also skip inactive players and broadcast talent who don't compete. Any challenge account already sitting in an event as a stand-in is taken out.
- **Sponsors on your stream overlay.** Personal sponsors now have a brand (a made-up company with a logo mark and colour), shown on the Career page and under your rank card on the stream overlay ("Sponsored by …"). It doesn't show while you play on a challenge account: that's a new account.

## In 0.5.4

- **League moves are spelled out.** Every league event's prize distribution now says, under each place, where that finish takes a team: up to which division, down to which, staying, playing the ESEA Finals, an ESL Challenger League place or an ESL Pro League place. Qualifiers say which event their top places go to (Majors: Legends or Challengers Stage). A line underneath explains the rules: going up is by playoff finish, going down by the regular-season table, and it applies from the next season.
- **ESEA Finals explained.** The top two of a Finals take ESL Challenger League places next season. Everyone else keeps what their own division gave them. Each division's page also says that its top four play the Finals.
- **"Pro circuit" explained.** A team among its region's strongest by ranking leaves the amateur league for the big tournaments and their qualifiers. The team page now says so, and it's back in the league's top division if its ranking drops. This is what happens to a strong team after the Finals, whatever its place there.
- **Install the .NET SDK from the app.** Settings (next to the load time) shows which .NET SDKs this PC has, with a button that downloads Microsoft's official .NET 10 SDK installer and runs it (Windows asks for permission). The plugins come ready-built, so it's only needed if a match still says skins or the bot plugins were skipped. The app also finds a freshly installed SDK without a restart.

## In 0.5.3

- **Challenge accounts are real accounts.** You name it when you make it, and it gets its own player profile, in the Players list like anyone else, with no rank badge beside the name. It plays exactly like your player (same skill) and shares your daily pug limit, but in lobbies, on the scoreboard and on the stream overlay it's simply a new account: nothing mentions your main. Its profile says which player it's linked to, and your player's profile lists his other accounts. Challenges from earlier versions become accounts of their own, keeping their Elo and record.
- **Bots: worse aim, normal reactions.** Low-level bots reacted far too slowly and sometimes stopped shooting. Now even the weakest reacts within about half a second and keeps firing once he does; what stays bad is the aim (starts further off, settles slowly, slower swings). Only players under 170 overall are held back: 170 and up play at full strength.
- **Fixed: skins and the bot-pack fixes needing the .NET SDK.** The CS2 skins plugin, the bot drop plugin and the grenade and flash fixes now come ready-built for both .NET 8 and .NET 10 CounterStrikeSharp, and work with any CounterStrikeSharp version. Before, only the CS2-Bot-Improver version was ready-built, so on a PC without the .NET SDK, LIGA's own CounterStrikeSharp skipped skins.
- **Fixed: flashes on bots with CS2-Bot-Improver (Windows).** On Windows the pack hooks the bot's own blind function and skips it when it decides a bot "saw the flash coming", so the game never blinded the bot at all. The fix only restored blindness the game had set, so there was nothing to restore. Now the flash's own duration is put on the bot.

## In 0.5.2

- **Teams are slower to bench.** It takes a longer, clearer slump on a losing team before they talk about a player, longer before they look for a replacement, and weeks of looking before they bench him. After any lineup change they wait two months. They still look around: scouting and replacement searches go on as before.
- **Subs.** Teams with the money (now and then a smaller one) sign a sixth player to sit ready, shown as "Sub" on the roster. He comes in when the team is struggling or when he's been on fire in pugs. The player he replaces becomes the sub, so it can go back and forth over time. A sub knows the deal, so he's patient on the bench for months before asking to leave. Never during an event, or in the four days before one.
- **Broadcast talent have player profiles.** Former pros keep their own and can still come out of retirement. Everyone else gets a casual profile: most play pugs now and then, some don't play at all, and a rare few compete. Now and then one who plays well in pugs decides to give competing a real go and looks for a team. Profiles link to and from the talent page.
- **Challenge accounts have their own profile.** Each one has a page showing its rank, Elo, record and recent games, linked to and from the main player's page. While you play on it, the stream overlay and casters now show the challenge account's name and rank, not your main's.
- **Low-level bots play like low-level players.** Below an overall of 140 a bot is held back, harder the lower it is: slower to react and fire, a crosshair that starts further off and settles slowly, slower swings onto targets, worse decisions. Around 40 it plays like a beginner. Pros are unchanged. If CS2-Bot-Improver's own configs are in your game folder from a manual install, they put every bot on difficulty 5 with vision across the map. For each match they now follow the average level of the players instead: difficulty, sight distance and aim.

## In 0.5.1

- **New: the app updates itself.** On start (and every six hours) it checks GitHub for a newer release and downloads it in the background. A small bar in the corner shows progress, then "Restart and update". If you don't restart, the installed version updates by itself when you quit. A portable copy saves the new exe next to the old one and starts it on Restart. It never installs during a match, and it only takes full releases, never test builds.
- **Major odds are realistic.** The forecast now plays out every event each team is still in before the invite date: how deep it goes depends on its strength against that field, and what it gains depends on the event's size and prize split. A low-ranked team gains far more from a deep run than one already near the top. It also covers last-chance spots and lineups that fall apart. A team with any real way in never shows 0%: it shows "<1%". In a test run, every invited team had at least 1% three weeks before invites, and over 90% of the "80%+" teams made it.
- **A Major comes first.** A team signed up for another event on the Major's dates that hadn't started yet used to lose its Major invite. Now it pulls out of that event, and the event fills its place.
- **Major rosters are locked.** Once a team has qualified for a Major (invited or through a qualifier), nobody joins, leaves or is traded until it's out of the Major or the Major ends. A team short of players can still sign one to make up the numbers. A contract that would run out during the Major runs to the end of that month instead.
- **Contracts fit the team.** Long deals (one to three years) are only at tier-1 teams or teams with real prize income. Tier 2 offers up to two years for its best players and 6–18 months otherwise. Everyone else signs three to six months, up to a year for a really good player. Existing long deals at small teams are cut back once. Also fixed: a renewed contract never came up for renewal again, so the player just left when it ran out.
- **Fixed: pug party top-ups.** A player with one pug left who joined your party was back to the full daily limit after the game. Now they keep their own number for the day and leave the party when it runs out.
- **New accounts are new.** Players generated while the world runs (prospects, youth, new free agents, viewers, players' kids) have an account created on the day they appear.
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
