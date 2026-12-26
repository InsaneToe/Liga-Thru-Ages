> **Version 0.6.5.** The app updates itself from 0.5.1 on. On 0.5.0 or a test build, install this one by hand once.

## New in this update

### Ranking points and reputation on roster import
- **Importing a roster pack now asks what to do with ranking points and reputation:** keep them as they are in the pack, or have new teams start at 0. With 0, teams already in this world (and a team the pack's team replaces) keep the points and reputation they have here (0.6.5; in 0.6.4 they were reset too). Either way the set points fade into points the team earns, as before.
- **Reputation now travels with exported teams** (`"reputation"`, the team editor's Reputation, which orders teams that have no ranking points yet), next to their ranking points.

### No more duplicate players from a roster import
- **Fixed: importing a roster could put the same player in the world twice,** on two teams. That happened when he was already here but didn't match exactly, often a player you made yourself and then imported, with a different country or skills.
- **The import now asks about anyone who looks like a player already here:** the same nickname (from any country), or the same real name and birth year. For each one you choose: same player, use the pack's version; same player, keep this world's version as he is; don't import him at all (nothing is added or changed); or different players, add the new one.
- **If he's on another team here,** you also choose whether he moves to the pack's team or stays where he is.
