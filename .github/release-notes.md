> **Version 0.6.6.** The app updates itself from 0.5.1 on. On 0.5.0 or a test build, install this one by hand once.

## New in this update

### Voiced casters (optional)
- **The broadcast booth can talk out loud.** With your own voice service key (ElevenLabs, or any OpenAI-compatible speech service such as OpenRouter or a local server), every line the casters and analysts say on the overlay is spoken, so they hold a full, voiced conversation on stream. Set it up under Settings → Broadcast overlay → Voiced casters. It's off unless you turn it on.
- **Each caster and analyst has their own voice** (matching gender where the service labels its voices) and keeps it from match to match. Two people in one booth never share a voice. Each speaker waits for the one before to finish, and the next line is prepared while the current one plays.
- **The voices play from the OBS browser source:** tick "Control audio via OBS" to mix them. "Test the voices" plays a short exchange in the app.
- **Your key stays on this computer** and never goes into a save. A daily character limit (20,000 to start) keeps the cost in check: when it's reached, the booth goes back to text for the rest of the day.

### Relatives are rare now
- **About 1 in 150 new players is a relative** of someone in the scene (a brother, sister, son, daughter or cousin), when prospects come through and when a world is created. Before, it was about 1 in 14 prospects, so "younger brother of" came up far too often.

### Ranking points and reputation on roster import
- **Importing a roster pack now asks what to do with ranking points and reputation:** keep them as they are in the pack, or have new teams start at 0. With 0, teams already in this world (and a team the pack's team replaces) keep the points and reputation they have here (0.6.5; in 0.6.4 they were reset too). Either way the set points fade into points the team earns, as before.
- **Reputation now travels with exported teams** (`"reputation"`, the team editor's Reputation, which orders teams that have no ranking points yet), next to their ranking points.
