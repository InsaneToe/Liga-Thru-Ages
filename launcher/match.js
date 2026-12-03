/**
 * Prepares a game install for one map, launches it with the right bots,
 * listens to the live server log and returns the full log when the map is over.
 *
 * Flow and launch arguments follow LIGA Esports Manager's game server
 * (src/backend/lib/game.ts) so LIGA's plugin package works unchanged.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { EventEmitter } = require('node:events');
const Sqrl = require('squirrelly');
const { GAMES, LOG_PORT, RCON_PASSWORD, GAMEOVER_DELAY } = require('./games');
const Steam = require('./steam');
const Plugins = require('./plugins');
const { Backup, installTree, writeProtected } = require('./files');
const { createVPK } = require('./vpk');
const { LogReceiver } = require('./logs');
const { installLogos, motdLogos } = require('./logos');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cvar = (s) => String(s == null ? '' : s).replace(/["\r\n;]/g, '').slice(0, 63);

function localIP() {
  const all = [];
  for (const list of Object.values(os.networkInterfaces()))
    for (const n of list || []) if (n.family === 'IPv4' || n.family === 4) all.push(n.address);
  const [ip] = [...new Set(all)].sort().filter((x) => x !== '127.0.0.1');
  return ip || '127.0.0.1';
}

function render(file, data, encoding = 'utf8') {
  if (!fs.existsSync(file)) return false;
  const tpl = fs.readFileSync(file, encoding);
  if (!tpl.includes('{{')) return false;
  fs.writeFileSync(file, Sqrl.render(tpl, data, { autoEscape: false }), encoding);
  return true;
}

class Match extends EventEmitter {
  /**
   * @param {object} payload   built by the renderer (see app/index.html → launchPayload)
   * @param {object} opts      { userData, pluginsOverride }
   */
  constructor(payload, opts) {
    super();
    this.p = payload;
    this.opts = opts;
    this.g = GAMES[payload.game];
    if (!this.g) throw new Error('Unknown game: ' + payload.game);
    this.lines = [];
    this.proc = null;
    this.receiver = null;
    this.aborted = false;
    this.backup = new Backup(path.join(opts.userData, 'restore-manifest.json'));
  }

  status(msg) {
    this.emit('status', msg);
  }

  async prepare() {
    const p = this.p,
      g = this.g;
    const root = Steam.resolveRoot(p.game, p.root);
    if (!root) throw new Error(g.label + ' was not found. Set its folder in Settings → Game installs.');
    this.root = root;
    this.exe = Steam.gameExe(p.game, root);
    this.dir = Steam.gameDir(p.game, root);
    if (await Steam.isRunning(this.exe)) throw new Error('Close ' + g.label + ' first; the app needs to start it itself.');

    const plug = Plugins.status(this.opts.userData, this.opts.pluginsOverride);
    if (!plug.ok) throw new Error('LIGA plugins are not installed. Settings → Game installs → Install LIGA plugins.');
    const from = path.join(plug.dir, g.plugdir);
    if (!fs.existsSync(from)) throw new Error('The LIGA plugin package has no folder for ' + g.label + '.');

    // undo anything a crashed earlier run left behind
    this.backup.restore((m) => this.status(m));

    this.status('Installing LIGA plugins and configs into the game folder…');
    await installTree(from, this.dir, this.backup);

    const D = this.dir;
    const t = p.t,
      ct = p.ct;
    const server = {
      hostname: cvar(p.hostname || 'Liga Thru Ages'),
      rcon_password: RCON_PASSWORD,
      teamname_t: cvar(t.name),
      teamname_ct: cvar(ct.name),
      teamflag_t: cvar(t.country),
      teamflag_ct: cvar(ct.country),
      shortname_t: '',
      shortname_ct: '',
      match_stat: cvar(p.matchStat),
      stat_t: '',
      stat_ct: '',
      freezetime: p.freezetime ?? 15,
      maxrounds: p.maxRounds,
      maxrounds_ot: p.otRounds || 6,
      ot: p.otRounds > 0 ? 1 : 0,
      gameover_delay: GAMEOVER_DELAY,
      bot_chatter: p.chatter || 'radio',
      bot_controllable: 0,
      spectating: p.spectate === false ? 0 : 1,
      startmoney: p.startmoney ?? 800,
      bombTimer: p.bombTimer ?? (g.goldsrc ? 35 : 40),
      defuserAllocation: p.defuserAllocation ?? 0,
      ping: p.lan ? 5 : 25,
      ping_flux: p.lan ? 3 : 10,
      demo: false,
      logfile: 'cslm-console.log',
    };

    this.status('Writing server config, bot lineup and bot profiles…');
    const rendered = [];
    if (render(path.join(D, g.serverConfig), server)) rendered.push(g.serverConfig);
    if (Array.isArray(p.extraCfg) && p.extraCfg.length) {
      // league match rules (round time, buy restrictions, overtime money…) go last so they win
      const f = path.join(D, g.serverConfig);
      fs.appendFileSync(f, '\n' + p.extraCfg.map((l) => String(l).replace(/[\r\n]/g, '')).join('\n') + '\n');
    }
    const bots = p.bots.map((b) => ({ name: cvar(b.name), team: b.team, difficulty: b.difficulty }));
    if (render(path.join(D, g.botCommand), { bots })) rendered.push(g.botCommand);
    if (render(path.join(D, g.botConfig), { home: p.home, away: p.away })) rendered.push(g.botConfig);
    if (!rendered.includes(g.botConfig)) throw new Error('Could not write ' + g.botConfig + ' from the LIGA template.');

    if (g.motdTxt) {
      render(path.join(D, g.motdTxt), { target: path.join(D, g.motdHtml) });
      render(path.join(D, g.motdHtml), {
        title: cvar(p.matchStat || 'Liga Thru Ages'),
        subtitle: cvar(p.stage || ''),
        stage: p.stage || '',
        home: { name: t.name, subtitle: '', logo: (p.logos && p.logos.t && p.logos.t.png) || '' },
        away: { name: ct.name, subtitle: '', logo: (p.logos && p.logos.ct && p.logos.ct.png) || '' },
        standings: null,
      });
    }
    if (g.motdHtml && p.logos) {
      try {
        motdLogos(path.join(D, g.motdHtml), p.logos, { t: cvar(t.name), ct: cvar(ct.name) }, (f, c) => writeProtected(f, c, this.backup));
      } catch (e) {
        this.status('Could not put the team logos on the welcome screen: ' + e.message);
      }
    }
    try {
      const note = installLogos(p.game, D, p.logos, (f, c) => writeProtected(f, c, this.backup));
      if (note) this.status(note);
    } catch (e) {
      this.status('Team logos skipped: ' + e.message);
    }
    if (g.sourcemodConfig) render(path.join(D, g.sourcemodConfig), { bot_controllable: 0 });

    if (p.game === 'csgo' && g.languageFile && fs.existsSync(path.join(D, g.languageFile))) {
      // show bot names without the "BOT" prefix on the scoreboard
      const f = path.join(D, g.languageFile);
      const txt = fs.readFileSync(f, 'utf16le');
      writeProtected(
        f,
        txt.replace(/"SFUI_bot_decorated_name"[\s]+"BOT %s1"/g, '"SFUI_bot_decorated_name" "%s1"').replace(/"SFUI_scoreboard_lbl_bot"[\s]+"BOT"/g, '"SFUI_scoreboard_lbl_bot" "5"'),
        this.backup,
        'utf16le',
      );
    }

    if (p.game === 'cs2') {
      this.status('Packing bot profiles for CS2…');
      const src = fs.mkdtempSync(path.join(os.tmpdir(), 'cslm-vpk-'));
      fs.copyFileSync(path.join(D, g.botConfig), path.join(src, 'botprofile.db'));
      const lang = path.join(plug.dir, 'cs2', g.languageFile);
      if (fs.existsSync(lang)) {
        fs.mkdirSync(path.join(src, 'resource'), { recursive: true });
        fs.copyFileSync(lang, path.join(src, g.languageFile));
      }
      const vpkOut = path.join(D, g.vpkFile);
      this.backup.protect(vpkOut);
      createVPK(src, vpkOut);
      fs.rmSync(src, { recursive: true, force: true });

      const gi = path.join(D, g.gameinfo);
      const giText = fs.readFileSync(gi, 'utf8');
      if (!giText.includes(g.vpkFile)) {
        const patched = giText.replace(/(Game_LowViolence.+)/, '$1\n\t\t\tGame\tcsgo/' + g.vpkMetamod + '\n\t\t\tGame\tcsgo/' + g.vpkFile);
        if (patched === giText) throw new Error('Could not patch CS2 gameinfo.gi (unexpected format after a game update?).');
        writeProtected(gi, patched, this.backup);
      }
      fs.mkdirSync(path.join(D, 'logs'), { recursive: true });
    }
  }

  launchArgs(ip) {
    const p = this.p,
      g = this.g,
      user = String(p.launchArgs || '').split(/\s+/).filter(Boolean);
    switch (p.game) {
      case 'cs16':
      case 'czero':
        return ['-game', g.gamedir, '-dll', 'addons/metamod/dlls/metamod.dll', '-beta', ...(p.game === 'cs16' ? ['-bots'] : []), '+localinfo', 'mm_gamedll', 'dlls/liga.dll',
          '+ip', ip, '+maxplayers', '12', '+map', p.map, '+logaddress', ip, String(LOG_PORT), ...user];
      case 'css':
        return ['-game', g.gamedir, '-usercon', '-insecure', '-novid', '+ip', ip, '+map', p.map, '+maxplayers', '12', '+logaddress_add', ip + ':' + LOG_PORT, ...user];
      case 'csgo':
        return ['-applaunch', String(g.appid), '-insecure', '+map', p.map, '+game_mode', '1', '+ip', ip, '-novid', '-usercon', '-maxplayers_override', '12',
          '+exec', g.serverConfig, '+logaddress_add', ip + ':' + LOG_PORT, ...user];
      case 'cs2':
        return ['+map', p.map, '+game_mode', '1', '+ip', ip, '-novid', '-usercon', '-insecure', '-maxplayers_override', '12', '+exec', g.serverConfig,
          '+logaddress_add_http', 'http://' + ip + ':' + LOG_PORT, ...user];
    }
    return [];
  }

  /** Runs the whole match. Resolves with { ok, text, gameOver, error }. */
  async run() {
    try {
      await this.prepare();
      const ip = this.p.bindIp || localIP();
      this.receiver = new LogReceiver(ip, { port: LOG_PORT, udp: this.g.udp });
      try {
        await this.receiver.start();
      } catch (e) {
        throw new Error('Could not listen for game logs on ' + ip + ':' + LOG_PORT + ' (' + e.message + '). Is LIGA or another copy of this app running?');
      }

      let gameOver = null,
        connected = false,
        rounds = 0;
      const done = new Promise((resolve) => {
        this.finish = resolve;
      });
      this.receiver.on('line', (line) => {
        this.lines.push(line);
        if (!connected) {
          connected = true;
          this.status('Connected to the game. Type .ready in chat to go live (you are spectating).');
        }
        const r = line.match(/Team "(CT|TERRORIST)" triggered "[^"]+" \(CT "(\d+)"\) \(T "(\d+)"\)/);
        if (r) {
          rounds++;
          this.status('Round ' + rounds + ' · CT ' + r[2] + ' – T ' + r[3]);
        }
        const go = line.match(/Game Over:.*?(\S+)\s+score\s+(\d+):(\d+)/);
        if (go && !gameOver) {
          gameOver = { map: go[1], score: [+go[2], +go[3]] };
          this.status('Map over: ' + go[2] + ':' + go[3] + '. Collecting final stats…');
          sleep((this.g.udp && this.g.goldsrc ? 1 : GAMEOVER_DELAY) * 1000).then(() => this.finish('gameover'));
        }
      });

      const args = this.launchArgs(ip);
      this.status('Starting ' + this.g.label + ' on ' + this.p.map + '…');
      this.proc = spawn(this.exe, args, { cwd: path.join(this.root, this.g.base), detached: false, windowsHide: false });
      this.proc.on('error', (e) => {
        this.status('Could not start the game: ' + e.message);
        this.finish('error');
      });
      this.proc.on('close', () => this.watchExit());

      const why = await done;
      return {
        ok: why === 'gameover',
        text: this.lines.join('\n'),
        gameOver,
        error: why === 'gameover' ? null : why === 'aborted' ? 'Stopped before the map ended.' : why === 'exited' ? 'The game closed before the map ended.' : 'The game could not be started.',
      };
    } catch (e) {
      return { ok: false, text: this.lines.join('\n'), gameOver: null, error: e.message };
    } finally {
      this.cleanup();
    }
  }

  /** Some launchers hand off to Steam and exit at once, so watch the real game process. */
  async watchExit() {
    for (;;) {
      await sleep(4000);
      if (!this.finish) return;
      if (!(await Steam.isRunning(this.exe))) {
        await sleep(2000);
        this.finish && this.finish('exited');
        return;
      }
    }
  }

  async abort(kill) {
    this.aborted = true;
    if (kill) spawn('taskkill', ['/IM', path.basename(this.exe || ''), '/F'], { windowsHide: true });
    this.finish && this.finish('aborted');
  }

  cleanup() {
    const f = this.finish;
    this.finish = null;
    if (f) f('cleanup');
    if (this.receiver) this.receiver.stop();
    this.status('Restoring your original game files…');
    this.backup.restore((m) => this.status(m));
  }
}

/** Restores files left over from a crashed run. Call at app start. */
function restoreLeftovers(userData, log) {
  new Backup(path.join(userData, 'restore-manifest.json')).restore(log);
}

module.exports = { Match, restoreLeftovers, localIP };
