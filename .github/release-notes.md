> **Version 0.6.4.** The app updates itself from 0.5.1 on. On 0.5.0 or a test build, install this one by hand once.

## New in this update

### Ranking points and reputation on roster import
- **Importing a roster pack now asks what to do with ranking points and reputation:** keep them as they are in the pack, or start every team in the pack at 0. Either way the set points fade into points the team earns, as before.
- **Reputation now travels with exported teams** (`"reputation"`, the team editor's Reputation, which orders teams that have no ranking points yet), next to their ranking points.

### No more duplicate players from a roster import
- **Fixed: importing a roster could put the same player in the world twice,** on two teams. That happened when he was already here but didn't match exactly, often a player you made yourself and then imported, with a different country or skills.
- **The import now asks about anyone who looks like a player already here:** the same nickname (from any country), or the same real name and birth year. For each one you choose: same player, use the pack's version; same player, keep this world's version as he is; don't import him at all (nothing is added or changed); or different players, add the new one.
- **If he's on another team here,** you also choose whether he moves to the pack's team or stays where he is.

### Set a player's overall from his HLTV rating
- **Editing a player (Bot profile, or the quick stat edit) now has an HLTV Rating 3.0 box.** Type his real rating and press "Set overall from rating" for a baseline overall. The best players in the world today are the top of the scale: 1.40 (donk) is 200 and 0.80 is 120, in a straight line between (about 13 overall for every 0.10): 1.36 (ZywOo) is 195, 1.20 is 173, 1.10 is 160, 1.00 (an average pro) is 147, 0.90 is 133. (0.6.2 raised the scale: in 0.6.1, 1.00 was 120.)
- **The overall is split between skill and aggression the way he already plays,** so an entry fragger stays aggressive. His room to grow (potential) carries over. Fine-tune with the sliders after.
- **Fixed:** an aggression you set in the full player editor no longer drifts back to the old value over the following months.
