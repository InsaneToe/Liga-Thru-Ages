> **Version 0.8.0.** The app updates itself from 0.5.1 on. On 0.5.0 or a test build, install this one by hand once.

## New in this update

### Player overalls, rebuilt
- **The overall now means how good a player is.** It used to be skill plus aggression, so an entry fragger (aggression 90) was rated far above a lurker or AWPer (35-40) of the same skill: a star AWPer could sit at 130 while an average entry was at 157. Now it's skill × 2, out of 200. Aggression is playing style.
- **The scale:** under 100 weak to okay, 100 average, 125 decent, 150 good, 170 really good, 190 and up world class. Player pages show the band next to the number.
- **The bots in the real game follow it.** The old setup held every bot under 170 back with sloppy aim (the slower its starting aim and swing, the lower it was rated) and then jumped to the sharpest aim in the game at 170. A pro rated 140 aimed worse than a pub player. Now aim, reactions, first-shot delay and decisions follow the overall on one smooth curve: 150 plays like the game's own Expert bots, 200 like LIGA's Elite. The weakest players still aim and react like people who know the game. This goes for CS 1.6, Source, CS:GO and CS2 (the bot profile is packed into the game), and the CS2 bot packs follow the same scale.
- **The simulation follows it too.** Strength comes from the overall, with only a touch from style (teamwork, reactions, hesitation). In testing a team of 190s beat a team of 150s on about 93% of maps and a team of 170s on about 75%; 150 against 140 was about 66%. A 195 star in a mixed team went 1.51 K/D while a 100 still went 0.71: the better player clearly shows, the weaker one still gets his kills.
- **New worlds** are generated on the new scale: in a 2025 test, the top five teams' players had a median of 184 (best 194), teams 6-15 160, 16-30 128, the rest around 100, whatever the role.
- **Your world is converted once on load.** Each player's skill is redrawn from what he could do in the old simulation (skill, plus what his aggression was worth there), then put on the new scale. Who's better than whom stays the same, the very top is squeezed so 200 stays out of reach, potentials keep their room to grow, and the overall history follows. In a test world, the top five teams' players landed at a median of 178 (best 196), teams 6-15 at 155, 16-30 at 121, the rest around 100.
- **Climbing the top is hard.** From 180 every gain shrinks, to a quarter at 198, so only a handful of players reach the high 190s.
- **HLTV rating to overall:** 1.40 is 200, 1.36 195, 1.20 182, 1.00 155, 0.80 125. It now sets skill only and leaves aggression as the player plays.

### Approving one roster move is quick again
- **No more freeze on a single Approve.** After a signing for a team that's still short of players, the game looks for that team's next target straight away. It used to run the whole world's suggestion pass for that, without the shortcut that remembers each player's form and each team's results, so every lookup rescanned every match ever played. The longer a world ran, the longer the freeze. Now it looks at that one team only, with the shortcut on: about 10 times faster in a 2.5-year test world, and it no longer grows with the world's history. "Approve selected" got the same shortcut for its checks.

### Scouting works quietly
- **No more news about teams taking notice.** Teams still keep their watch lists every week, and players still build buzz from form and events, but nothing gets written about it: no "turning heads", "bigger teams are circling" or "Rumour: ... have been watching" posts. FACEIT and ESEA milestones still make the news, without a list of interested teams.
- **Where it shows.** Roster suggestions ("have been watching ..."), the moves teams make, and, for your own player, the usual "interested in you" inbox note. The "Who they're watching" card on team pages and the "Being watched by" line on player pages are gone.
- **Faster weeks.** The weekly watch-list pass now works out each player's form once instead of once per team.
