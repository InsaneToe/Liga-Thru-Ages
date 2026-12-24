> **Version 0.5.33.** The app updates itself from 0.5.1 on. On 0.5.0 or a test build, install this one by hand once.

## New in this update

### Bots and grenades
- **No more three or four HEs in a row.** The bot pack hands a bot a new grenade for each recorded lineup, so a bot could throw several HEs, smokes or molotovs one after another. Now every grenade a bot throws counts against its round: two flashes, one smoke, one HE, one molotov or incendiary, and one decoy. Once a kind is used up, a new one is taken away (paid back if bought), and a lineup that would throw it doesn't happen. The count starts again every round. This is in CS2 (LIGA guard plugin 2.4) and now CS:GO too (a new plugin, only loaded during your matches). People playing are never touched.

### Rosters: you decide
- **With "Teams make their own moves" unchecked, nothing on any roster changes by itself.** Before, the form watch could bench starters and buy their replacement from another team. Short teams signed players, academy players over the age limit were moved, contracts ran out, stand-ins were brought in, and new academies signed free agents. Now each of these waits for you in the suggestions; urgent ones (a short team, a needed stand-in) go to the top. Contracts roll over a year instead of running out.
- **Players people control are never moved by the game:** your player, co-op players and Discord-linked players, whether teams make their own moves or not.

### Bans
- **A ban length you choose stands.** A 7-day ban on a tier-one pro caught cheating at a Major or S-tier event used to become a lifetime ban. That rule now applies only to the automatic anti-cheat. Caught again after the ban, he still gets a repeat-offender ban.

### Discord bot
- **"Missing Permissions" fixed and explained.** The invite link now asks for everything the bot needs: View Channel, Send Messages, Embed Links, Read Message History and Send Messages in Threads. Inviting it again with the button updates its permissions.
- **Check permissions** names exactly what the bot is missing in the results channel and where to allow it. It also runs when the bot comes online.
- A post that fails now says why in the bot's box instead of failing silently.

### The venue (walk around the LAN)
- **Much smoother.** The still crowd, the stage light, the darkness and the LED screens are drawn once per room instead of every frame; a full arena frame went from about 31 ms to 12 ms. Movement runs at the same speed on any monitor (60 steps a second), and a slow computer switches to plain resolution by itself.
- **No more sudden freezes.** The world isn't saved while you walk around (it's saved when you leave), and every room is prepared when the venue opens.
- **No more walking on by itself.** Movement keys are let go of properly when a button or dialog takes focus or you switch windows.
- **Clearer steps as a player.** On match day a checklist shows what to do before your match: teammates, coach, warm-up, food, then walk out on stage. Each step says where it is and what it helps, a green arrow points to the next one, and clicking a step walks you there. A short "How it works" explains it the first time. On a day your team doesn't play, it suggests things to do at the event.
