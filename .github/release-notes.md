> **Version 0.8.3.** The app updates itself from 0.5.1 on. On 0.5.0 or a test build, install this one by hand once.

## New in this update

### Big worlds run smoother
Tested on a world of 14,000 players with a year and a half of history:
- **Clicks redraw faster.** Every page draw now works out form, records and team results once instead of once per line. Before, each form lookup rescanned every match ever played. The News page went from about 2.5 seconds per click to about 0.3 (and nearly instant after that on the same day, since stories about past days are kept). The Players and Pugs pages are about a tenth of a second.
- **The Pugs page no longer lists every player** in the "play manually" picker on every draw (14,000 entries each time). Type two letters to search instead.
- **A day passes about three times faster.** Forming the day's pug premades weighed every player in a region against every other (seconds a day in a big world); it now looks at players near the group's rating plus their teammates and friends, with the same preferences. A day went from about 8.4 seconds to about 2.5.
- **Autosave waits for a pause.** Writing out a big league takes a moment (about 0.6 seconds here), so it now waits until you stop clicking for a couple of seconds, never more than 30 seconds after the first change. Closing the window still saves anything waiting.
- No player or roster data is changed by any of this.

### Photos in lobbies only for players who have one
- **The FACEIT matchroom and the queue slots** show a player's photo only if he has one: photos are taken at LANs (B tier and up), so a player who hasn't played one yet shows the default silhouette, the same as on his player page. A player with photos shows his latest.

### Overalls are back as they were
- **0.8.0's change to overalls is undone.** It recalculated every player's overall, which changed numbers in saves and pushed many players to 198. That shouldn't have happened. When a league is opened in 0.8.1, every player gets back the skill, overall and history he had before 0.8.0, to within 0.1 skill (in testing, every overall came back exactly). The one thing that can't be recovered exactly: a potential that 0.8.0 had pushed to 100 (about 2% of players in testing) is set to the middle of what it could have been.
- **The overall still means what it always did** (skill + aggression), and the simulation, new players and HLTV ratings work as before 0.8.0.
- **What stays: how bots play from the overall in the real game.** Bots under 170 used to be held back with sloppy aim, then jumped to the sharpest aim in the game at 170, so a pro rated 140 aimed worse than a pub player. Now aim, reactions, first-shot delay and decisions follow the overall on one smooth curve: 150 plays like the game's own Expert bots, 190+ near the sharpest the game allows, and even the weakest still aim and react like people who know the game. The CS2 bot packs follow the same scale.
- **Labels on player pages:** under 100 weak to okay, 125 decent, 150 good, 170 really good, 190+ world class.
- **Backups from now on.** The first time a league is opened in a new version of the app, a copy is kept in saves/backups (the newest five per slot), so an update can never take a league away.
