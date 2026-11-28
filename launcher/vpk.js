/**
 * Minimal single-file VPK (v2) writer, used to load a custom botprofile.db and
 * language file into CS2 (CS2 ignores loose botprofile.db files).
 * Ported from LIGA Esports Manager (src/backend/lib/vpk.ts).
 */
const fs = require('node:fs');
const path = require('node:path');

const ARCHIVE_INDEX_EMBEDDED = 0x7fff;
const ENTRY_SIZE = 18;
const SIGNATURE = 0x55aa1234;
const VERSION = 2;
const HEADER_SIZE = 28;
const TERMINATOR = 0xffff;

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function walk(dir, base = dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full, base, out);
    else out.push({ full, rel: path.relative(base, full).split(path.sep).join('/') });
  }
  return out;
}

/** Packs every file under `sourceDir` into `outFile` (.vpk). */
function createVPK(sourceDir, outFile) {
  const tree = {};
  for (const f of walk(sourceDir)) {
    const data = fs.readFileSync(f.full);
    const ext = path.posix.extname(f.rel).slice(1);
    const dir = path.posix.dirname(f.rel) === '.' ? '' : path.posix.dirname(f.rel);
    const name = path.posix.basename(f.rel, ext ? '.' + ext : '');
    tree[ext] = tree[ext] || {};
    tree[ext][dir] = tree[ext][dir] || {};
    tree[ext][dir][name] = { crc: crc32(data), offset: 0, length: data.length, data };
  }
  // assign offsets in the exact order the tree (and the data section) is written
  const dataParts = [];
  let offset = 0;
  for (const dirs of Object.values(tree))
    for (const files of Object.values(dirs))
      for (const e of Object.values(files)) {
        e.offset = offset;
        offset += e.length;
        dataParts.push(e.data);
      }

  const parts = [];
  for (const [ext, dirs] of Object.entries(tree)) {
    parts.push(Buffer.from(ext + '\0', 'ascii'));
    for (const [dir, files] of Object.entries(dirs)) {
      parts.push(Buffer.from((dir || ' ') + '\0', 'ascii'));
      for (const [name, e] of Object.entries(files)) {
        parts.push(Buffer.from(name + '\0', 'ascii'));
        const b = Buffer.alloc(ENTRY_SIZE);
        b.writeUInt32LE(e.crc, 0);
        b.writeUInt16LE(0, 4);
        b.writeUInt16LE(ARCHIVE_INDEX_EMBEDDED, 6);
        b.writeUInt32LE(e.offset, 8);
        b.writeUInt32LE(e.length, 12);
        b.writeUInt16LE(TERMINATOR, 16);
        parts.push(b);
      }
      parts.push(Buffer.from('\0', 'ascii'));
    }
    parts.push(Buffer.from('\0', 'ascii'));
  }
  parts.push(Buffer.from('\0', 'ascii'));
  const treeBuf = Buffer.concat(parts);

  const dataBuf = Buffer.concat(dataParts);

  const header = Buffer.alloc(HEADER_SIZE);
  header.writeUInt32LE(SIGNATURE, 0);
  header.writeUInt32LE(VERSION, 4);
  header.writeUInt32LE(treeBuf.length, 8);
  header.writeUInt32LE(dataBuf.length, 12);
  header.writeUInt32LE(0, 16);
  header.writeUInt32LE(48, 20);
  header.writeUInt32LE(0, 24);

  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, Buffer.concat([header, treeBuf, dataBuf, Buffer.alloc(48)]));
}

module.exports = { createVPK, crc32 };
