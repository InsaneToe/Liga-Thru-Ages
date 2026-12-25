> **Version 0.5.47.** The app updates itself from 0.5.1 on. On 0.5.0 or a test build, install this one by hand once.

## New in this update

### Roster exports keep teams exactly as they're set up
- **Exported rosters now mark each player's spot (`"slot"`): starter, sub or bench.** Importing sets every team up exactly like that, in the same order. A team with only four starters stays at four, subs stay active behind the starters, and benched players stay benched. Before, the first five players always started and everyone else ended up on the bench.
- **Older packs without slots** import as before.

### Fixed: Refresh on suggested roster moves froze big saves
- **Refreshing the suggestions could freeze the game for minutes on a large save.** The 90-day return cooldown looked through the recent transfer history again for every player and team it checked, thousands of times per refresh. It now builds that once a day and looks it up instantly. In a test save with 4,300 players and 30,000 moves, a refresh went from 3.3 seconds to under half a second, and it no longer grows with the size of the history.

### Casters and analysts know where the event stands
- **Fixed: after a match that isn't the last one (a quarterfinal, say), the overlay and the booth no longer talk as if the tournament were over.** What's next now comes from the bracket itself: the winner goes through to the semifinal against the winner of the other quarterfinal, on its date; the loser is out (with their next event); and the event goes on, with how many matches are left and when it wraps up. In a lower bracket, the Swiss stage, groups or a league, they say where each team stands instead.
- **The casters and the analyst desk have much more to talk about:** a player closing in on a career kill milestone or an all-time record (live, kill by kill), the event's stat leaders and where these players rank, each team's record at the event, win and loss runs, records on the map being played, the head-to-head and the last meeting, world ranking and movement, rumours, and what the match decides.
- **Works with and without the AI casters.** Without them, the booth works these facts in between the calls, and a live record chase gets mentioned as it gets close.

### Teams can pull out of events
- **Up to a week before an event starts, a team may pull out of it:** to prepare for the Major, to be at its best for a bigger event right after, because of a heavy schedule, because a weak field could only cost it ranking points, or because it can't field five. The organiser brings in a replacement from the rankings, and the news reports it.
- **Never from a league, a Major, an event that feeds the Major or is filled from qualifiers, or inside the last week, and never your own team.** At most two teams pull out of any one event, and a team that came in as a replacement keeps its spot.
