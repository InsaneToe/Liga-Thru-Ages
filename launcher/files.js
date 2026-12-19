/**
 * File helpers with a persistent backup manifest, so every game file we overwrite
 * is restored after the match, even if the app crashed mid-match.
 */
const fs = require('node:fs');
const path = require('node:path');
const compressing = require('compressing');

const BUSY = new Set(['EPERM', 'EBUSY', 'EACCES']);
/** Waits without blocking forever (sync code paths). */
function nap(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}
/**
 * Runs a file operation, retrying for a few seconds while Windows says the file is busy: a game that just crashed (or
 * its crash reporter, or a virus scanner) can hold a DLL for a moment after it closes.
 */
function retryFs(fn, tries = 12, ms = 500) {
  for (let i = 0; ; i++) {
    try {
      return fn();
    } catch (e) {
      if (!BUSY.has(e.code) || i >= tries - 1) throw e;
      nap(ms);
    }
  }
}
/** A clear message for a file that stays locked. */
function busyMessage(file, e) {
  return BUSY.has(e && e.code)
    ? 'Windows won\'t let the app change ' + path.basename(file) + '. Either the game is still running in the background (end cs2.exe / csgo.exe / hl.exe in Task Manager), or your antivirus is holding or blocking the file (check its protection history; restarting the PC also frees it).'
    : (e && e.message) || String(e);
}

/** Clears the read-only mark on a file, or on everything in a folder (Windows refuses to delete or overwrite those). */
function writable(p) {
  try {
    const st = fs.lstatSync(p);
    if (st.isDirectory()) {
      fs.chmodSync(p, 0o777);
      for (const e of fs.readdirSync(p)) writable(path.join(p, e));
    } else fs.chmodSync(p, 0o666);
  } catch (_) {
    /* gone already */
  }
}
/** Deletes a file or folder even when it is marked read-only. */
function forceRm(p) {
  try {
    fs.rmSync(p, { force: true, recursive: true });
  } catch (e) {
    if (e.code !== 'EPERM' && e.code !== 'EACCES') throw e;
    writable(p);
    fs.rmSync(p, { force: true, recursive: true });
  }
}
/** Copies over a file even when it is marked read-only (Windows refuses to overwrite those with "operation not permitted"). */
function copyOver(src, dst) {
  try {
    fs.copyFileSync(src, dst);
  } catch (e) {
    if (e.code !== 'EPERM' && e.code !== 'EACCES') throw e;
    // read-only: clear the mark; hidden (Windows won't copy over those either): delete it and copy fresh
    try {
      fs.chmodSync(dst, 0o666);
      fs.copyFileSync(src, dst);
    } catch (_) {
      forceRm(dst);
      fs.copyFileSync(src, dst);
    }
  }
  // the copy keeps the source's attributes: never leave a read-only file in the game folder
  try {
    fs.chmodSync(dst, 0o666);
  } catch (_) {}
}

class Backup {
  constructor(manifestFile) {
    this.file = manifestFile;
    this.list = [];
    try {
      this.list = JSON.parse(fs.readFileSync(this.file, 'utf8'));
    } catch (_) {
      this.list = [];
    }
  }
  persist() {
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    fs.writeFileSync(this.file, JSON.stringify(this.list, null, 1));
  }
  /** Call before writing `target`. Keeps the first original only. */
  /** move: the caller writes target right after, so the original is renamed to the backup (instant) instead of copied. */
  protect(target, save = true, move = false) {
    if (this.has(target)) return;
    if (fs.existsSync(target)) {
      const bak = target + '.cslm.bak';
      if (!fs.existsSync(bak)) {
        let moved = false;
        if (move)
          try {
            fs.renameSync(target, bak);
            moved = true;
          } catch (_) {}
        if (!moved) fs.copyFileSync(target, bak);
      }
      this.add({ target, bak });
    } else {
      this.add({ target, bak: null });
    }
    if (save) this.persist();
  }
  /** Lookups by target without scanning the whole list (a bot pack adds thousands of files). */
  has(target) {
    if (!this.idx || this.idx.n !== this.list.length) this.idx = { n: this.list.length, s: new Set(this.list.map((x) => x.target)) };
    return this.idx.s.has(target);
  }
  add(x) {
    this.list.push(x);
    if (this.idx) {
      this.idx.s.add(x.target);
      this.idx.n = this.list.length;
    }
  }
  /** Forgets entries the test says need no restoring (their backup is one of our own pack files): the backup copy is
   *  deleted when Windows allows it, and nothing ever gets copied back over the game file. */
  drop(test, log = () => {}) {
    const keep = [];
    let n = 0,
      stuck = 0;
    for (const x of this.list) {
      if (!test(x)) {
        keep.push(x);
        continue;
      }
      n++;
      for (const f of [x.bak, x.target])
        if (f && fs.existsSync(f))
          try {
            retryFs(() => forceRm(f), 2, 300);
          } catch (e) {
            stuck++;
          }
    }
    this.list = keep;
    this.persist();
    if (stuck) log(stuck + ' leftover bot-pack file' + (stuck > 1 ? 's' : '') + ' could not be deleted yet. They do no harm and will be tried again next time.');
    return n;
  }
  /** Call before creating `target` when it must go again after the match (bot packs): remembered on disk, so a crash
   *  can't leave it behind. */
  protectNew(target, save = true) {
    if (this.has(target)) return;
    this.add({ target, bak: null, rm: true });
    if (save) this.persist();
  }
  /** Restores overwritten originals and removes the files we added for the match. LIGA's own new files are left in place
   *  (like LIGA). Returns the files that couldn't be restored yet (still locked); they are tried again next time. */
  restore(log = () => {}) {
    const keep = [],
      failed = [];
    for (const x of this.list) {
      try {
        if (x.bak && fs.existsSync(x.bak)) {
          // the original goes back by renaming (instant), or by copying when Windows won't rename over the file
          let back = false;
          try {
            if (fs.existsSync(x.target)) forceRm(x.target);
            fs.renameSync(x.bak, x.target);
            back = true;
          } catch (_) {}
          if (!back) {
            retryFs(() => copyOver(x.bak, x.target), 6);
            retryFs(() => forceRm(x.bak), 6);
          }
        } else if (x.rm && fs.existsSync(x.target)) retryFs(() => forceRm(x.target), 6);
      } catch (e) {
        log(busyMessage(x.target, e));
        keep.push(x);
        failed.push(x.target);
      }
    }
    this.list = keep;
    this.persist();
    return failed;
  }
}

