> **Version 0.6.0.** The app updates itself from 0.5.1 on. On 0.5.0 or a test build, install this one by hand once.

## New in this update

### 0.6: map pools, world setup and editing fixes
- **The map pool follows the game you pick.** Choose CS:GO (or any game) when you create a world, or later in Settings, and events play that game and its maps, whatever the year. Picking a game that isn't the year's turns off "Change game with the years". Events that haven't started switch over, and the Active Duty and 1.6 scene pools follow the game you play.
- **New worlds start in Settings:** once a world is created, you land on Settings with a card asking you to go through everything before you play.
- **You set the age rules:** the youngest age for a main team and the academy ages (from and to) are set when you create the world, and can be changed in Settings. Generated players follow them.
- **Benched shows in red** on the team roster and the player page (Starter stays green).
- **Edit team: the colour picker no longer covers the logo.** The team colour sits under the logo now. Click the logo itself to choose the colour, and the preview updates as you pick.
- **Fixed: a coach's birth year could run on** (typing 1984 then 1994 gave 19841994). It works like the player's now, and so do the other date fields.
- **Roster exports keep AWPer + IGL:** a player who is both is exported with `"igl": true`, and comes back as both. "AWPer/IGL" as the role works too.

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
