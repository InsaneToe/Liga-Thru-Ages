/* ---------- viewership ---------- */
// Peak viewers for a top final, by year: HLTV proxies and IRC in the early 2000s, the 1.6/Source split, the CS:GO
// launch dip, the 2014–16 boom, the 2021 record, CS2. The scene's own mood (S.scene.hype) drifts on top of that.
const ERA_PEAK = [[2000, 3e3], [2003, 1e4], [2006, 3e4], [2009, 6e4], [2011, 9e4], [2012, 7e4], [2013, 2.5e5], [2014, 7e5], [2015, 1.3e6], [2016, 1.6e6], [2018, 1.3e6], [2020, 1.6e6], [2021, 2.7e6], [2023, 1.6e6], [2024, 1.3e6], [2025, 1.5e6], [2040, 1.6e6]];
function eraPeak(iso) {
  const y = yr(iso) + (dn(iso) % 365) / 365;
  for (let i = 1; i < ERA_PEAK.length; i++) {
    const [y0, v0] = ERA_PEAK[i - 1], [y1, v1] = ERA_PEAK[i];
    if (y <= y1) return y <= y0 ? v0 : v0 * Math.pow(v1 / v0, (y - y0) / (y1 - y0)); // geometric, so growth looks like growth
  }
  return ERA_PEAK[ERA_PEAK.length - 1][1];
}
/** The scene's mood: a slow, mean-reverting drift that big moments nudge. 1 = normal. */
function sceneState() {
  return S.scene || (S.scene = { hype: 1, hist: [], said: 0 });
}
function sceneTick(iso) {
  const z = sceneState(),
    r = srng(hashS(iso + '|scene')),
    before = z.hype;
  z.hype = Math.max(0.6, Math.min(1.6, z.hype + (1 - z.hype) * 0.004 + (r() - 0.5) * 0.028));
  if (iso.slice(8) === '01') {
    z.hist.push({ d: iso, h: +z.hype.toFixed(3) });
    if (z.hist.length > 480) z.hist.shift();
  }
  // tell people when the mood has really changed (at most every 120 days)
  const lastSaid = z.said ? dn(iso) - dn(z.said) : 999;
  if (lastSaid >= 120) {
    if (z.hype >= 1.3 && before < 1.3) (z.said = iso), addNews(`Counter-Strike is booming: viewership and sponsorship interest are up across the board`, 'era');
    else if (z.hype <= 0.75 && before > 0.75) (z.said = iso), addNews(`Viewership is down across the scene. Organisers are worried about the numbers`, 'era');
  }
}
const FAN_NATION = { br: 1.35, ru: 1.25, ua: 1.2, kz: 1.15, by: 1.1, pl: 1.2, dk: 1.1, fr: 1.1, us: 1.05, cn: 1.1, mn: 1.1, tr: 1.1 };
const FAN_REGION = { Europe: 1, Americas: 1, Asia: 0.8, Oceania: 0.7 };
/** How many people a team pulls in, roughly 0.3 (nobody) to 2.3 (the biggest names). */
// fan numbers move slowly, so they're worked out once a week (the ranking is the expensive part) and kept across CACHE resets
const FANS_WEEK = new Map();
function weekRanks(iso) {
  const wk = Math.floor(dn(iso) / 7);
  if (!FANS_WEEK.has(wk)) {
    if (FANS_WEEK.size > 8) FANS_WEEK.clear();
    const m = new Map();
    try {
      vrs(fromDn(wk * 7)).forEach((x) => x.ranked && m.set(x.id, x.rank));
    } catch (e) {}
    // title bonus per team from events won in the last two years (looked up once a week, not per team)
    const champ = new Map(),
      d0 = wk * 7;
    S.tournaments.forEach((t) => {
      if (t.status !== 'done') return;
      const end = dn(t.date) + 14;
      if (end > d0 || d0 - end > 730) return;
      const top = (tourStandings(t)[0] || { teams: [] }).teams,
        b = t.tier === 'Major' ? 0.3 : t.tier === 'S' ? 0.12 : t.tier === 'A' ? 0.05 : 0.02;
      top.forEach((id) => champ.set(id, (champ.get(id) || 0) + b));
    });
    FANS_WEEK.set(wk, { ranks: m, champ, fans: new Map() });
  }
  return FANS_WEEK.get(wk);
}
function teamFans(id, iso) {
  const W = weekRanks(iso);
  if (W.fans.has(id)) return W.fans.get(id);
  const T = tm(id);
  if (!T) return 0.4;
  const rk = W.ranks.get(id) || null;
  let f = rk ? 1.9 - 1.25 * Math.min(1, (rk - 1) / 25) : 0.4;
  f += W.champ.get(id) || 0;
  const nat = teamNation(T);
  f *= (nat && FAN_NATION[nat]) || FAN_REGION[teamRegion(T)] || 1;
  if (isFem(T)) f *= 0.6;
  f = Math.max(0.3, Math.min(2.4, f));
  W.fans.set(id, f);
  return f;
}
const TIER_VIEW = { Major: 1, S: 0.5, A: 0.2, B: 0.06, C: 0.02 };
/** How big a match is inside its event: the final, the semis, the playoffs, the group stage. */
function matchStageWeight(t, m) {
  const si = t.stages.findIndex((s) => s.matches.includes(m));
  if (si < 0) return 0.4;
  const st = t.stages[si],
    last = si === t.stages.length - 1;
  if (st.type === 'swiss') return last ? 0.5 : 0.32 + 0.04 * si;
  if (!bracketDest(st, m, 'W') && last) return 1; // the final
  const w = bracketDest(st, m, 'W');
  if (w && !bracketDest(st, w, 'W') && last) return 0.7; // feeds the final: a semi or a bracket final
  return last ? 0.5 : 0.35;
}
/** Peak concurrent viewers for a series, from the era, the scene's mood, the event, the stage and how popular the two teams are. */
function matchViewers(t, m) {
  const iso = typeof m.day === 'string' ? m.day : t.date,
    r = srng(hashS(m.id + '|views'));
  const fa = teamFans(m.ta, iso),
    fb = teamFans(m.tb, iso),
    pair = ((fa + fb) / 2) * (0.85 + (0.15 * Math.min(fa, fb)) / Math.max(fa, fb));
  let v = eraPeak(iso) * sceneState().hype * (TIER_VIEW[t.tier] || 0.02) * matchStageWeight(t, m) * (pair / 1.6);
  v *= t.lan ? 1.1 : 0.8;
  if (t.women) v *= 0.45;
  const [a, b] = seriesScore(m);
  if (m.bo > 1 && a + b === m.bo) v *= 1.08; // a decider keeps people watching
  if ((m.maps || []).some((mp) => +mp.a + +mp.b > (+RL().maxRounds || 24))) v *= 1.05;
  if (Math.min(fa, fb) >= 1.4) v *= 1.06; // two big names: a marquee match
  v *= 0.82 + r() * 0.36;
  const step = v < 1e3 ? 10 : v < 1e5 ? 50 : 500;
  return Math.max(20, Math.round(v / step) * step);
}
/** Stores the peak on every finished series that doesn't have one yet (called whenever a stage updates). */
function stampViewers(t, s) {
  s.matches.forEach((m) => {
    if (m.viewers == null && winnerOf(m) && playable(m)) m.viewers = matchViewers(t, m);
  });
}
/** The most watched series in the world, best first. */
function mostViewed(n = 15, filter) {
  const out = [];
  S.tournaments.forEach((t) => t.stages.forEach((s, si) => s.matches.forEach((m) => { if (m.viewers && (!filter || filter(t, m))) out.push({ t, si, m, v: m.viewers, day: matchDay(t, si, m) }); })));
  return out.sort((a, b) => b.v - a.v).slice(0, n);
}
function eventPeak(t) {
  let best = null;
  t.stages.forEach((s, si) => s.matches.forEach((m) => { if (m.viewers && (!best || m.viewers > best.v)) best = { m, si, v: m.viewers }; }));
  return best;
}
const fmtViews = (v) => (v >= 1e6 ? (v / 1e6).toFixed(v >= 1e7 ? 0 : 2).replace(/\.?0+$/, '') + 'M' : v >= 1e4 ? Math.round(v / 1e3) + 'K' : v.toLocaleString('en-US'));
