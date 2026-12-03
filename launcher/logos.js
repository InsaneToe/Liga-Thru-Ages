/**
 * Team logos in the game.
 *  - CS:GO: a PNG for the old Scaleform HUD (resource/flash/econ/tournaments/teams/<code>.png) and an SVG for
 *    Panorama (materials/panorama/images/tournaments/teams/<code>.svg); the server config sets mp_teamlogo_1/2.
 *  - 1.6, Condition Zero and Source have no HUD logos, so both logos go on the welcome screen (MOTD) instead.
 *  - CS2 only loads compiled images (.vsvg_c), which can't be made without Valve's tools, so it keeps team names only.
 * `write(target, content)` must back the file up first (the match runner passes writeProtected).
 */
const path = require('node:path');
const fs = require('node:fs');

const CODES = { ct: 'cslmct', t: 'cslmt' };
const b64 = (dataUrl) => Buffer.from(String(dataUrl || '').split(',')[1] || '', 'base64');

/** Writes the logo files a game can show. Returns a short note for the status line. */
function installLogos(game, dir, logos, write) {
  if (!logos) return null;
  if (game === 'csgo') {
    let n = 0;
    for (const side of ['ct', 't']) {
      const L = logos[side];
      if (!L) continue;
      if (L.png64) { write(path.join(dir, 'resource/flash/econ/tournaments/teams', CODES[side] + '.png'), b64(L.png64)); n++; }
      if (L.svg) { write(path.join(dir, 'materials/panorama/images/tournaments/teams', CODES[side] + '.svg'), L.svg); n++; }
    }
    return n ? 'Team logos are on the scoreboard.' : null;
  }
  if (game === 'cs2') return 'CS2 can only show its own logos, so this match uses team names.';
  return null; // GoldSrc and Source: see motdLogos
}

/** Makes sure the welcome screen shows both logos (if LIGA's template didn't place them). */
function motdLogos(file, logos, names, write) {
  if (!logos || !fs.existsSync(file)) return false;
  let html = fs.readFileSync(file, 'utf8');
  if (html.includes('data:image/png')) return true;
  const block = `<div style="display:flex;align-items:center;justify-content:center;gap:28px;padding:16px 0;font:bold 22px Verdana,Arial,sans-serif;color:#fff">`
    + `<div style="text-align:center"><img src="${logos.t && logos.t.png}" width="96" height="96" alt=""><div>${names.t}</div></div>`
    + `<div style="opacity:.7">vs</div>`
    + `<div style="text-align:center"><img src="${logos.ct && logos.ct.png}" width="96" height="96" alt=""><div>${names.ct}</div></div></div>`;
  html = /<body[^>]*>/i.test(html) ? html.replace(/<body[^>]*>/i, (m) => m + block) : `<html><body style="background:#111">${block}${html}</body></html>`;
  write(file, html);
  return true;
}

module.exports = { installLogos, motdLogos, CODES };
