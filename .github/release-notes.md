> **Version 0.5.39.** The app updates itself from 0.5.1 on. On 0.5.0 or a test build, install this one by hand once.

## New in this update

### Discord players run their own careers
- **Every move involving a Discord player goes to that person first.** They get a DM with **Accept** and **Decline** buttons, and can also use the new `/offers` command. The DM shows what you'd see in the game: the team, its world rank, the fee, who they'd replace and the reasons. This covers:
  - **Moves:** a signing, a transfer, a loan, a trial, or a call-up from the academy.
  - **Stand-ins:** a short team at an event asks a free Discord player to stand in. Only those who say yes play, and they're picked first.
  - **Contracts:** a new contract offer to sign or let run out. No answer by the deadline renews it.
  - **Retiring:** retire now or play another year. No words are written for them.
- **Their answer decides:**
  - **Accept, with teams making their own moves:** the move happens right away. If an event is in the way, it goes through when the event is over.
  - **Accept, when you decide the moves:** it waits for your Approve, marked "✓ agreed".
  - **Decline:** it's dropped and not offered again for a while.
  - **Before they answer:** nobody can approve the move for them; the suggestion shows "Waiting for … to answer in Discord".
- **You see it all:** Bets & Pick'em → Discord → Requests lists every offer and answer. `/me` shows when something is waiting.

### Chat training
- **Messages count every 30 seconds** (was 45). The limit is now **+2 overall per game day**, with room again when the next day is played, instead of the weekly cap.

### Fixed: teams missing from their own ranking graph
- **The team page's world ranking graph kept only the top 60 each week,** so a team ranked lower showed "–" and its line stopped. Every ranked team is now kept, packed small (about 600 bytes a week for 200 teams), and the axis runs as far as the team's rank goes. The history is worked out again the first time you open a team.

### Pugs grow players
- **Pug results count for growth at half the weight of official matches,** against what the lobby expected and weighed by how the player played.

### Records
- **Alt (challenge) accounts never hold records,** official or pug.
