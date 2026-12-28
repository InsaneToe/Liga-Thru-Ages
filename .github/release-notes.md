> **Version 0.7.3.** The app updates itself from 0.5.1 on. On 0.5.0 or a test build, install this one by hand once.

## New in this update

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

### Hot runs: the world notices a player putting up ridiculous numbers
- **A run** is a 1.25+ rating over a player's last 10 maps (1.18+ over 20), in the top 3% of everyone's form right now, with at least 6 maps in two months. The average pro sits at 1.00. At most 8 runs are counted at a time, so it means something.
- **The booth reacts the way the scene does, stage by stage:** first noticing ("keep an eye on him"); for an online run, doubt until he does it on LAN; "he's done it on LAN, it's real"; "how long can this last, when's the bad game?"; and after three months or 40 maps, nobody's surprised any more. A bad map gets talked about, and so does whether the run survives it. A run that ends in a ban gets called out.
- **News** when a run starts, when an online run is proven on LAN, and when it ends.
- **Obscure stats, only when they stand out:** opening duel win rate, clutches of 1v2 or worse, 4Ks and aces, rating on this map, in deciders, on LAN against online, against top-10 teams, thirty-kill maps, his worst rating in 20 maps, headshot rate, ADR in losses against wins, KAST, swing per round, straight maps at 1.00 or better.
- The AI casters and the desk get these first, with a note on how to react at each stage.

### Teams take note of players in form
- **Buzz from form:** buzz now builds week by week from sustained match form (1.15+ over 8+ maps, above his own teammates; more on a hot run), not only at the end of an event. "Turning heads" news comes once, not every time he dips under the line and back.
- **Watch lists:** a struggling team (4 or fewer wins in its last 10, or sliding 8+ places in the rankings) keeps a short list of players it's watching. They're in its region or nation, a real upgrade on its weakest starter, in form, with young ones on the way up included. Nobody on a clearly better team is on it. The list shows on the team page ("Who they're watching") and on the player ("Being watched by"), and sometimes leaks as a rumour.
- **Acting on it:** struggling teams go to that list first for replacements, trials and buy-outs. They also lower the bar for a young player in form, and a candidate's recent form now counts, not just his level.

### Roles: AWPer + IGL, and Hybrid AWPer
- **For your player:** under Career you can now ask for **AWPer + IGL** (keep the AWP and take the calls) or **Hybrid AWPer** (the team's second AWPer: rifles most rounds and takes the AWP when the money allows). Each has its own odds and reasons.
- **Hybrid AWPer:** next to a main AWPer, the hybrid is the one who rifles; on his own he's the AWPer. In the game his bots buy rifles first with the AWP as a fallback, and the AWP rule lets him keep one he picks up.
- **In the world:** a team without a caller can hand the calls to its AWPer, and a team's second AWPer settles in as a hybrid.
- **Editors and packs:** both player editors have the hybrid option, and roster packs export and import `hybrid: true`.

### Pistols, force buys and saves counted right
- **Each map's own rules:** pistol rounds and the half are counted from the round count the map was played under. That's now stamped on every map; older maps tell it from their score. Before, a world running through the CS2 switch counted MR15 maps as if they were MR12.
- **Simulated maps count too:** force buys and ecos from maps simulated round by round now count in the team's economy numbers. Before, only maps played in the game did.
- **HLTV's bands for games you play:** a full buy is a $20,000+ team ($4,000 each), a force or semi-buy $10,000–20,000, below that an eco or save.
- The economy card adds each team's saves and force buys.
