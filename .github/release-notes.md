> **Version 0.9.4.** The app updates itself from 0.5.1 on. On 0.5.0 or a test build, install this one by hand once.

## New in this update

### Career milestones
- **A player's Achievements tab lists his milestones**, each with the day, the event and the map it came on: the official debut and map counts (50, 100, 250, 500, 1,000…), career kills (100, 500, 1,000 up to 20,000), aces, clutches, opening kills, headshot kills, events and LANs played, Majors played, titles, Major titles and event MVPs. Underneath: the next few coming up and how far away they are. They're worked out from the matches themselves, so worlds you already have show them all.

### Fix: MVPs frozen by a disqualification
- **When a team was disqualified from an event, its MVP was frozen as it stood that day,** so an award decided with the older rules never changed, even after the fixes above. Every frozen MVP is decided again on load with the current rules (a cheater's stats stay void, and an award that lands on the disqualified team is vacated). New disqualifications freeze the MVP with the current rules.
- **The MVP card says why** when the event's best-rated player isn't the MVP: too few maps, his team's placing and margin, or an award settled by a disqualification.

### Fix: the champions' star could miss out on MVP
- **A player counted for the MVP only with half the maps of the busiest player at the event.** A team that came in at the last Swiss stage plays far fewer maps than one from Stage 1 (which can play 30 or more), so the champions' best player, with a 2.41 over 13 maps, could be left out and the MVP went to the runner-up. Now it's half the maps of his own team's busiest player (and at least a handful).
- **A player's team at the event is the one he played most maps for,** falling back to his team when a saved lineup left him out, so no one ends up with no team and no placing.
- Past events show the corrected MVP.

### Event MVP: the clearly best player can win it
- **A player whose team didn't reach the final can now be MVP when he was clearly the best at the event:** the best weighted rating there and far enough ahead of the best finalist for how far his team went (a semi-finalist 22% and 0.25 above, a quarter-finalist 35% and 0.40, anyone out earlier 60% and 0.70, with at least half the maps of the busiest player). Before, only a semi-finalist could, so a 2.41 over 13 maps lost the MVP to a 1.20 finalist. Past events show the corrected MVP.

### Fix: playing as your player in team matches
- **A FACEIT or ESEA ban no longer keeps a player out of team matches.** Any ban took a player out of his team's lineup, so if the anti-cheat on the pug platform banned your player (for example after turning down a verification), you could only spectate your team's matches. A platform's ban now only stops that platform's pugs, as in real life; tournaments and leagues play him as normal. Bans for cheating in official matches still count everywhere.
- **A low account banned for refusing a flight it should never have been offered gets the ban lifted** (the next day in the game) and the smurf check instead.
- **The match screen says why** when your player is on one of the teams but can't be played (banned, on leave, benched or left out of the lineup), and "Play as" is on by default whenever he's in the lineup.

### Player of the Year: big events, the whole year
- **Only Majors and S-tier events count.** No other maps, titles or placements add anything (in a year with no Major or S-tier event, A-tier counts instead). Players need the minimum maps (Settings) at those events to qualify.
- **The whole year is what's rewarded.** The rating is pulled hard toward 1.00 until a player has around 70 big maps, and every month with 3 or more big maps adds 8 points. So a 1.20 across the year beats a 1.45 from a late run: in a test season, a 1.48 over 60 maps in three months finished behind players at 1.26 to 1.37 all year. A player's breakdown shows his months.

### Promoted, not transferred
- **A move from an academy to its main team is a promotion** ("X is promoted from Spirit Academy to Spirit"), and the other way a move down. No transfer fee in the headline.

### Team cards in roster order
- **The Teams page's cards list starters first,** then substitutes, then benched players, like the team page.
