/**
 * File helpers with a persistent backup manifest, so every game file we overwrite
 * is restored after the match, even if the app crashed mid-match.
 */
const fs = require('node:fs');
const path = require('node:path');
const compressing = require('compressing');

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
  protect(target, save = true) {
    if (this.list.some((x) => x.target === target)) return;
    if (fs.existsSync(target)) {
      const bak = target + '.cslm.bak';
      if (!fs.existsSync(bak)) fs.copyFileSync(target, bak);
      this.list.push({ target, bak });
    } else {
      this.list.push({ target, bak: null });
    }
    if (save) this.persist();
  }
  /** Restores overwritten originals. Newly created files are left in place (like LIGA). */
  restore(log = () => {}) {
    const keep = [];
    for (const x of this.list) {
      try {
        if (x.bak && fs.existsSync(x.bak)) {
          fs.copyFileSync(x.bak, x.target);
          fs.unlinkSync(x.bak);
        }
      } catch (e) {
        log('restore failed for ' + x.target + ': ' + e.message);
        keep.push(x);
      }
    }
    this.list = keep;
    this.persist();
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

/** Copies a plugin folder into the game folder: .zip files are extracted, others copied with backup. */
async function installTree(from, to, backup) {
  const files = walk(from);
  for (const rel of files) {
    const src = path.join(from, rel);
    if (/\.zip$/i.test(rel)) {
      await compressing.zip.uncompress(src, path.join(to, path.dirname(rel)));
      continue;
    }
    const dst = path.join(to, rel);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    backup.protect(dst, false);
    fs.copyFileSync(src, dst);
  }
  backup.persist();
  return files.length;
}

function writeProtected(target, content, backup, encoding = 'utf8') {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  backup.protect(target);
  fs.writeFileSync(target, content, encoding);
}

module.exports = { Backup, walk, installTree, writeProtected };
