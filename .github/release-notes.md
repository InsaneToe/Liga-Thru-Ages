> **Version 0.5.41.** The app updates itself from 0.5.1 on. On 0.5.0 or a test build, install this one by hand once.

## New in this update

### Short teams can sign during an event
- **A team short of players can now sign someone in the middle of an event** instead of waiting for it to end while forfeiting every match. That covers a signing, a trial, a transfer or a loan that brings a player in without pushing anyone out. A swap that pushes someone out still waits until the event is over.
- **The team plays again as soon as it has five,** at a LAN too: matches already forfeited stay forfeited, and the rest are played. The same goes for a stand-in who agrees to help.
- **With teams making their own moves off,** a short team's signing is suggested (marked urgent) the next day once an event is running, and you can approve it right away.

### Press conferences in your own words
- **With the AI storyteller on (Interviews), the venue press conference is a real interview.** The event's interviewer leads, and reporters from other outlets in the room can ask too. The questions come from what's going on: your form, the next opponent, rumours, a transfer request. Up to 4 questions.
- **You type your own answers.** Nothing is ever written for you. The published piece quotes only what you said, and fans, relationships and any fallout follow from it, just like other interviews.
- **Quick answers** (the preset choices) are still there, and are what you get when the AI is off.

### Casters stay on after the match
- **The casters no longer cut out when a map ends.** The overlay switches to the results screen and the casters stay on screen over it: they wrap up the score, name the standout player and say what's next.
- **Then they hand over:** to the analyst desk if the event has one, otherwise a sign-off. After that it goes to the "Around the world" screen.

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
