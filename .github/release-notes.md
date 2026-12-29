> **Version 0.8.1.** The app updates itself from 0.5.1 on. On 0.5.0 or a test build, install this one by hand once.

## New in this update

### Overalls are back as they were
- **0.8.0's change to overalls is undone.** It recalculated every player's overall, which changed numbers in saves and pushed many players to 198. That shouldn't have happened. When a league is opened in 0.8.1, every player gets back the skill, overall and history he had before 0.8.0, to within 0.1 skill (in testing, every overall came back exactly). The one thing that can't be recovered exactly: a potential that 0.8.0 had pushed to 100 (about 2% of players in testing) is set to the middle of what it could have been.
- **The overall still means what it always did** (skill + aggression), and the simulation, new players and HLTV ratings work as before 0.8.0.
- **What stays: how bots play from the overall in the real game.** Bots under 170 used to be held back with sloppy aim, then jumped to the sharpest aim in the game at 170, so a pro rated 140 aimed worse than a pub player. Now aim, reactions, first-shot delay and decisions follow the overall on one smooth curve: 150 plays like the game's own Expert bots, 190+ near the sharpest the game allows, and even the weakest still aim and react like people who know the game. The CS2 bot packs follow the same scale.
- **Labels on player pages:** under 100 weak to okay, 125 decent, 150 good, 170 really good, 190+ world class.
- **Backups from now on.** The first time a league is opened in a new version of the app, a copy is kept in saves/backups (the newest five per slot), so an update can never take a league away.

### Approving one roster move is quick again
- **No more freeze on a single Approve.** After a signing for a team that's still short of players, the game looks for that team's next target straight away. It used to run the whole world's suggestion pass for that, without the shortcut that remembers each player's form and each team's results, so every lookup rescanned every match ever played. The longer a world ran, the longer the freeze. Now it looks at that one team only, with the shortcut on: about 10 times faster in a 2.5-year test world, and it no longer grows with the world's history. "Approve selected" got the same shortcut for its checks.
