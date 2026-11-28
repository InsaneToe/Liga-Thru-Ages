# CS League Manager (desktop)

Build your own Counter-Strike world: teams, players, seasons, Swiss-stage Majors and tiered events, VRS rankings and Player of the Year. Then play any map out with bots in **CS 1.6, Condition Zero, CS: Source, CS:GO or CS2**, and the score and every player's stats are filled in automatically.

The game launcher is based on [LIGA Esports Manager](https://github.com/playliga/prototype) and uses LIGA's [plugin package](https://github.com/playliga/plugins).

## Requirements

- Windows 10 or 11
- [Node.js 22 LTS](https://nodejs.org/) (only needed to build or run from source)
- Steam, with the games you want to use installed

## Run it

```bash
npm install
npm start
```

To build a Windows installer (`dist/CS League Manager Setup.exe`):

```bash
npm run dist
```

## First-time setup (in the app)

1. **Settings → Game installs & LIGA plugins**
   - Click **Detect** next to each game you own, or use **Browse…** to pick its folder.
   - Click **Install from GitHub** to download LIGA's plugins. If LIGA Esports Manager is already installed, its plugins are found and used automatically.
2. Create teams and players (or **Generate a sample league**), then create tournaments.

## Playing a match in game

1. Open a match. In a map's row, click **Play in game**.
2. Pick the game and click **Launch**. The app:
   - backs up the game files it is about to change,
   - copies LIGA's server plugins and configs into the game folder,
   - writes both lineups into `botprofile.db` (each player's skill, aggression, reaction time, teamwork, aim and weapons) and the bot list,
   - for CS2, packs the bot profiles into `overrides/liga.vpk` and adds it to `gameinfo.gi` (CS2 ignores a loose `botprofile.db`),
   - starts the game on the map with live logging to the app.
3. In game you spectate. Type **`.ready`** in chat to go live.
4. When the map ends, the result appears in the match window. Check the player mapping and click **Use this for map N**.
5. Your original game files are restored automatically, even after a crash (on the next start).

Raw logs of every launched match are saved in the data folder (`File → Open data folder`, then `match-logs`). You can re-import them with **Import log**.

## Where things are stored

`%APPDATA%\CS League Manager\`

- `league.json` is your whole league, saved automatically. `league.prev.json` is the previous save.
- `config.json` holds game paths and the plugin folder.
- `plugins\` holds LIGA's plugin package, if installed from here.
- `match-logs\` holds server logs from launched matches.
- `restore-manifest.json` lists game files waiting to be restored.

Use **Settings → Export JSON** for backups. The exported JSON is the same format as the web version, so you can move a league between the two.

## Notes

- **Firewall:** the first launch may trigger a Windows Firewall prompt. The app listens on port 27017 on your local network address to receive the game's log; allow it on private networks.
- **Game updates:** a CS2 update can change `gameinfo.gi`. If launching fails with a gameinfo error, update this app or report it.
- **Maps:** the league uses CS2 map names. For older games they are swapped for an equivalent, following LIGA's table (for example, de_mirage becomes de_cpl_strike in 1.6).
- Only the 10 players in the match are written as bots. Bot difficulty templates follow LIGA's (Easy … Elite), chosen from each player's skill.

## Project layout

| Path | What it is |
| --- | --- |
| `app/index.html` | The league manager UI (same page as the web version; desktop features switch on when `window.cslm` exists) |
| `main.js` | Electron main process: storage, dialogs, IPC |
| `preload.js` | The `window.cslm` bridge |
| `launcher/games.js` | Per-game paths and settings (mirrors LIGA's `GameSettings`) |
| `launcher/steam.js` | Steam and game discovery (registry and `libraryfolders.vdf`) |
| `launcher/plugins.js` | Find or download LIGA's plugin package |
| `launcher/match.js` | Prepare files, launch the game, collect the live log, restore files |
| `launcher/vpk.js` | VPK writer for CS2 |
| `launcher/logs.js` | UDP/HTTP log receiver |
| `launcher/files.js` | Backup manifest and plugin install |
| `test/run.js` | Renders every game's configs into fake installs from LIGA's templates |

Run the launcher test against a checkout of `playliga/plugins` (no game needed):

```bash
node test/run.js path/to/plugins/config path/to/payloads.json
```

## Credits and licences

- Game launching, plugin layout, CS2 VPK approach, bot templates and map table are adapted from **LIGA Esports Manager** by Steve Rivera ([playliga/prototype](https://github.com/playliga/prototype)), licensed under the Business Source License 1.1 (see `LICENSE-LIGA.txt`). Under that licence, this project must not be offered as a paid product that competes with LIGA. It is free and non-commercial.
- LIGA's plugins ([playliga/plugins](https://github.com/playliga/plugins)) are GPL-3.0. They are downloaded at runtime, not bundled.
