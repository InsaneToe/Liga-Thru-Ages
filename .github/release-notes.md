> **Version 0.9.5.** The app updates itself from 0.5.1 on. On 0.5.0 or a test build, install this one by hand once.

## New in this update

### Fix: VRS on played matches shows the points of that day
- **A played match's VRS card showed today's points,** so old matches in a team's history changed every time the ranking moved. It now shows both teams' points and ranks as they stood on the day of the match, before and after it, with the date in the header.

### Fix: MVPs frozen by a disqualification
- **When a team was disqualified from an event, its MVP was frozen as it stood that day,** so an award decided with the older rules never changed, even after the fix below. Every frozen MVP is decided again on load with the current rules (a cheater's stats stay void, and an award that lands on the disqualified team is vacated). New disqualifications freeze the MVP with the current rules.
- **The MVP card says why** when the event's best-rated player isn't the MVP: too few maps, his team's placing and margin, or an award settled by a disqualification.

### Fix: the champions' star could miss out on MVP
- **A player counted for the MVP only with half the maps of the busiest player at the event.** A team that came in at the last Swiss stage plays far fewer maps than one from Stage 1 (which can play 30 or more), so the champions' best player, with a 2.41 over 13 maps, could be left out and the MVP went to the runner-up. Now it's half the maps of his own team's busiest player (and at least a handful).
- **A player's team at the event is the one he played most maps for,** falling back to his team when a saved lineup left him out, so no one ends up with no team and no placing.
- Past events show the corrected MVP.

