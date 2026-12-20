/**
 * The .NET SDK, used to build the CounterStrikeSharp plugins (CS2 skins, bot drops, bot-pack fixes) on this PC. The app ships
 * them ready-built, so most PCs never need it; this is the fallback, with a one-click install from Microsoft.
 */
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawn } = require('node:child_process');

/** dotnet.exe: on PATH, or where the installer puts it (a fresh install isn't on this process's PATH yet). */
function dotnetExe() {
  if (process.platform === 'win32') {
    for (const base of [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], 'C:\\Program Files']) {
      if (!base) continue;
      const f = path.join(base, 'dotnet', 'dotnet.exe');
      if (fs.existsSync(f)) return f;
    }
  }
  return 'dotnet';
}

/** The installed SDKs: [{ version, major }] (empty when there's no .NET SDK). */
function listSdks() {
  return new Promise((res) => {
    let out = '',
      c;
    try {
      c = spawn(dotnetExe(), ['--list-sdks'], { windowsHide: true });
    } catch (e) {
      return res([]);
    }
    const t = setTimeout(() => {
      try {
        c.kill();
      } catch (_) {}
    }, 20000);
    c.stdout.on('data', (d) => (out += d));
    c.on('error', () => (clearTimeout(t), res([])));
    c.on('close', () => {
      clearTimeout(t);
      res(
        out
          .split(/\r?\n/)
          .map((l) => /^(\d+)\.(\d+)\.(\S+)/.exec(l.trim()))
          .filter(Boolean)
          .map((m) => ({ version: m[0], major: +m[1] }))
      );
    });
  });
}

/**
 * Downloads Microsoft's official SDK installer (aka.ms always points at the latest release of that version) and runs it with
 * a progress window. Windows asks for administrator permission. progress({ step, pct }).
 */
async function installSdk(major, progress) {
  if (process.platform !== 'win32') return { ok: false, error: 'Only on Windows: install the .NET SDK from dotnet.microsoft.com/download' };
  const arch = process.arch === 'arm64' ? 'arm64' : 'x64',
    url = `https://aka.ms/dotnet/${major}.0/dotnet-sdk-win-${arch}.exe`,
    dir = path.join(os.tmpdir(), 'liga-thru-ages-dotnet'),
    file = path.join(dir, `dotnet-sdk-${major}-win-${arch}.exe`);
  fs.mkdirSync(dir, { recursive: true });
  progress({ step: 'download', pct: 0 });
  let res = await fetch(url, { redirect: 'follow', headers: { 'User-Agent': 'liga-thru-ages' } }).catch(() => null);
  if (!res || !res.ok || !res.body) {
    // fallback: the newest SDK of that version from Microsoft's release list
    try {
      const meta = await (await fetch(`https://builds.dotnet.microsoft.com/dotnet/release-metadata/${major}.0/releases.json`)).json(),
        ver = meta['latest-sdk'];
      res = await fetch(`https://builds.dotnet.microsoft.com/dotnet/Sdk/${ver}/dotnet-sdk-${ver}-win-${arch}.exe`, { redirect: 'follow' });
    } catch (e) {
      res = null;
    }
  }
  if (!res || !res.ok || !res.body) return { ok: false, error: 'Download failed' + (res ? ' (' + res.status + ')' : '') + ': get it from dotnet.microsoft.com/download' };
  const total = +res.headers.get('content-length') || 0,
    fh = fs.openSync(file + '.part', 'w');
  let got = 0,
    last = -1;
  try {
    for await (const chunk of res.body) {
      fs.writeSync(fh, chunk);
      got += chunk.length;
      const pct = total ? Math.floor((got / total) * 100) : 0;
      if (pct !== last) {
        last = pct;
        progress({ step: 'download', pct });
      }
    }
  } finally {
    fs.closeSync(fh);
  }
  if (total && got !== total) return { ok: false, error: 'Download incomplete' };
  fs.renameSync(file + '.part', file);
  progress({ step: 'install', pct: 100 });
  const code = await new Promise((r) => {
    let c;
    try {
      c = spawn(file, ['/install', '/passive', '/norestart'], { windowsHide: false });
    } catch (e) {
      return r(-1);
    }
    c.on('error', () => r(-1));
    c.on('close', (n) => r(n));
  });
  try {
    fs.unlinkSync(file);
  } catch (_) {}
  // 0 done, 3010 / 1641 done (a restart is suggested), 1602 cancelled
  if (code === 0 || code === 3010 || code === 1641) return { ok: true, restart: code !== 0 };
  return { ok: false, error: code === 1602 ? 'The install was cancelled' : 'The installer stopped (code ' + code + ')' };
}

module.exports = { dotnetExe, listSdks, installSdk };