function walk(dir, base = dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full, base, out);
    else out.push(path.relative(base, full));
  }
  return out;
}

/** Same file as last time: we stamp each copy with its source's modified time, so size and time both matching means the
 *  game folder already has exactly this file (left there by an earlier match) and nothing needs copying or backing up. */
function sameStamp(src, dst) {
  try {
    const a = fs.statSync(src),
      b = fs.statSync(dst);
    return a.size === b.size && Math.abs(a.mtimeMs - b.mtimeMs) < 1;
  } catch (_) {
    return false;
  }
}
const yieldNow = () => new Promise((r) => setImmediate(r));
/** A .zip in a plugin folder, extracted once into a cache (again only when the zip changes). */
async function unzipCached(src) {
  const st = fs.statSync(src),
    key = require('node:crypto').createHash('sha1').update(src + '|' + st.size + '|' + st.mtimeMs).digest('hex').slice(0, 16),
    dir = path.join(require('node:os').tmpdir(), 'cslm-unzip', key),
    done = path.join(dir, '.cslm-done');
  if (!fs.existsSync(done)) {
    forceRm(dir);
    fs.mkdirSync(dir, { recursive: true });
    await compressing.zip.uncompress(src, path.join(dir, 'x'));
    fs.writeFileSync(done, String(Date.now()));
  }
  return path.join(dir, 'x');
}
/**
 * Copies a plugin folder into the game folder: .zip files are extracted, others copied with backup. Files that are already
 * there from an earlier match (same size and stamp) are left alone, so a match starts in seconds instead of copying the whole
 * package (CounterStrikeSharp and its .NET runtime are thousands of files) every time. It also lets the app breathe every few
 * files, so the window stays responsive and status messages get through. Returns { files, copied }.
 */
async function installTree(from, to, backup) {
  const files = walk(from);
  let copied = 0,
    n = 0;
  const put = async (src, dst) => {
    if (++n % 40 === 0) await yieldNow();
    if (sameStamp(src, dst)) return;
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    backup.protect(dst, false, true);
    try {
      retryFs(() => copyOver(src, dst));
      try {
        const st = fs.statSync(src);
        fs.utimesSync(dst, st.atime, st.mtime);
      } catch (_) {}
      copied++;
    } catch (e) {
      backup.persist();
      throw new Error(busyMessage(dst, e));
    }
  };
  for (const rel of files) {
    const src = path.join(from, rel);
    if (/\.zip$/i.test(rel)) {
      const x = await unzipCached(src),
        base = path.join(to, path.dirname(rel));
      for (const r2 of walk(x)) await put(path.join(x, r2), path.join(base, r2));
      continue;
    }
    await put(src, path.join(to, rel));
  }
  backup.persist();
  return { files: files.length, copied };
}

function writeProtected(target, content, backup, encoding = 'utf8') {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  backup.protect(target);
  try {
    retryFs(() => fs.writeFileSync(target, content, encoding));
  } catch (e) {
    throw new Error(busyMessage(target, e));
  }
}

module.exports = { sameStamp, yieldNow, Backup, walk, installTree, writeProtected, retryFs, busyMessage, copyOver, forceRm, writable };
