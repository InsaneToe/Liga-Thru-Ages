> **Version 0.5.48.** The app updates itself from 0.5.1 on. On 0.5.0 or a test build, install this one by hand once.

## New in this update

### Fair bots (CS2)
- **Bots no longer know where you are when they shouldn't.** The bot pack's AI let every bot hear gunfire, footsteps, reloads and grenades at any distance, so any sound you made told the whole enemy team exactly where you were, and they'd turn and aim right at you. CT bots also heard the bomb beep and its pickup from anywhere. Bots now hear at normal range, like a player.
- **Natural aim:** bots have their normal crosshair sway back. They don't fire before their aim settles, and they don't take long sniper shots whatever the spread. Bots also no longer notice everyone the moment they come into view.
- **No seeing through smoke:** the pack revealed anyone who hurt a bot, and anyone defusing, to every bot through smoke. Those reveals are refused now.
- **Sight range follows the players' level** instead of always reaching across the whole map.
- **Fixed: bots could still throw more grenades than they could have** (three HEs in a row). The lineup system makes its smokes, HEs and molotovs in a way that slipped past the grenade check. Those now count too, and a bot has to own each one. The CS:GO limiter got the same safety net.
- The pack's fair improvements (peeking, dodging, no knife out when running, bomb play, aim spots) all stay.

### Roster exports keep teams exactly as they're set up
- **Exported rosters now mark each player's spot (`"slot"`): starter, sub or bench.** Importing sets every team up exactly like that, in the same order. A team with only four starters stays at four, subs stay active behind the starters, and benched players stay benched. Before, the first five players always started and everyone else ended up on the bench.
- **Older packs without slots** import as before.

### Fixed: Refresh on suggested roster moves froze big saves
- **Refreshing the suggestions could freeze the game for minutes on a large save.** The 90-day return cooldown looked through the recent transfer history again for every player and team it checked, thousands of times per refresh. It now builds that once a day and looks it up instantly. In a test save with 4,300 players and 30,000 moves, a refresh went from 3.3 seconds to under half a second, and it no longer grows with the size of the history.
