/* ---------- cheaters and anti-cheat ----------
 Now and then a new account shows up that cheats (Settings can turn this off), and you can mark any player as a cheater
 in the player editor (they start the next day). A cheater plays as if every attribute were maxed, with a headshot rate
 to match, while the attributes on their profile look normal.
 Opponents report players who play far too well. After enough reports a case opens and the player goes on the watch
 list, where every game they play is logged, with the signs that give cheaters away: a new account, numbers far above
 what their attributes suggest, odd headshot rates, big swings from game to game. You decide: ban (7 days, 30 days,
 a year or for good) or dismiss. Stars get reported too, so not every case is a cheater. */
const AC_THRESHOLD = 8; // reports within AC_WINDOW days that open a case
const AC_WINDOW = 90;
const acState = () => S.ac || (S.ac = { cases: {}, made: 0 });
const isBanned = (p) => !!(p && p.ban && (p.ban.until === 'perm' || today() < p.ban.until));
const cheating = (p) => !!(p && p.cheat && p.cheat.on && !isBanned(p));
const acCase = (pid) => {
  const A = acState();
  return A.cases[pid] || (A.cases[pid] = { pid, status: 'reports', reports: [], games: [], hist: [] });
};
/** The rating a player's attributes would normally produce, roughly. */
function acExpected(p) {
  const s = strengthRaw(p.id);
  return +clamp(0.55 + (s - 0.45) * 1.9, 0.55, 1.45).toFixed(2);
}
/** One game's line for the watch list and the reports. */
function acNote(pid, g) {
  const c = acState().cases[pid];
  if (!c || c.status === 'banned') return;
  if (c.status === 'watch' || c.reports.length) {
    c.games.unshift(g);
    if (c.games.length > 60) c.games.length = 60;
  }
}
/** After a game: opponents may report anyone who played far too well. */
function acReview(pid, g, opponents) {
  const p = pl(pid);
  if (!p) return 0;
  acNote(pid, g);
  if (g.r < 1.75) return 0;
  const hsF = g.hs != null && g.k >= 8 ? Math.max(0, g.hs - 0.62) * 1.2 : 0;
  const per = clamp((g.r - 1.75) * (g.src === 'pug' ? 0.3 : 0.12) + hsF, 0, g.src === 'pug' ? 0.6 : 0.35);
  let n = 0;
  (opponents || [null, null, null, null, null]).forEach(() => {
    if (Math.random() < per) n++;
  });
  if (!n) return 0;
  const c = acCase(pid);
  if (c.status === 'banned') return 0;
  // your own player: you hear about it
  const mine = pid === S.career.pid || isManual(pid);
  if (mine) AC_MINE[pid] = (AC_MINE[pid] || 0) + n;
  for (let i = 0; i < n; i++) c.reports.push({ d: today(), src: g.src, r: g.r, hs: g.hs, ev: g.ev || '' });
  if (c.reports.length > 200) c.reports.splice(0, c.reports.length - 200);
  if (!c.games.length || c.games[0] !== g) c.games.unshift(g);
  const since = c.status === 'dismissed' && c.decided ? c.decided.d : null,
    recent = c.reports.filter((x) => dn(today()) - dn(x.d) <= AC_WINDOW && (!since || x.d > since)).length;
  if ((c.status === 'reports' || c.status === 'dismissed') && recent >= AC_THRESHOLD + (c.status === 'dismissed' ? 4 : 0)) {
    c.status = 'watch';
    c.opened = today();
    c.hist.push({ d: today(), what: 'Case opened: ' + recent + ' reports in ' + AC_WINDOW + ' days' });
    addNews(`Anti-cheat: ${p.nick} has been reported ${recent} times and is now on the watch list`, 'ac', { pid });
    if (mine) {
      c.mine = true;
      try {
        toast(`${p.nick} is under review: ${recent} reports in ${AC_WINDOW} days. See the Anti-cheat tab.`, 7000);
      } catch (e) {}
    }
  }
  return n;
}
/** Reports against your own players since the last time you looked (shown after a pug or match). */
const AC_MINE = {};
/** Your own player's case is reviewed automatically after three weeks if you haven't decided: cleared if clean, banned if not. */
function acAutoReview(iso) {
  for (const c of Object.values(acState().cases)) {
    if (c.status !== 'watch' || !c.opened) continue;
    const p = pl(c.pid);
    if (!p || !(p.id === S.career.pid || isManual(p.id))) continue;
    if (dn(iso) - dn(c.opened) < 21) continue;
    if (cheating(p)) {
      acDecide(p.id, 30);
      c.hist.push({ d: iso, what: 'Overwatch verdict: guilty' });
    } else {
      c.status = 'dismissed';
      c.decided = { d: iso, act: 'auto' };
      c.hist.push({ d: iso, what: 'Overwatch verdict: no evidence of cheating' });
      addNews(`Overwatch has reviewed the reports on ${p.nick}: no evidence of cheating. Case closed.`, 'ac', { pid: p.id });
    }
  }
}
/** Official maps: review each finished series once. */
function acScanMatch(t, m) {
  if (m.acs || !winnerOf(m) || !playable(m)) return;
  m.acs = 1;
  const iso = typeof m.day === 'string' ? m.day : today();
  (m.maps || []).forEach((mp) => {
    const R = (+mp.a || 0) + (+mp.b || 0);
    if (!R || !mp.stats) return;
    const la = m.la || [],
      lb = m.lb || [];
    for (const id in mp.stats) {
      const s = mp.stats[id];
      if (!s || blank(s.k)) continue;
      const g = { d: iso, src: 'match', ev: t.name, map: mp.map, r: +mapRating(s, R, iso).toFixed(2), k: +s.k, dd: +s.d, hs: s.hs != null && s.hs !== '' && +s.k ? +(+s.hs / +s.k).toFixed(2) : null };
      acReview(id, g, la.includes(id) ? lb : la);
    }
  });
}
/** Daily: new cheating accounts, players marked by you starting, bans running out. */
function cheatTick(iso) {
  const A = acState();
  S.players.forEach((p) => {
    if (p.cheat && !p.cheat.on && p.cheat.planned && iso >= p.cheat.planned) {
      p.cheat.on = true;
      p.cheat.since = iso;
    }
    if (p.ban && p.ban.until !== 'perm' && iso >= p.ban.until && !p.ban.over) {
      p.ban.over = iso;
      // some go straight back to it, most don't risk it again
      if (p.cheat && p.cheat.on && Math.random() < 0.6) p.cheat.on = false;
      const c = A.cases[p.id];
      if (c) c.hist.push({ d: iso, what: 'Ban over' });
    }
  });
  if (S.settings.cheaters === false) return;
  const y = yr(iso),
    rate = y < 2006 ? 0.004 : y < 2012 ? 0.0035 : y < 2019 ? 0.005 : 0.004; // roughly one or two a year
  if (Math.random() >= rate) return;
  const p = genFreeAgents({ n: 1, ageMin: 16, ageMax: 23, skMin: 35, skMax: 62 })[0];
  if (!p) return;
  p.cheat = { on: true, since: iso, by: 'auto' };
  p.created = iso;
  A.made = (A.made || 0) + 1;
}
/** You decide a case. len: days, or 'perm'; 0 = dismiss. */
function acDecide(pid, len) {
  const p = pl(pid),
    c = acCase(pid);
  if (!p) return;
  if (!len) {
    c.status = 'dismissed';
    c.decided = { d: today(), act: 'dismiss' };
    c.hist.push({ d: today(), what: 'Dismissed' });
    return;
  }
  const until = len === 'perm' ? 'perm' : fromDn(dn(today()) + len);
  p.ban = { d: today(), until, cheat: !!(p.cheat && p.cheat.on) };
  c.status = 'banned';
  c.decided = { d: today(), act: 'ban', len };
  c.hist.push({ d: today(), what: len === 'perm' ? 'Banned for good' : 'Banned for ' + len + ' days' });
  const T = p.teamId && tm(p.teamId),
    lenTxt = len === 'perm' ? 'permanently' : len >= 365 ? 'for a year' : 'for ' + len + ' days';
  if (len === 'perm') {
    if (T) setPlayerTeam(p.id, null, { silent: true });
    p.retired = today();
    p.vac = true;
    addNews(`${p.nick} is banned ${lenTxt} for cheating${T ? ` and has been removed from ${T.name}` : ''}`, 'ac', { pid });
  } else addNews(`${p.nick} is banned ${lenTxt}${T ? `; ${T.name} will have to play without ${p.gender === 'f' ? 'her' : 'him'}` : ''}`, 'ac', { pid });
  // an innocent player doesn't take it quietly
  if (!p.ban.cheat) addNews(`${p.nick} protests: "I have never cheated. Check my setup, check anything you want."`, 'ac', { pid });
}
/** The signs, worked out from the logged games. */
function acSigns(p, c) {
  const G = c.games.filter((g) => g.r != null),
    n = G.length,
    avg = n ? G.reduce((a, g) => a + g.r, 0) / n : 0,
    sd = n > 1 ? Math.sqrt(G.reduce((a, g) => a + (g.r - avg) ** 2, 0) / n) : 0;
  const hsG = G.filter((g) => g.hs != null && g.k >= 5),
    hs = hsG.length ? hsG.reduce((a, g) => a + g.hs * g.k, 0) / hsG.reduce((a, g) => a + g.k, 0) : null;
  const exp = acExpected(p),
    debut = p.created || (S.moves.find((m) => m.pid === p.id && m.type === 'debut') || {}).date,
    age = debut ? dn(today()) - dn(debut) : null;
  const old = G.slice(Math.floor(n / 2)),
    rec = G.slice(0, Math.floor(n / 2)),
    jump = old.length && rec.length ? rec.reduce((a, g) => a + g.r, 0) / rec.length - old.reduce((a, g) => a + g.r, 0) / old.length : 0;
  const out = [];
  if (n) out.push({ k: 'Average rating in logged games', v: f2(avg), flag: avg >= 1.6 });
  if (n) out.push({ k: 'Above what the attributes suggest (' + f2(exp) + ')', v: (avg - exp >= 0 ? '+' : '') + f2(avg - exp), flag: avg - exp >= 0.55 });
  if (hs != null) out.push({ k: 'Headshot rate', v: Math.round(hs * 100) + '%', flag: hs >= 0.68 });
  if (n >= 4) out.push({ k: 'Swing from game to game', v: '±' + f2(sd), flag: sd >= 0.5 });
  if (n >= 6) out.push({ k: 'Recent games vs earlier ones', v: (jump >= 0 ? '+' : '') + f2(jump), flag: jump >= 0.4 });
  if (age != null) out.push({ k: 'Account age', v: age < 60 ? age + ' days' : Math.round(age / 30) + ' months', flag: age < 120 });
  return out;
}
function acView() {
  const A = acState(),
    all = Object.values(A.cases).filter((c) => pl(c.pid));
  const watch = all.filter((c) => c.status === 'watch').sort((a, b) => b.reports.length - a.reports.length),
    pending = all.filter((c) => c.status === 'reports' && c.reports.length).sort((a, b) => b.reports.length - a.reports.length).slice(0, 15),
    banned = all.filter((c) => c.status === 'banned').sort((a, b) => (a.decided && b.decided && a.decided.d < b.decided.d ? 1 : -1)),
    dism = all.filter((c) => c.status === 'dismissed').slice(0, 15);
  const nk = (id) => `<a href="#player-${esc(id)}">${esc(pl(id).nick)}</a>`;
  const card = (c) => {
    const p = pl(c.pid),
      T = p.teamId && tm(p.teamId),
      sg = acSigns(p, c),
      bad = sg.filter((x) => x.flag).length;
    return `<div class="card"><div class="row">${photo(p, 44)}<div><b style="font-size:17px">${nk(p.id)}</b> ${flag(p.country)} <span class="mut small">${T ? esc(T.name) : 'No team'}</span><div class="mut small">${c.reports.length} reports · on the watch list since ${esc(fmtD(c.opened))}${p.id === S.career.pid || isManual(p.id) ? ' · <b style="color:var(--hot)">your player</b>: Overwatch decides on its own after 3 weeks if you don\'t' : ''}</div></div><span class="sp"></span><span class="pill" style="color:${bad >= 3 ? 'var(--hot)' : bad >= 2 ? '#e0a020' : 'var(--mut)'}">${bad} warning sign${bad === 1 ? '' : 's'}</span></div>
    <table class="atab" style="margin-top:8px"><tbody>${sg.map((x) => `<tr><td>${esc(x.k)}</td><td class="n" style="${x.flag ? 'color:var(--hot);font-weight:700' : ''}">${esc(x.v)}</td></tr>`).join('')}</tbody></table>
    <details style="margin-top:6px"><summary class="small">Logged games (${c.games.length})</summary><table class="small"><thead><tr><th>Date</th><th>Where</th><th class="n">Rating</th><th class="n">K–D</th><th class="n">HS</th></tr></thead><tbody>${c.games.slice(0, 30).map((g) => `<tr><td>${esc(fmtD(g.d))}</td><td>${g.src === 'pug' ? 'Pug' : esc(g.ev || 'Match')}${g.map ? ' · ' + esc(mapLabel(g.map)) : ''}</td><td class="n" style="${g.r >= 1.8 ? 'color:var(--hot)' : ''}">${f2(g.r)}</td><td class="n">${g.k ?? '–'}–${g.dd ?? '–'}</td><td class="n">${g.hs != null ? Math.round(g.hs * 100) + '%' : '–'}</td></tr>`).join('')}</tbody></table></details>
    <details><summary class="small">Reports (${c.reports.length})</summary><p class="small mut">${c.reports.slice(-12).reverse().map((x) => `${esc(fmtD(x.d))}: ${x.src === 'pug' ? 'pug' : esc(x.ev || 'official match')}, ${f2(x.r)} rating`).join('<br>')}</p></details>
    <div class="row" style="margin-top:8px;flex-wrap:wrap;gap:6px"><b class="small">Decision:</b><button class="sm hot" data-a="acBan" data-p="${esc(p.id)}" data-l="7">Ban 7 days</button><button class="sm hot" data-a="acBan" data-p="${esc(p.id)}" data-l="30">30 days</button><button class="sm hot" data-a="acBan" data-p="${esc(p.id)}" data-l="365">1 year</button><button class="sm hot" data-a="acBan" data-p="${esc(p.id)}" data-l="perm">Permanent</button><span class="sp"></span><button class="sm" data-a="acBan" data-p="${esc(p.id)}" data-l="0">Dismiss</button></div></div>`;
  };
  return `<section class="band"><div class="wrap"><div class="row"><h1>Anti-cheat</h1><span class="sp"></span><span class="mut small">${S.settings.cheaters === false ? 'Cheaters are switched off in Settings' : 'Cheaters can appear (Settings)'}</span></div>
  <p class="mut" style="max-width:820px">Players who play far too well get reported by their opponents. ${AC_THRESHOLD} reports within ${AC_WINDOW} days put a player on the watch list, and from then on every game they play is logged here. Look at the signs and decide: ban them, or dismiss the case. Not everyone who gets reported is cheating; a star on a hot streak gets reported too.</p>
  <h2>Watch list</h2>${watch.length ? watch.map(card).join('') : '<div class="card"><p class="mut">Nobody is on the watch list.</p></div>'}
  ${pending.length ? `<h2>Reported</h2><div class="card"><table><tbody>${pending.map((c) => `<tr><td>${nk(c.pid)} ${flag(pl(c.pid).country)}</td><td class="n">${c.reports.length} report${c.reports.length === 1 ? '' : 's'}</td><td class="mut small">last ${esc(fmtD(c.reports[c.reports.length - 1].d))}</td></tr>`).join('')}</tbody></table><p class="mut small" style="margin-bottom:0">Below the threshold so far.</p></div>` : ''}
  ${banned.length ? `<h2>Banned</h2><div class="card"><table><tbody>${banned.map((c) => { const p = pl(c.pid), b = p.ban || {}; return `<tr><td>${nk(p.id)} ${flag(p.country)}</td><td class="small">${b.until === 'perm' ? 'For good' : isBanned(p) ? 'Until ' + esc(fmtD(b.until)) : 'Served (ended ' + esc(fmtD(b.until)) + ')'}</td><td class="mut small">${esc(fmtD(b.d || ''))}</td><td class="n">${b.until !== 'perm' && isBanned(p) ? `<button class="sm" data-a="acUnban" data-p="${esc(p.id)}">Lift ban</button>` : ''}</td></tr>`; }).join('')}</tbody></table></div>` : ''}
  ${dism.length ? `<h2>Dismissed</h2><div class="card"><p class="small">${dism.map((c) => nk(c.pid)).join(', ')}</p><p class="mut small" style="margin:0">A dismissed player goes back on the watch list only if ${AC_THRESHOLD + 4} new reports come in.</p></div>` : ''}
  </div></section>`;
}
