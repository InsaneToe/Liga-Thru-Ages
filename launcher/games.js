/**
 * Per-game settings. Values mirror LIGA Esports Manager's Constants.GameSettings
 * so LIGA's plugin package (configs, AMX Mod X / SourceMod / CounterStrikeSharp plugins)
 * drops in unchanged.
 */
const GAMES = {
  cs16: {
    label: 'Counter-Strike 1.6',
    appid: 10,
    base: 'steamapps/common/Half-Life',
    exe: 'hl.exe',
    gamedir: 'cstrike',
    plugdir: 'cstrike',
    botConfig: 'botprofile.db',
    botCommand: 'liga-bots.cfg',
    serverConfig: 'listenserver.cfg',
    motdTxt: 'motd.txt',
    motdHtml: 'motd.html',
    udp: true,
    goldsrc: true,
  },
  czero: {
    label: 'Counter-Strike: Condition Zero',
    appid: 80,
    base: 'steamapps/common/Half-Life',
    exe: 'hl.exe',
    gamedir: 'czero',
    plugdir: 'czero',
    botConfig: 'botprofile.db',
    botCommand: 'liga-bots.cfg',
    serverConfig: 'listenserver.cfg',
    motdTxt: 'motd.txt',
    motdHtml: 'motd.html',
    udp: true,
    goldsrc: true,
  },
  css: {
    label: 'Counter-Strike: Source',
    appid: 240,
    base: 'steamapps/common/Counter-Strike Source',
    exe: 'cstrike.exe',
    gamedir: 'cstrike',
    plugdir: 'cssource',
    botConfig: 'custom/liga/botprofile.db',
    botCommand: 'cfg/liga-bots.cfg',
    serverConfig: 'cfg/listenserver.cfg',
    motdTxt: 'cfg/motd.txt',
    motdHtml: 'cfg/motd.html',
    udp: true,
  },
  csgo: {
    label: 'CS:GO (legacy)',
    appid: 4465480,
    base: 'steamapps/common/csgo legacy',
    exe: 'csgo.exe',
    gamedir: 'csgo',
    plugdir: 'csgo',
    botConfig: 'botprofile.db',
    botCommand: 'cfg/liga-bots.cfg',
    serverConfig: 'cfg/listenserver.cfg',
    sourcemodConfig: 'cfg/sourcemod/sourcemod.cfg',
    languageFile: 'resource/csgo_english.txt',
    udp: true,
  },
  cs2: {
    label: 'Counter-Strike 2',
    appid: 730,
    base: 'steamapps/common/Counter-Strike Global Offensive',
    exe: 'game/bin/win64/cs2.exe',
    gamedir: 'game/csgo',
    plugdir: 'cs2',
    botConfig: 'botprofile.db',
    botCommand: 'cfg/liga-bots.cfg',
    serverConfig: 'cfg/listenserver.cfg',
    languageFile: 'resource/csgo_english.txt',
    gameinfo: 'gameinfo.gi',
    vpkFile: 'overrides/liga.vpk',
    vpkMetamod: 'addons/metamod',
    udp: false,
  },
};

const LOG_PORT = 27017;
const RCON_PASSWORD = 'liga';
const GAMEOVER_DELAY = 5;

module.exports = { GAMES, LOG_PORT, RCON_PASSWORD, GAMEOVER_DELAY };
