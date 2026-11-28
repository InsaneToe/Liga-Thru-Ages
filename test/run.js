// Prepares fake game installs with the real LIGA plugin templates and checks the generated files.
// Usage: NODE_PATH=test/shims node test/run.js <plugins-config-dir> <payloads.json>
const fs = require('fs'), os = require('os'), path = require('path');
const { Match } = require('../launcher/match');
const { GAMES } = require('../launcher/games');
const [plugins, payloadFile] = process.argv.slice(2);
const payloads = JSON.parse(fs.readFileSync(payloadFile, 'utf8'));
(async () => {
  for (const id of ['cs2', 'cs16', 'css', 'csgo', 'czero']) {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fake-steam-'));
    const g = GAMES[id], dir = path.join(root, g.base, g.gamedir);
    fs.mkdirSync(path.dirname(path.join(root, g.base, g.exe)), { recursive: true });
    fs.writeFileSync(path.join(root, g.base, g.exe), '');
    fs.mkdirSync(path.join(dir, path.dirname(g.botConfig)), { recursive: true });
    fs.writeFileSync(path.join(dir, g.botConfig), 'ORIGINAL PROFILE');
    if (id === 'cs2') fs.writeFileSync(path.join(dir, 'gameinfo.gi'), '\t\tSearchPaths\n\t\t{\n\t\t\tGame_LowViolence\tcsgo_lv // Perfect World content override\n\t\t\tGame\tcsgo\n\t\t}\n');
    const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'ud-'));
    const p = { ...payloads[id], root };
    const m = new Match(p, { userData, pluginsOverride: plugins });
    const st = []; m.on('status', (s) => st.push(s));
    await m.prepare();
    const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
    const srv = read(g.serverConfig), bots = read(g.botCommand), bp = read(g.botConfig);
    const leftovers = (srv + bots + bp).match(/\{\{[^}]*\}\}/g);
    console.log('==', id, '| map', p.map, '| leftover tags:', leftovers ? leftovers.length : 0, '| undefined:', /undefined/.test(srv + bots + bp));
    console.log(srv.split('\n').filter((l) => /teamname|maxrounds|overtime_enable|spectating|liga_max/.test(l)).join(' | '));
    console.log(bots.replace(/\n\s*\n/g, '\n').trim().split('\n').slice(0, 4).join(' | '));
    console.log('rules tail:', srv.trim().split('\n').slice(-2).join(' | '));
    console.log('profiles in botprofile:', (bp.match(/^(Elite|Expert|VeryHard|Hard|Tough|Normal|Fair|Easy) "/gm) || []).length);
    if (id === 'cs2') {
      console.log('vpk bytes', fs.statSync(path.join(dir, g.vpkFile)).size, '| gameinfo:', read('gameinfo.gi').split('\n').filter((l) => /liga|metamod/.test(l)).map((s) => s.trim()).join(' , '));
      console.log('args:', m.launchArgs('192.168.1.5').join(' '));
    }
    if (id === 'cs16') console.log('args:', m.launchArgs('192.168.1.5').join(' '));
    m.backup.restore();
    console.log('restored botprofile:', JSON.stringify(read(g.botConfig).slice(0, 20)), id === 'cs2' ? '| gameinfo restored: ' + !read('gameinfo.gi').includes('liga') : '');
  }
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
