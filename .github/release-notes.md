> **Version 0.8.4.** The app updates itself from 0.5.1 on. On 0.5.0 or a test build, install this one by hand once.

## New in this update

### Pick'Em for your Discord server
- **`/pickem` in Discord.** Everyone in the world's Discord server can play the Major Pick'Em: two teams to go 3-0, two to go 0-3 and six to advance in a Swiss stage, a team per group in a group stage, the whole bracket in the playoffs (pick a team three times to make it champion). `action:Auto-fill` fills the rest from the rankings, `action:Remove` takes a pick back, `action:Table` shows everyone's standing. Picks lock when a stage's first match starts. The bot adds the new command to your server by itself when the app starts.
- **The bot announces** each stage when its Pick'Em opens, posts the table when a stage ends and everyone's coin when the Major is over (Bronze, then one step up per stage passed, as yours).
- **The calendar waits.** While the bot is on, the calendar stops once at each stage so people have time to pick, even if you've already made yours.
- **In the game,** Discord players' picks show next to yours and the talent's on the Major's Pick'Em tab.

### Armory stars: how to earn them
- **Stars are earned by playing,** with an Armory Pass that still has stars to earn: every pug or FACEIT/ESEA match counts once, every map of a team match once, and every 2 make a star, up to 5 stars a week (the week starts Monday). Team matches count the next morning. Without a pass, matches earn nothing. Before, stars came in on Mondays whether you played or not, and the page didn't say you needed a pass first.
- **The Armory card says all this,** and shows the stars to spend, still to earn, this week's count and when the next one is a match away. A toast tells you when you earn one.

### Suggested moves say why they can't happen
- **"No longer possible" now says why:** the player joined another team, a cooldown after leaving that team (with the days left), age or a women's team, being inactive or a second account, the player it replaced already left, or the roles it would break (two IGLs, no AWPer, no shared language).

### Lineup status in HLTV's colours
- **Starter, Substitute and Benched** on the team page and player pages now use HLTV's own badge colours.

### Big worlds run smoother
Tested on a world of 14,000 players with a year and a half of history:
- **Clicks redraw faster.** Every page draw now works out form, records and team results once instead of once per line. Before, each form lookup rescanned every match ever played. The News page went from about 2.5 seconds per click to about 0.3 (and nearly instant after that on the same day, since stories about past days are kept). The Players and Pugs pages are about a tenth of a second.
- **The Pugs page no longer lists every player** in the "play manually" picker on every draw (14,000 entries each time). Type two letters to search instead.
- **A day passes about three times faster.** Forming the day's pug premades weighed every player in a region against every other (seconds a day in a big world); it now looks at players near the group's rating plus their teammates and friends, with the same preferences. A day went from about 8.4 seconds to about 2.5.
- **Autosave waits for a pause.** Writing out a big league takes a moment (about 0.6 seconds here), so it now waits until you stop clicking for a couple of seconds, never more than 30 seconds after the first change. Closing the window still saves anything waiting.
- No player or roster data is changed by any of this.

### Photos in lobbies only for players who have one
- **The FACEIT matchroom and the queue slots** show a player's photo only if he has one: photos are taken at LANs (B tier and up), so a player who hasn't played one yet shows the default silhouette, the same as on his player page. A player with photos shows his latest.
