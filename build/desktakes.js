/* ---------- the analyst desk: series facts and many ways to talk about them ---------- */
// Every take is built from what actually happened in the series (score shape, comebacks, overtime, pistols,
// eco wins, clutches, aces, the MVP, a lone hero on the losing side, a star who went missing, upsets, streaks,
// head to head, map picks, the stakes). Lines are chosen with a seed per match and caster, no two casters use
// the same fact, and templates used recently are avoided so the desk doesn't repeat itself from match to match.
const DESK_RECENT = new Map();
function deskFacts(m, t, A, B, W, L, maps, best, iso) {
  const pos = (n) => (/s$/i.test(n) ? n + "'" : n + "'s"),
    nk = (id) => (pl(id) ? pl(id).nick : '?'),
    he = (id) => (pl(id) && pl(id).gender === 'f' ? 'she' : 'he'),
    his = (id) => (pl(id) && pl(id).gender === 'f' ? 'her' : 'his');
  const [sa, sb] = seriesScore(m),
    wS = W === A ? 'A' : 'B',
    lS = wS === 'A' ? 'B' : 'A',
    ws = Math.max(sa, sb),
    ls = Math.min(sa, sb),
    mr = +RL().maxRounds || 24;
  const wIds = W === A ? m.la || [] : m.lb || [],
    lIds = W === A ? m.lb || [] : m.la || [];
  const played = (m.maps || []).filter((x) => (+x.a || 0) + (+x.b || 0) > 0);
  const mw = (mp) => ((+mp.a > +mp.b) === (W === A) ? W : L); // who won this map
  const F = [];
  const add = (k, w, lines) => {
    lines = lines.filter(Boolean);
    if (lines.length) F.push({ k, w, lines });
  };
  // ---- shape of the series ----
  const margins = played.map((mp) => Math.abs(+mp.a - +mp.b)),
    tot = played.map((mp) => +mp.a + +mp.b);
  const ot = played.filter((mp, i) => tot[i] > mr),
    tight = played.filter((mp, i) => margins[i] <= 3 && tot[i] <= mr),
    rout = played.filter((mp, i) => margins[i] >= 9 || Math.min(+mp.a, +mp.b) <= 3);
  const first = played[0],
    lostFirst = first && mw(first) === L && m.bo > 1 && ws > 1;
  const decider = m.bo > 1 && played.length === m.bo;
  const kind = lostFirst ? 'comeback' : ls === 0 && m.bo > 1 ? 'sweep' : decider ? 'decider' : rout.length === played.length ? 'rout' : tight.length || ot.length ? 'close' : 'solid';
  const S_ = (a, b) => `${a}–${b}`;
  const lastMap = played[played.length - 1];
  const sumLine = {
    sweep: [
      `${W.name} never let ${L.name} into this one. ${S_(ws, ls)}, and it could have been more lopsided.`,
      `A clean sweep. ${W.name} won every map they sat down on.`,
      `${S_(ws, ls)}. ${L.name} didn't find an answer on any map.`,
      `No drama, no decider: ${W.name} took it in straight maps.`,
      `That was a one-way series. ${W.name} were a level above today.`,
      `${['', 'One map', 'Two maps', 'Three maps'][ws] || ws + ' maps'}, ${['', 'one win', 'two wins', 'three wins'][ws] || ws + ' wins'}, very little to complain about if you're ${W.name}.`,
    ],
    comeback: [
      `${W.name} dropped ${mapLabel(first.map)} and still won it ${S_(ws, ls)}. That says a lot about this team.`,
      `Down a map, and then they flipped it. ${W.name} come back to win ${S_(ws, ls)}.`,
      `After ${mapLabel(first.map)} I thought ${L.name} had them. ${W.name} had other ideas.`,
      `Losing the first map can break a team. It made ${W.name} better.`,
      `${L.name} were one map from winning this series and couldn't close it out.`,
    ],
    decider: [
      `It went the distance, and ${W.name} were the ones still standing on ${mapLabel(lastMap.map)}.`,
      `A full ${m.bo}-map series and ${W.name} win the decider. Everything you want from a best-of-${m.bo}.`,
      `${S_(ws, ls)}. Both teams won a map, and ${W.name} won the one that mattered.`,
      `It came down to ${mapLabel(lastMap.map)}, and ${W.name} were sharper when it counted.`,
      `You can't split these two by much. The decider fell ${pos(W.name)} way.`,
    ],
    rout: [
      `${W.name} ran away with it. ${played.map((mp) => `${Math.max(+mp.a, +mp.b)}–${Math.min(+mp.a, +mp.b)}`).join(', ')}.`,
      `That was a beating. ${L.name} barely got going.`,
      `One-sided from the first pistol. ${W.name} were in total control.`,
      `When the score looks like that, you know one team was simply better prepared.`,
    ],
    close: [
      `That was tight. ${played.map((mp) => `${Math.max(+mp.a, +mp.b)}–${Math.min(+mp.a, +mp.b)}`).join(', ')}, and every round mattered.`,
      `A couple of rounds decided this. ${W.name} won the ones that counted.`,
      `${L.name} were right there. It just didn't fall for them at the end.`,
      `Small margins. ${W.name} edge it.`,
      `Nothing in it for long stretches. ${W.name} found a little more at the end.`,
    ],
    solid: [
      `${W.name} win it ${S_(ws, ls)}. A controlled performance.`,
      `No fireworks needed. ${W.name} did the job, ${S_(ws, ls)}.`,
      `A solid win for ${W.name}: ahead most of the way and never really in danger.`,
      `${W.name} got the result and didn't give much away doing it.`,
      `${S_(ws, ls)} to ${W.name}. The better team on the day.`,
    ],
  }[kind];
  add('sum', 0, sumLine);
  if (ot.length)
    add('ot', 3, [
      `${mapLabel(ot[0].map)} went to overtime, ${Math.max(+ot[0].a, +ot[0].b)}–${Math.min(+ot[0].a, +ot[0].b)}. Nerves of steel needed there.`,
      `Overtime on ${mapLabel(ot[0].map)}. Those are the rounds you remember.`,
      `Regulation wasn't enough on ${mapLabel(ot[0].map)}. ${mw(ot[0]).name} got it done in overtime.`,
    ]);
  if (lastMap && tot[played.length - 1] <= mr && margins[played.length - 1] <= 2 && !ot.includes(lastMap))
    add('photo', 2, [
      `${mapLabel(lastMap.map)} went right down to the last couple of rounds. ${mw(lastMap).name} held on.`,
      `${Math.max(+lastMap.a, +lastMap.b)}–${Math.min(+lastMap.a, +lastMap.b)} on ${mapLabel(lastMap.map)}. It doesn't get much closer than that.`,
    ]);
  // half-time turnarounds
  maps.forEach(({ mp, d }) => {
    if (!d || !d.half) return;
    const hA = d.half.a,
      hB = d.half.b,
      win = mw(mp),
      winA = win === A,
      wh = winA ? hA : hB,
      lh = winA ? hB : hA;
    if (lh - wh >= 4)
      add('turn' + mp.map, 4, [
        `${win.name} were ${wh}–${lh} down at half-time on ${mapLabel(mp.map)} and still won it. Whatever was said in that break worked.`,
        `What a second half on ${mapLabel(mp.map)}. ${win.name} turned ${wh}–${lh} into a win.`,
        `${wh}–${lh} at the half on ${mapLabel(mp.map)}. Most teams fold there. ${win.name} didn't.`,
      ]);
    else if (wh - lh >= 8)
      add('half' + mp.map, 1, [`${win.name} had ${mapLabel(mp.map)} wrapped up by half-time: ${wh}–${lh}.`, `${wh}–${lh} at the switch on ${mapLabel(mp.map)}. Game over before the sides even changed.`]);
  });
  // ---- round types ----
  const tot2 = (k, s) => maps.reduce((a, x) => a + ((x.d && x.d[k] && x.d[k][s]) || 0), 0);
  const pW = tot2('pist', wS),
    pL = tot2('pist', lS),
    eW = tot2('eco', wS),
    eL = tot2('eco', lS),
    fW = tot2('fk', wS),
    fL = tot2('fk', lS),
    cW = tot2('cl', wS),
    cL = tot2('cl', lS);
  if (pW + pL >= 2) {
    if (pW >= pL + 2) add('pist', 2, [`${W.name} won ${pW} of ${pW + pL} pistol rounds. Each one is a three- or four-round swing.`, `Pistols: ${pW}–${pL} to ${W.name}. You can't hand a team that many free starts.`, `The pistol rounds were a mismatch, ${pW}–${pL}, and the conversions did the rest.`]);
    else if (pL >= pW + 2) add('pistL', 2, [`${L.name} won the pistols ${pL}–${pW} and still lost. That's hard to explain.`, `Funny one: ${L.name} took ${pL} of ${pW + pL} pistols and couldn't turn that into maps.`]);
  }
  if (eW >= 2) add('eco', 3, [`${W.name} won ${eW} rounds on an eco against full buys. That's money ${L.name} will never get back.`, `${eW} eco wins for ${W.name}. Each one wrecks the other team's economy for two or three rounds.`, `Pistols and deagles beating rifles, ${eW} times. ${L.name} will hate watching that back.`]);
  if (eL >= 2) add('ecoL', 2, [`${L.name} stole ${eL} eco rounds and it still wasn't enough.`, `Credit to ${L.name} for the ${eL} eco wins. Some fight in there.`]);
  if (fW + fL >= 10) {
    const sh = fW / (fW + fL);
    if (sh >= 0.58) add('fk', 2, [`Opening duels: ${fW}–${fL} to ${W.name}. Win the first fight and you usually win the round.`, `${W.name} kept getting the first kill, ${fW} to ${fL}. Playing 5v4 all day makes CS easy.`, `Look at the entries. ${W.name} won ${Math.round(sh * 100)}% of the opening duels.`]);
    else if (sh <= 0.45) add('fkL', 3, [`${L.name} won more opening duels, ${fL} to ${fW}, and lost anyway. ${W.name} kept winning rounds a man down.`, `Strange series. ${W.name} lost the opening-duel battle ${fW}–${fL} but their trading was miles better.`]);
  }
  if (cW + cL >= 2) {
    if (cW >= cL + 2) add('cl', 3, [`${cW} clutches for ${W.name} against ${cL}. Those are the rounds that break your heart.`, `${W.name} kept winning the late-round situations: ${cW} clutches to ${cL}.`]);
  }
  const bigs = maps.map((x) => x.d && x.d.big).filter(Boolean).sort((a, b) => b.n - a.n);
  if (bigs[0] && bigs[0].n >= 3)
    add('bigcl', 4, [
      `That 1v${bigs[0].n} from ${nk(bigs[0].who)} is going on the highlight reel.`,
      `${nk(bigs[0].who)} alone against ${bigs[0].n}, and ${he(bigs[0].who)} won it. Unreal.`,
      `I'm still thinking about ${nk(bigs[0].who)}'s 1v${bigs[0].n}. That's a round people will talk about.`,
    ]);
  const aces = maps.flatMap((x) => (x.d && x.d.ace) || []);
  if (aces.length) add('ace', 4, [`An ace from ${nk(aces[0])}. Five kills, one round.`, `${nk(aces[0])} wiped the whole team in one round. You don't see that every series.`, `Let's talk about ${nk(aces[0])}'s ace, because ${he(aces[0])} won that round by ${his(aces[0])}self.`]);
  // ---- players ----
  const agg = {};
  played.forEach((mp) => {
    const R = +mp.a + +mp.b;
    for (const id in mp.stats || {}) {
      const s = mp.stats[id];
      if (!s || blank(s.k)) continue;
      const o = agg[id] || (agg[id] = { k: 0, d: 0, R: 0, rs: 0, adr: 0, hs: 0, hsn: 0 });
      o.k += +s.k;
      o.d += +s.d;
      o.R += R;
      o.rs += mapRating(s, R, iso) * R;
      o.adr += (+s.adr || 0) * R;
      if (s.hs != null && s.hs !== '') (o.hs += +s.hs), (o.hsn += +s.k);
    }
  });
  const rows = Object.entries(agg).map(([id, o]) => ({ id, ...o, r: o.R ? o.rs / o.R : 0, a: o.R ? o.adr / o.R : 0 }));
  if (best && pl(best.pid))
    add('mvp', 3, [
      `${nk(best.pid)} was the best player on the server: ${best.k}–${best.d}, a ${f2(best.r)} rating.`,
      `The player of the series is ${nk(best.pid)}. ${best.k} kills, ${f2(best.r)} rating.`,
      `${nk(best.pid)} carried a big load today, ${best.k}–${best.d}. When ${he(best.pid)} plays like that, ${tname(pl(best.pid).teamId) || W.name} are hard to beat.`,
      `Give ${nk(best.pid)} the MVP. ${f2(best.r)} rating, and the big rounds seemed to go through ${his(best.pid)} crosshair.`,
    ]);
  const lHero = rows.filter((x) => lIds.includes(x.id)).sort((a, b) => b.r - a.r)[0];
  if (lHero && lHero.r >= 1.15)
    add('hero', 3, [
      `Spare a thought for ${nk(lHero.id)}: a ${f2(lHero.r)} rating in a losing effort. ${he(lHero.id).replace(/^./, (c) => c.toUpperCase())} needed more help.`,
      `${nk(lHero.id)} did everything ${he(lHero.id)} could for ${L.name}, ${lHero.k} kills. One player can't win it alone.`,
      `If ${L.name} had two more players at ${nk(lHero.id)}'s level today, we're talking about a different result.`,
    ]);
  const flop = rows
    .filter((x) => lIds.includes(x.id))
    .map((x) => ({ ...x, f: formStats(x.id, iso, 90) }))
    .filter((x) => x.f && x.f.maps >= 6 && x.f.rating >= 1.08 && x.r <= 0.82)
    .sort((a, b) => a.r - b.r)[0];
  if (flop)
    add('flop', 3, [
      `${nk(flop.id)} usually rates around ${f2(flop.f.rating)}. Today it was ${f2(flop.r)}. ${L.name} can't win like that.`,
      `Where was ${nk(flop.id)}? ${flop.k}–${flop.d}. That's not the player we know.`,
      `A quiet one from ${nk(flop.id)}, and ${L.name} needed ${his(flop.id)} usual numbers badly.`,
    ]);
  const wDepth = rows.filter((x) => wIds.includes(x.id) && x.r >= 1.0).length;
  if (wDepth >= 4) add('depth', 2, [`${wDepth} of ${pos(W.name)} five finished above a 1.00 rating. That's a team performance.`, `No single star for ${W.name}: everyone chipped in. That's the hardest kind of team to play against.`]);
  const adrTop = rows.slice().sort((a, b) => b.a - a.a)[0];
  if (adrTop && adrTop.a >= 95 && (!best || adrTop.id !== best.pid)) add('adr', 1, [`${nk(adrTop.id)} did ${adrTop.a.toFixed(0)} damage a round. Plenty of that softened people up for teammates.`, `Highest ADR on the server: ${nk(adrTop.id)}, ${adrTop.a.toFixed(0)}.`]);
  const hsTop = rows.filter((x) => x.hsn >= 15).sort((a, b) => b.hs / b.hsn - a.hs / a.hsn)[0];
  if (hsTop && hsTop.hs / hsTop.hsn >= 0.62) add('hs', 1, [`${Math.round((hsTop.hs / hsTop.hsn) * 100)}% headshots for ${nk(hsTop.id)}. Aim like that isn't luck.`]);
  const young = wIds.map((id) => ({ id, a: ageOf(pl(id), iso) })).filter((x) => x.a != null && x.a <= 18 && rows.find((r) => r.id === x.id && r.r >= 1.1))[0];
  if (young) add('young', 2, [`${nk(young.id)} is ${young.a}. ${young.a} years old and playing like that on this stage.`, `Keep an eye on ${nk(young.id)}. At ${young.a}, that is a scary level.`]);
  const vet = wIds.map((id) => ({ id, a: ageOf(pl(id), iso) })).filter((x) => x.a != null && x.a >= 30 && rows.find((r) => r.id === x.id && r.r >= 1.1))[0];
  if (vet) add('vet', 2, [`People keep writing off ${nk(vet.id)}. ${vet.a} years old, and still one of the best on the server today.`, `Experience counts. ${nk(vet.id)}, at ${vet.a}, showed the youngsters how it's done.`]);
  // ---- context: ranking, form, history, veto, stakes ----
  const rW = rankAt(W.id, iso),
    rL = rankAt(L.id, iso);
  if (rL && (!rW || rW - rL >= 6))
    add('upset', 5, [
      `${rW ? `Number ${rW} beating number ${rL}` : `An unranked side beating the world's number ${rL}`}. That's an upset, there's no other word for it.`,
      `Nobody gave ${W.name} much of a chance coming in. ${rL <= 5 ? `Beating a top-five team` : `Beating ${L.name}`} changes how people look at them.`,
      `On paper this was ${pos(L.name)} match. The server didn't read the paper.`,
      `${W.name} were the underdogs and they played like they had nothing to lose.`,
    ]);
  else if (rW && rL && rL - rW >= 10) add('fav', 1, [`The favourites did what favourites are supposed to do.`, `${W.name} are ranked ${rW} for a reason, and today showed it.`, `No upset today. ${W.name} handled the occasion.`]);
  const streak = (id, win) => {
    let n = 0;
    for (const x of teamMatches(id)) {
      if ((winnerOf(x.m) === id) === win) n++;
      else break;
    }
    return n;
  };
  const wsk = streak(W.id, true),
    lsk = streak(L.id, false);
  if (wsk >= 4) add('streak', 2, [`That's ${wsk} series wins in a row for ${W.name}. They're on a heater.`, `${wsk} straight. ${W.name} have forgotten how to lose.`, `Win number ${wsk} in a row for ${W.name}. Confidence is everything in this game.`]);
  if (lsk >= 3) add('slump', 2, [`${lsk} series losses in a row now for ${L.name}. Something has to change.`, `${L.name} are in a rough patch: ${lsk} straight defeats. You wonder how the mood is in that team house.`, `Another loss, the ${lsk === 3 ? 'third' : lsk + 'th'} in a row, for ${L.name}. There'll be hard conversations.`]);
  const si_ = t.stages.findIndex((s) => s.matches.includes(m)),
    myDay = si_ >= 0 ? matchDay(t, si_, m) : dn(iso);
  const h2h = teamMatches(W.id).filter((x) => x.m !== m && (x.m.ta === L.id || x.m.tb === L.id) && x.day <= myDay);
  if (h2h.length) {
    const lastW = winnerOf(h2h[0].m);
    if (lastW === L.id) add('revenge', 3, [`Revenge for ${W.name}: ${L.name} beat them last time, at ${h2h[0].t.name}.`, `${W.name} hadn't forgotten ${h2h[0].t.name}. That one's been settled.`, `Last time they met, ${L.name} won. Not today.`]);
    const hw = h2h.filter((x) => winnerOf(x.m) === W.id).length + 1,
      hl = h2h.length + 1 - hw;
    if (h2h.length >= 3) add('h2h', 1, [`${W.name} lead the head to head ${hw}–${hl} now.`, `That's meeting number ${h2h.length + 1} between these two. ${hw > hl ? `${W.name} have the upper hand` : hl > hw ? `${L.name} still lead it overall` : `All square overall`}.`]);
  } else add('first', 1, [`First official meeting between these two, and ${W.name} draw first blood.`]);
  const vp = (m.veto || []).filter((v) => v.act === 'pick');
  const lPick = vp.find((v) => v.team === L.id),
    wPick = vp.find((v) => v.team === W.id);
  const mapOf = (name) => played.find((mp) => mp.map === name);
  if (lPick && mapOf(lPick.map) && mw(mapOf(lPick.map)) === W) add('steal', 3, [`${W.name} won ${pos(L.name)} own pick, ${mapLabel(lPick.map)}. That really hurts.`, `Beating a team on their own map pick is a statement. ${W.name} did it on ${mapLabel(lPick.map)}.`]);
  if (wPick && mapOf(wPick.map) && mw(mapOf(wPick.map)) === W && !(lPick && mapOf(lPick.map) && mw(mapOf(lPick.map)) === W)) add('pick', 1, [`${pos(W.name)} pick, ${mapLabel(wPick.map)}, did exactly what it was supposed to.`, `The veto worked for ${W.name}: they picked ${mapLabel(wPick.map)} and won it.`]);
  const fw = matchFate(t, m, W.id),
    fl = matchFate(t, m, L.id);
  if (fw.champ) add('champ', 6, [`And ${W.name} are champions of ${t.name}${+t.prize ? `, with ${money(+t.prize)} in the prize pool` : ''}.`, `That's the title. ${W.name} win ${t.name}.`, `They've done it. ${W.name}, ${t.name} champions.`]);
  if (fl.out && !fw.champ) add('out', 3, [`That's the end of ${t.name} for ${L.name}.`, `${L.name} go home. It's been a tough event for them.`, `Season-defining loss? Maybe not, but ${L.name} are out, and that stings.`]);
  if (fl.lower) add('lower', 3, [`${L.name} aren't out: they drop to the lower bracket. It's a harder road, but it's a road.`, `The lower bracket for ${L.name} now. One more loss and they're done.`, `Not the end for ${L.name}, but every series from here is an elimination match.`]);
  if (t.lan && (t.tier === 'S' || t.tier === 'Major')) add('lan', 1, [`On LAN, at this level, with this crowd. ${W.name} handled it.`, `Big stage, big crowd, and ${W.name} looked comfortable.`]);
  const coach = coachOf(W.id);
  if (coach && (kind === 'comeback' || maps.some((x) => x.d && x.d.half && Math.abs(x.d.half.a - x.d.half.b) >= 4))) add('coach', 2, [`Credit to ${coach.nick} in ${pos(W.name)} corner. The mid-series adjustments were spot on.`, `You could see ${coach.nick}'s work in the timeouts. ${W.name} came out of them with a plan.`]);
  return { F, kind, ws, ls };
}
const DESK_STYLE = {
  analytical: {
    open: ["Let's go to the numbers.", "Here's what the data says.", 'Strip away the noise and look at the stats.', "The story is in the round types.", "I've had a look at the round-by-round.", 'Two things stood out in the data.', "Let's talk process, not highlights.", 'If you only look at one stat from this series, make it this one.', 'The scoreboard tells you who won. The round types tell you why.', 'Let me give you the context behind that scoreline.', 'I went back through the economy graph.', "Forget the frag counts for a second."],
    close: ["That's what I'll be looking at in the VOD.", "The numbers don't lie on this one.", "Fix that, and they're a different team.", "It's not magic. It's a process.", 'That gap is coachable, and it needs coaching.', 'Repeatable, too. That matters.', 'Small edges, added up.', "That's the bit people will miss watching the highlights.", 'Sustainable? I think so.', 'Expect opponents to study that.'],
    pref: ['fk', 'fkL', 'eco', 'pist', 'adr', 'depth', 'steal', 'pick', 'cl', 'h2h', 'hs'],
  },
  storyteller: {
    open: ["I've seen a lot of series in my time, and this one had a bit of everything.", 'Every series has a story, and this one is about character.', 'You know what this reminded me of?', 'Let me tell you what I saw out there.', 'Some wins mean more than the score.', 'I remember sitting in that chair myself.', 'This is a series about belief.', 'Think about where this team was a few months ago.', "There's a human story under that scoreline.", 'Picture the mood in both booths right now.', 'You could feel the momentum shift.', 'When I played, we used to say the server always tells the truth.'],
    close: ["That's the kind of thing you build a season on.", "They'll remember this one.", 'Moments like that are why we watch.', 'Write that one down.', "That's a chapter, not just a result.", 'Years from now, someone will bring this one up.', 'Character. That is the word.', 'That builds a team.', "The scene needs nights like this.", 'You earn moments like that.'],
    pref: ['turn', 'revenge', 'young', 'vet', 'coach', 'streak', 'slump', 'champ', 'out', 'hero', 'upset'],
  },
  hype: {
    open: ['WHAT a series!', 'Oh my word.', 'Are you kidding me?', 'Somebody get me a chair.', 'I need a minute after that.', "I can't sit still!", 'Did everyone see that?!', 'Unbelievable scenes.', 'My voice is gone and I regret nothing.', 'That was ELECTRIC.', 'Chat is losing it, and so am I.', 'What did we just watch?'],
    close: ['Give me more of this!', "I'm still shaking!", 'Best match of the day, no question.', 'This is why we love this game!', 'Run it back, I want to watch it again!', 'Clip it, frame it, put it in a museum!', "Tell your friends they missed out!", "I'm not okay and that's fine!", 'The highlight reel is going to be absurd.', 'CS is so back.'],
    pref: ['ace', 'bigcl', 'ot', 'photo', 'upset', 'mvp', 'champ', 'streak', 'turn', 'young'],
  },
  calm: {
    open: ['A measured performance.', "Let's be fair to both teams here.", 'Calm heads won this.', "There's plenty to take from this for both sides.", 'Nothing flashy, but plenty to like.', "Let's take a breath and look at it properly.", 'A fair result, I think.', 'This was decided in the details.', "I'd describe that as mature.", 'No need to overreact either way.', 'Quietly impressive.', 'It was a game of patience.'],
    close: ['Both teams will learn from it.', 'A professional job.', "That's how you manage a series.", 'Steady, and effective.', 'Nothing to panic about for the losers.', "They'll take this into the next one.", 'Sensible all round.', 'Job done.', 'Composed from start to finish.', "That's a team that knows itself."],
    pref: ['depth', 'lower', 'hero', 'flop', 'fav', 'pick', 'h2h', 'mvp', 'coach', 'lan'],
  },
  jokester: {
    open: ['Well, that escalated.', "I had money on the other lot. Don't tell anyone.", "Somebody check on the losing team's coach.", 'My notes just say "wow", which isn\'t great analysis.', "I came in with a prediction. Let's not talk about it.", "I'd like to formally retract everything I said before the match.", 'Plot twist, everyone.', "I've seen tidier kitchens, but that was a win.", "If that series were a sandwich, it'd be a club sandwich. Layers.", 'Grab the popcorn, I have opinions.', 'Quick, someone update the bingo cards.', "And people say esports isn't cardio."],
    close: ["And that's why I don't gamble.", "I'll be in the lower bracket of life if you need me.", 'Back to you before I say something I regret.', 'Somebody frame that scoreboard.', 'I need a nap.', "That's my analysis and I'm sticking to it until it's wrong.", 'Five stars. Would watch again. Would not want to play against.', 'Someone get the losing side a hug.', 'Next time I predict, nobody listen to me.', "I'll be here all week."],
    pref: ['eco', 'ecoL', 'pistL', 'flop', 'slump', 'steal', 'ace', 'bigcl', 'first', 'rout'],
  },
};
const DESK_DONE = new Map();
function deskTakes(m, t, A, B, W, L, maps, best, iso, voices) {
  // the same desk shows the same words every time you open it
  const dk = m.id + '|' + voices.map((c) => c.id || c.nick).join(',') + '|' + (m.maps || []).length;
  if (DESK_DONE.has(dk)) return DESK_DONE.get(dk);
  const { F } = deskFacts(m, t, A, B, W, L, maps, best, iso);
  const used = new Set(),
    out = [];
  const tmplId = (k, i) => k + ':' + i;
  const pickLine = (fact, r) => {
    // least-recently-used template first, ties broken by the seed
    const ids = fact.lines.map((_, i) => i).sort((a, b) => (DESK_RECENT.get(tmplId(fact.k, a)) || 0) - (DESK_RECENT.get(tmplId(fact.k, b)) || 0) || r() - 0.5);
    const i = ids[0];
    DESK_RECENT.set(tmplId(fact.k, i), (DESK_RECENT.get(tmplId(fact.k, i)) || 0) + 1);
    return fact.lines[i];
  };
  voices.forEach((c, vi) => {
    const r = srng(hashS(m.id + '|' + (c.id || c.nick) + '|desk')),
      st = DESK_STYLE[c.style] || DESK_STYLE.calm,
      lines = [];
    if (r() < 0.4) {
      const o = st.open.map((x, i) => ({ x, n: DESK_RECENT.get('open:' + c.style + i) || 0, i, z: r() })).sort((a, b) => a.n - b.n || a.z - b.z)[0];
      DESK_RECENT.set('open:' + c.style + o.i, o.n + 1);
      lines.push(o.x);
    }
    // the first voice sums the series up; the others go straight to a point of their own
    if (vi === 0) lines.push(pickLine(F.find((f) => f.k === 'sum'), r));
    const avail = F.filter((f) => f.k !== 'sum' && !used.has(f.k));
    const score = (f) => f.w + (st.pref.some((p) => f.k.startsWith(p)) ? 3 : 0) + r() * 2.5;
    const picks = avail.map((f) => ({ f, s: score(f) })).sort((a, b) => b.s - a.s).slice(0, voices.length === 1 ? 3 : vi === 0 ? 1 : 2);
    picks.forEach(({ f }) => {
      used.add(f.k);
      lines.push(pickLine(f, r));
    });
    if (!picks.length && vi > 0) lines.push(pickLine(F.find((f) => f.k === 'sum'), r));
    if (r() < 0.35) {
      const o = st.close.map((x, i) => ({ x, n: DESK_RECENT.get('close:' + c.style + i) || 0, i, z: r() })).sort((a, b) => a.n - b.n || a.z - b.z)[0];
      DESK_RECENT.set('close:' + c.style + o.i, o.n + 1);
      lines.push(o.x);
    }
    const fav = talFavours(c, { A, B, m });
    if (fav) lines.push(pick_(r, (fav === 'A' ? A : B) === W ? ['And yes, I enjoyed that one.', 'I won\'t hide it, I\'m happy with that.', 'Personally? Great result.', 'You all know who I wanted to win.', 'Bias declared: I loved it.', 'I\'ll be smiling on the way home.', 'Not neutral on this one, sorry.', 'Some of you will have seen me fist-pump. Guilty.'] : ['Not the result I wanted, I won\'t lie.', 'That one hurts a little, personally.', 'I\'ll get over it. Eventually.', 'Gutted, if I\'m honest.', 'Quiet drive home for me tonight.', 'You know where my heart was. Ouch.', 'I\'ll be fine. Probably.', 'Not my team\'s day.']));
    out.push(lines);
  });
  DESK_DONE.set(dk, out);
  return out;
}
/** Post-match interview: questions follow what happened; answers follow the player's standing and personality. */
function deskInterview(m, t, W, L, best, iso, facts) {
  const p = pl(best.pid);
  if (!p) return [];
  const r = srng(hashS(m.id + '|iv')),
    has = (k) => facts.F.some((f) => f.k === k || f.k.startsWith(k)),
    proud = careerSuccess(p).titles >= 2,
    young = (ageOf(p, iso) || 25) <= 19,
    nx = nextMatchFor(t, W.id),
    fw = matchFate(t, m, W.id);
  const Q = [];
  Q.push([`${p.nick}, ${f2(best.r)} rating, ${best.k} kills. How did that feel?`, proud ? pick_(r, [`Good. We expect this from ourselves. It's one series; the job isn't done.`, `It's nice, but I care about the trophy, not my stats.`, `Fine. We've done this before, we know what it takes.`]) : young ? pick_(r, [`Honestly I'm shaking a bit. I just tried to play my game.`, `It's crazy. A year ago I was watching these guys on stream.`, `I don't really know what to say. The shots just went in.`]) : pick_(r, [`It felt amazing. The team set me up and I just had to click.`, `Really good. You work for days like this.`, `Good. The guys gave me space to play and I took it.`])]);
  if (has('comeback') || facts.kind === 'comeback') Q.push([`You dropped the first map. What changed?`, pick_(r, [`Nobody panicked. We talked about our own mistakes, not theirs.`, `Our coach told us to slow down and play our game. That's it.`, `We were too passive on the first map. We fixed it.`])]);
  if (has('turn')) Q.push([`You were well down at half-time on one map. What was said?`, pick_(r, [`Just reset. Round by round. The comeback starts with one round.`, `We changed a couple of setups and it clicked.`, `Honestly? Somebody made a joke and everyone relaxed.`])]);
  if (has('ot')) Q.push([`Overtime. How do you stay calm in those rounds?`, pick_(r, [`You don't, really. You just trust your teammates.`, `We've practiced these situations a lot. It paid off.`, `I wasn't calm at all. My hands were sweating.`])]);
  if (has('upset')) Q.push([`Nobody expected this result. Did you?`, pick_(r, [`We did. Nobody else did, but we did.`, `We knew we could hang with them if we played our game.`, `Rankings are just numbers. Today we were better.`])]);
  if (has('revenge')) Q.push([`They beat you last time. Did that motivate you?`, pick_(r, [`Of course. We watched that demo a lot.`, `A little bit, yes. It feels good to get that one back.`, `We don't think about the past. But yes, it feels good.`])]);
  if (has('bigcl') || has('ace')) Q.push([`Talk us through that highlight round.`, pick_(r, [`I just tried to isolate the fights. One at a time.`, `I heard footsteps, guessed right, and then it was instinct.`, `I don't even remember it properly. It happened so fast.`])]);
  if (fw.champ) Q.push([`You're champions. What does this title mean?`, pick_(r, [`Everything. All the hours, all the bootcamps, it was for this.`, `I want to thank our fans. This one is for them.`, `It hasn't sunk in yet. Ask me tomorrow.`])]);
  else if (nx) Q.push([`Next up is ${tname(nx.ta === W.id ? nx.tb : nx.ta)}. Thoughts?`, pick_(r, [`They're a good team. We'll watch some demos, rest up, and go again.`, `We respect them, but we're here to win the event.`, `We'll be ready. Tonight we enjoy this, tomorrow we work.`])]);
  else Q.push([`What does this result mean for you?`, pick_(r, [`It means a lot. We've been working hard and nobody really believed in us.`, `It shows we're on the right path.`, `It's a step. We want more.`])]);
  Q.push([`What was the key out there?`, pick_(r, [`Our prep on ${mapLabel((m.maps[0] || {}).map || '')}. We knew what they like to do.`, `Communication. Everyone knew their job.`, `Patience. We let them make mistakes.`, `Our utility. We used it way better than them today.`])]);
  // keep the first question, then two others in a seeded order
  const rest = Q.slice(1).sort(() => r() - 0.5);
  return [Q[0], ...rest.slice(0, 2)];
}
