> **Version 0.7.4.** The app updates itself from 0.5.1 on. On 0.5.0 or a test build, install this one by hand once.

## New in this update

### Player photos follow time
- **Photos are taken at LANs of B-tier or higher** (Major, S, A, B), at the start of the event, for every player in each team's lineup, in that team's kit. A team that enters a later stage (Stage 2 or 3 of a Major) is photographed when its stage begins. C-tier LANs and online events don't take photos; before, only teams reaching a LAN's playoffs got one.
- **Every player keeps all his photos with their dates.** What shows for a day is the latest taken by then:
  - nothing before his first LAN;
  - after a transfer, his old team's photo until his next LAN;
  - his last photo for good after he retires.
  The photo shows his age when it was taken.
- **Where dated photos show:** the team ranking graph's lineup on hover, match pages and an event's top players. Everywhere else shows the latest photo.
- **Existing worlds:** photos are rebuilt once from the world's history under these rules, and an older photo the new rules wouldn't give is kept.

### Roster import: close spellings are asked about, not doubled
- **The import now catches the same player written a little differently** (Techno in the pack, Techno4K in your world):
  - one name is the other plus a short tag;
  - a letter or two off, or two letters swapped;
  - digits standing in for letters.
  It needs a second sign too: on that team here, the same real name or birth year, the same country and role, or a player you control. That keeps a big pack from raising false alarms; re-importing a whole world raises none.
- **These go under "Maybe already in this world"**, with the reason, and you choose:
  - the same player, keeping this world's version (the default for a player you control);
  - the same player, taking the pack's version, either with the pack's nickname or keeping yours;
  - skip him;
  - or two separate players.
  Choosing the same player means he isn't released from his team for being "missing" from the pack.

### Fixes: challenge accounts and the Major lock
- **Challenge accounts are cleared with your main.** A challenge account whose main has passed a FACEIT (or ESEA) LAN verification in the last two years is cleared along with it. Any open anti-cheat case or verification on it is lifted, with an inbox message, and reports against it no longer build a case. When a main passes a verification, its challenge accounts are cleared on the spot. The profile shows "LAN verified (main)".
- **Only teams in the Major are held.** Teams not making the Major have no Major restrictions any more: the "won't risk their VRS core" hold before invites now only applies to teams with at least a 50% chance of an invite. Moves involving a team still in the current Major (signing one of its players, for example) stay blocked until it's out.
- **Eliminated teams are freed between stages.** In the days between two Major stages, every team that had entered still counted as alive, so teams knocked out in Stage 1 stayed locked until Stage 2 began. Now only teams with a stage still to play are held.
