// Logic tests: run with `node tests/logic.test.mjs`
import assert from 'node:assert/strict';
import { ALIGNMENT, alignmentId, newLeague, currentSeason, simGames, startNextSeason, beginOffseason, draftWarnings, applyResult, clearResult, estimateHE, migrateLeague, addConference, rebuildSchedule, weekName } from '../js/league.js';
import { simulateGame, winProbability, simulatedWinRate, matchOdds, ovr, QUARTERS } from '../js/sim.js';
import { confRounds, confSeriesCounts, confTarget, DEFAULT_REG_WEEKS, DEFAULT_MAX_MATCHES } from '../js/schedule.js';
import { records, confStandings, rpi, isFinal, isTie, winnerOf, resultFor, INDEPENDENT } from '../js/standings.js';
import { gameVenue, postseasonFinish, postseasonRecord, wsTeams, ncaaProblems, fieldSize, DEFAULT_NCAA, postWeeks, ncaaConfig, aqConferences, autoBids } from '../js/postseason.js';
import { recordBook } from '../js/records.js';
import { readAauLogos, applyAauLogos } from '../js/logo-import.js';
import { seedTeams, splitOvr, COACHES, CONFERENCES, conferencesFor, NEW_SCHOOL_RATING, setFounding } from '../js/data.js';
import { existsSync } from 'node:fs';
import { rng } from '../js/util.js';

const t0 = Date.now();
let n = 0;
const check = (name, fn) => {
  try { fn(); } catch (e) { console.error(`✗ ${name}`); throw e; }
  n++;
};
const reg = s => s.games.filter(g => g.type === 'regular');
const count = (games, pick = () => true) => { const c = {}; for (const g of games) for (const t of [g.home, g.away]) if (pick(g, t)) c[t] = (c[t] || 0) + 1; return c; };

check('the NWCAA\'s 20 water polo programs in the founding conferences', () => {
  const T = seedTeams(), confs = conferencesFor();
  assert.equal(Object.keys(T).length, 20);
  const sizes = {};
  for (const t of Object.values(T)) sizes[t.conference] = (sizes[t.conference] || 0) + 1;
  assert.deepEqual(sizes, {'Pac-10': 5, 'Big Ten': 1, 'Big East': 1, 'Northeast Conference': 4, 'Conference-USA': 2, 'WAC': 7});
  assert.ok(Object.values(T).every(t => confs[t.conference]), 'every team is in a starting conference');
  assert.ok(Object.values(T).every(t => t.city && t.color && t.mascot), 'cities, colors, mascots');
  for (const t of Object.values(T)) assert.ok(Math.abs(ovr(t) - (t.off * 0.4 + t.pit * 0.3 + t.def * 0.3)) < 1);
  const coaches = Object.values(T).map(t => t.coach).filter(Boolean);
  assert.equal(new Set(coaches).size, coaches.length, 'every coach is a different person');
  for (const c of Object.keys(CONFERENCES)) if (CONFERENCES[c].logo) assert.ok((/^https:\/\//.test(CONFERENCES[c].logo) || existsSync(new URL(`../${CONFERENCES[c].logo}`, import.meta.url))), `${c} logo`);
  const L = newLeague();
  assert.equal(L.sport, 'water-polo', 'NWCAA Dynasty finds the save by its sport');
  assert.equal(L.name, 'NWCAA Water Polo');
});

check('the commissioner\'s founding-list changes from NWCAA Dynasty', () => {
  const before = newLeague(), sb = currentSeason(before);
  const gone = Object.keys(sb.teams)[0], moved = Object.keys(sb.teams)[1], other = Object.values(sb.teams).find(t => t.conference !== sb.teams[moved].conference).conference;
  setFounding({ schools: {
    [gone]: { conference: null, sports: ['water-polo'] },
    'Nova Southeastern': { abbr: 'NSU', mascot: 'Sharks', color: '#003893', altColor: '#ffffff', city: 'Fort Lauderdale, Fla.', conference: 'Sun Coast', sports: ['water-polo'] },
    [moved]: { conference: other, sports: ['water-polo'] },
  }, conferences: { 'Sun Coast': { abbr: 'SUN', color: '#ff8800' } } });
  try {
    const t = seedTeams();
    assert.ok(!t[gone], 'out: no conference');
    assert.equal(t['Nova Southeastern'].conference, 'Sun Coast');
    assert.equal(t['Nova Southeastern'].off, NEW_SCHOOL_RATING);
    assert.equal(t[moved].conference, other);
    assert.notEqual(alignmentId(), ALIGNMENT);
    const L = newLeague(), s = currentSeason(L);
    assert.ok(L.conferences['Sun Coast'] && s.teams['Nova Southeastern'] && !s.teams[gone]);
    migrateLeague(before);
    assert.equal(before.alignment, alignmentId());
    assert.ok(sb.teams['Nova Southeastern'] && !sb.teams[gone] && sb.teams[moved].conference === other);
    assert.ok(!sb.games.some(g => g.home === gone || g.away === gone));
  } finally { setFounding(null); }
});
check('the commissioner\'s founding-list changes from NWCAA Dynasty', () => {
  const before = newLeague(), sb = currentSeason(before);
  setFounding({ schools: {
    Wagner: { conference: null, sports: ['water-polo'] },
    Colgate: { conference: 'Northeast Conference', sports: ['w-lacrosse'] },
    'Nova Southeastern': { abbr: 'NSU', mascot: 'Sharks', color: '#003893', altColor: '#ffffff', city: 'Fort Lauderdale, Fla.', conference: 'Sun Coast', sports: ['water-polo'] },
    Stanford: { conference: 'ACC', abbr: 'STAN', mascot: 'Cardinal', color: '#8C1515', altColor: '#FFFFFF', sports: ['water-polo'] },
  }, conferences: { 'Sun Coast': { abbr: 'SUN', color: '#ff8800' } } });
  try {
    const t = seedTeams();
    assert.ok(!t.Wagner && !t.Colgate, 'out: no conference, or not this sport');
    assert.equal(t['Nova Southeastern'].conference, 'Sun Coast');
    assert.equal(t['Nova Southeastern'].off, NEW_SCHOOL_RATING);
    assert.equal(t.Stanford.conference, 'ACC');
    assert.notEqual(alignmentId(), ALIGNMENT);
    const L = newLeague(), s = currentSeason(L);
    assert.ok(L.conferences['Sun Coast'] && s.teams['Nova Southeastern'] && !s.teams.Wagner);
    migrateLeague(before);
    assert.equal(before.alignment, alignmentId());
    assert.ok(sb.teams['Nova Southeastern'] && !sb.teams.Wagner && sb.teams.Stanford.conference === 'ACC');
    assert.ok(!sb.games.some(g => g.home === 'Wagner' || g.away === 'Wagner'));
  } finally { setFounding(null); }
});

check('games: four quarters, two full 3-minute overtimes, then a shootout; never a tie', () => {
  const T = seedTeams(), A = T.Princeton, B = T['San Diego State'];
  let level = 0, ots = 0, sos = 0, goals = 0, shots = 0, ex = 0;
  const N = 3000;
  for (let i = 0; i < N; i++) {
    const r = simulateGame(A, B, { type: 'regular' }, { seed: i + 1 });
    assert.ok(r.homeLine.length === QUARTERS || r.homeLine.length === QUARTERS + 2, 'regulation, or both overtimes');
    assert.equal(r.home.R, r.homeLine.reduce((a, b) => a + b, 0));
    assert.ok(r.home.H >= r.home.R, 'shots ≥ goals');
    const q4 = l => l.slice(0, 4).reduce((a, b) => a + b, 0);
    if (q4(r.homeLine) === q4(r.awayLine)) level++;
    if (r.homeLine.length > QUARTERS) ots++;
    if (r.home.R === r.away.R) { assert.ok(r.pk && r.pk.home !== r.pk.away, 'a shootout decides a level game'); sos++; } else assert.ok(!r.pk);
    goals += r.home.R + r.away.R; shots += r.home.H + r.away.H; ex += r.home.E + r.away.E;
  }
  console.log(`  ${(100 * level / N).toFixed(1)}% level after 32 minutes, ${(100 * sos / N).toFixed(1)}% shootouts, ${(goals / N / 2).toFixed(2)} goals, ${(shots / N / 2).toFixed(1)} shots, ${(ex / N / 2).toFixed(1)} exclusions per team`);
  assert.ok(level / N > 0.04 && level / N < 0.2);
  assert.equal(ots, level);
  assert.ok(sos > 0 && sos < level);
  assert.ok(goals / N / 2 > 7.5 && goals / N / 2 < 13, 'about 10 goals per team');
  const o = matchOdds(T.UCLA, T['Minnesota Duluth'], {});
  assert.ok(Math.abs(o.win + o.tie + o.loss - 1) < 1e-9 && o.win > 0.9);
  const est = winProbability(T.Princeton, T['San Diego State'], {}), simd = simulatedWinRate(T.Princeton, T['San Diego State'], {}, {}, 1500);
  assert.ok(Math.abs(est - simd) < 0.07, `win chance ${est.toFixed(2)} vs simulated ${simd.toFixed(2)}`);
});

check('three-team tournament weekends: the whole preseason', () => {
  const L = newLeague(), s = currentSeason(L), g = reg(s);
  const ev = {};
  for (const x of g.filter(x => x.tourney)) (ev[x.tourney] ||= []).push(x);
  const weeks = [...new Set(Object.values(ev).map(gs => gs[0].week))];
  const firstConf = Math.min(...g.filter(x => x.confGame).map(x => x.week));
  // Every weekend before conference play (the owner's ask, Dec. 20, 2026).
  assert.equal(weeks.length, firstConf - 1, 'every preseason weekend is a tournament weekend');
  const seen = new Map();
  for (const gs of Object.values(ev)) for (const x of gs) { const k = [x.home, x.away].sort().join('|'); seen.set(k, (seen.get(k) || 0) + 1); }
  assert.ok([...seen.values()].every(v => v === 1), 'no repeat opponents across the tournaments');
  for (const w of weeks) {
    assert.ok(w < firstConf, 'before conference play');
    const inEv = new Set(Object.values(ev).filter(gs => gs[0].week === w).flatMap(gs => gs.flatMap(x => [x.home, x.away])));
    assert.ok(inEv.size >= Object.keys(s.teams).length - 3, `week ${w}: nearly every team in an event`);
    const day = new Set();
    for (const x of g.filter(x => x.week === w)) for (const t of [x.home, x.away]) { assert.ok(!day.has(t + x.day), `${t} twice on ${x.day}`); day.add(t + x.day); }
  }
  for (const gs of Object.values(ev)) {
    const pod = [...new Set(gs.flatMap(x => [x.home, x.away]))];
    assert.equal(pod.length, 3); assert.equal(gs.length, 3);
    assert.equal(new Set(pod.map(t => s.teams[t].conference)).size, 3, 'no conference rivals');
    assert.deepEqual(gs.map(x => x.day).sort(), ['Fri', 'Sat', 'Sun']);
  }
  s.settings.tourneyWeekends = 2; rebuildSchedule(s, null);
  assert.equal(new Set(reg(s).filter(x => x.tourney).map(x => x.week)).size, 2, 'or a set number of weekends');
  s.settings.tourneyWeekends = 0; rebuildSchedule(s, null);
  assert.ok(!reg(s).some(x => x.tourney), 'the setting turns them off');
});

check('a shootout win is a win; hand-entered scores get shots and exclusions', () => {
  const g = { type: 'regular', home: 'A', away: 'B', homeR: 2, awayR: 2, pk: { home: 2, away: 3 }, final: true, homeLine: [1, 1, 0, 0, 0], awayLine: [0, 2, 0, 0, 0] };
  assert.equal(winnerOf(g), 'B');
  assert.equal(resultFor(g, 'B'), 'W');
  assert.equal(resultFor(g, 'A'), 'L');
  assert.ok(!isTie(g));
  const L = newLeague(), s = currentSeason(L), x = reg(s)[0];
  const e = estimateHE(s, x, [1, 0, 1, 0], [0, 0, 0, 0]);
  assert.ok(e.home.H >= 2 && e.home.E >= 0 && e.away.H >= 0);
});

check('schedule: two matches a week, Friday and Sunday; everyone twice in conference, up to 16', () => {
  const L = newLeague(), s = currentSeason(L), g = reg(s);
  assert.equal(s.regWeeks, DEFAULT_REG_WEEKS);
  assert.ok(g.every(x => x.tourney || ['Fri', 'Sun'].includes(x.day)), 'Friday and Sunday (tournaments Friday to Sunday)');
  const day = new Set();
  for (const x of g) for (const t of [x.home, x.away]) { const k = `${t}|${x.week}|${x.day}`; assert.ok(!day.has(k), k); day.add(k); }
  const totals = Object.values(count(g));
  console.log(`  ${Math.min(...totals)}–${Math.max(...totals)} matches per team`);
  assert.ok(Math.min(...totals) >= 13 && Math.max(...totals) <= DEFAULT_MAX_MATCHES);
  const conf = count(g.filter(x => x.confGame));
  const sizes = {};
  for (const t of Object.values(s.teams)) sizes[t.conference] = (sizes[t.conference] || 0) + 1;
  for (const t of Object.values(s.teams)) assert.equal(conf[t.school] || 0, confTarget(sizes[t.conference]), `${t.school}: everyone twice, up to 16`);
  const meets = {};
  for (const x of g.filter(x => x.confGame)) (meets[[x.home, x.away].sort().join('|')] ||= []).push(x.home);
  for (const [k, homes] of Object.entries(meets)) {
    const size = sizes[s.teams[k.split('|')[0]].conference];
    if (2 * (size - 1) <= 16) assert.ok(homes.length === 2 && homes[0] !== homes[1], `${k}: home and away`);
  }
  assert.equal(confTarget(4), 6); assert.equal(confTarget(7), 12); assert.equal(confTarget(9), 16); assert.equal(confTarget(12), 16);
  assert.ok(g.every(x => x.confGame || s.teams[x.home].conference !== s.teams[x.away].conference));
  const confWeek = new Set(g.filter(x => x.confGame).flatMap(x => [`${x.home}|${x.week}`, `${x.away}|${x.week}`]));
  assert.equal(g.filter(x => !x.confGame && (confWeek.has(`${x.home}|${x.week}`) || confWeek.has(`${x.away}|${x.week}`))).length, 0);
});

check('conference round robins are fair at every size', () => {
  const r = rng(7);
  for (let k = 2; k <= 12; k++) {
    const list = Array.from({ length: k }, (_, i) => `T${i}`);
    const c = confSeriesCounts(confRounds(list, 22, r), list);
    assert.equal(new Set(Object.values(c)).size, 1, `${k} teams`);
  }
  assert.equal(confTarget(8), 14);
});

check('automatic bids only for conferences with 4 or more teams', () => {
  const L = newLeague(), s = currentSeason(L);
  assert.deepEqual(aqConferences(s).sort(), ['Northeast Conference', 'Pac-10', 'WAC']);
  s.settings.aqMin = 1;
  assert.equal(aqConferences(s).length, 6);
  delete s.settings.aqMin;
});

check('a match is at the home team\'s field; week names; format checks', () => {
  const L = newLeague(), s = currentSeason(L);
  const g = reg(s).find(x => !x.neutral);
  assert.equal(gameVenue(s, g).stadium, s.teams[g.home].stadium);
  assert.deepEqual(postWeeks(s), { conf: 11, regional: 12, mcws: 13 });
  assert.equal(weekName(12, s), 'First Round & Quarterfinals');
  assert.equal(weekName(13, s), 'National Championship');
  assert.equal(fieldSize(DEFAULT_NCAA), 12);
  assert.deepEqual(ncaaProblems(DEFAULT_NCAA, 20), []);
  assert.ok(ncaaProblems({ regionals: 4, perRegional: 8, wsSize: 4 }, 20).length, '32 teams is more than the league');
});

const league = newLeague();
const s = currentSeason(league);
simGames(s, undefined, { autoLock: true, max: 6000 });

check('a season: conference tournaments, 12 teams in four regions of three, the finals', () => {
  assert.equal(s.phase, 'complete');
  const R = reg(s);
  assert.ok(R.every(isFinal) && !R.some(isTie), 'no ties');
  assert.ok(R.some(g => g.homeLine.length > 4), 'regular-season overtimes happen (shootouts are rare: the simulator check counts them)');
  // Conference tournaments: top 4, only for the bigger conferences.
  assert.deepEqual(Object.keys(s.post.confT).sort(), ['Northeast Conference', 'Pac-10', 'WAC']);
  for (const ev of Object.values(s.post.confT)) {
    assert.equal(ev.size, 4);
    const gs = s.games.filter(g => g.event === ev.id);
    assert.deepEqual([...new Set(gs.map(g => g.day))].sort(), ['Fri', 'Sun']);
  }
  const auto = Object.values(autoBids(s));
  assert.equal(auto.length, 3);
  assert.ok(auto.every(t => s.post.field.some(f => f.team === t)), 'the automatic qualifiers are in');
  assert.equal(s.post.field.length, 12);
  const W = postWeeks(s);
  for (const ev of s.post.regionals) {
    assert.equal(ev.seeds.length, 3);
    const gs = s.games.filter(g => g.event === ev.id);
    assert.equal(gs.length, 2);
    const first = gs.find(g => g.day === 'Fri'), qf = gs.find(g => g.day === 'Sun');
    assert.ok(![first.home, first.away].includes(ev.seeds[0]), 'the top seed waits a round');
    assert.equal(qf.home, ev.seeds[0], 'the top seed hosts the quarterfinal');
    assert.ok(gs.every(g => !g.neutral && g.week === W.regional));
  }
  const ff = s.games.filter(g => g.type === 'mcws');
  assert.equal(ff.length, 3);
  assert.ok(ff.every(g => g.neutral && gameVenue(s, g).stadium === 'Avery Aquatic Center'));
  assert.deepEqual(ff.map(g => g.day).sort(), ['Fri', 'Fri', 'Sun']);
  assert.equal(postseasonFinish(s, s.post.champion), 'National champion');
  assert.equal(wsTeams(s).length, 4);
  const pr = postseasonRecord(s, s.post.champion);
  assert.equal(pr.ncaa.w, 4 - (s.post.field.find(f => f.team === s.post.champion).seed <= 4 ? 1 : 0), 'a top-4 seed plays three national matches, the rest four');
  assert.ok(s.polls.final);
});

check('clearing a result removes the shootout', () => {
  const g = s.games.find(x => x.pk);
  const copy = { ...g };
  clearResult(copy);
  assert.ok(!copy.pk && !copy.final);
});

check('logos from an AAU Dynasty backup', () => {
  const L = newLeague();
  const backup = { schools: [{ id: 'x', name: 'Stanford University', short: 'Stanford', logo: 'data:image/png;base64,AAAA' }], conferences: { c1: { name: 'Big East', logo: 'https://e.com/be.png' } } };
  const got = applyAauLogos(L, readAauLogos(backup));
  assert.deepEqual(got, { teams: ['Stanford'], conferences: ['Big East'] });
  assert.throws(() => readAauLogos({ seasons: {} }));
});

check('an unstarted saved dynasty picks up the commissioner\'s conferences', () => {
  const L = newLeague(), s0 = currentSeason(L);
  delete L.alignment;
  s0.teams.Stanford.conference = 'Big Ten';
  migrateLeague(L);
  assert.equal(L.alignment, ALIGNMENT);
  assert.equal(s0.teams.Stanford.conference, 'Pac-10');
});

check('record book', () => {
  const B = recordBook(league);
  assert.ok(B.games.length > 150); // 20 teams, about 16 games each
  // A shootout in the season reaches the record book (shootouts are rare, so a season may have none).
  assert.equal(B.games.some(g => g.pk), Object.values(league.seasons).some(se => se.games.some(g => g.pk && g.final)));
  assert.ok(B.programs.some(x => x.titles === 1));
});

check('offseason and the next season', () => {
  beginOffseason(league);
  assert.ok(Array.isArray(draftWarnings(league)));
  addConference(league, 'West Coast', { abbr: 'WC', color: '#123456' });
  for (const t of ['California', 'Stanford', 'UC Irvine']) league.draft.teams[t].conference = 'West Coast';
  const s2 = startNextSeason(league);
  assert.equal(s2.year, 2031);
  const conf = count(reg(s2).filter(g => g.confGame && s2.teams[g.home].conference === 'West Coast'));
  assert.deepEqual(Object.values(conf), [4, 4, 4], 'a 3-team conference plays everyone twice');
  rebuildSchedule(s2, s);
  assert.ok(reg(s2).length > 0);
});

check('a saved league loads again', () => {
  const copy = JSON.parse(JSON.stringify(league));
  migrateLeague(copy);
  assert.equal(copy.currentYear, 2031);
});


console.log(`${n} checks ok in ${Date.now() - t0} ms`);

// ---- NPI ----
{
  const { npi, rating, records: recsOf } = await import('../js/standings.js');
  const { NPI_BY_SIDE } = await import('../js/league.js');
  for (const side of ['women']) {
    const lg = newLeague({ side }), s = currentSeason(lg);
    assert.equal(s.settings.index, 'npi', 'new leagues use the NPI');
    assert.deepEqual(s.settings.npi, NPI_BY_SIDE[side], `${side} has its own NPI dials`);
    simGames(s, g => g.type === 'regular', { max: 12000 });
    const n = npi(s), r = rating(s), recs = recsOf(s);
    const vals = Object.values(n).filter(x => x.games).map(x => x.npi);
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    assert.ok(Math.abs(mean - 50) < 4, `NPI averages near 50 (${mean.toFixed(2)})`);
    for (const [t, x] of Object.entries(n)) {
      if (!x.games) continue;
      assert.equal(r[t].rpi, x.npi, 'rating() is the NPI');
      // NPI wins: a game won on penalty kicks or a shootout is a tie there.
      assert.ok(x.adj.w >= Math.min(Math.ceil(s.settings.npi.minWins), x.adj.w + x.dropped), `${t} keeps its minimum wins`);
      assert.ok(x.adj.l <= recs[t].l && x.adj.l + x.adj.t + x.adj.w + x.dropped === x.games, 'only wins are dropped');
    }
    const old = JSON.parse(JSON.stringify(lg)); delete old.indexVersion; Object.assign(currentSeason(old).settings, { index: undefined, npi: undefined });
    migrateLeague(old);
    assert.equal(currentSeason(old).settings.index, 'npi');
    assert.deepEqual(currentSeason(old).settings.npi, NPI_BY_SIDE[side]);
  }
  console.log('NPI ok');
}

// ---- Regionals keep conference rivals apart in the first round ----
{
  const P = await import('../js/postseason.js');
  const lg = newLeague({ side: 'women' }), s = currentSeason(lg);
  simGames(s, g => g.type === 'regular' || g.type === 'conf', { max: 15000 });
  if (!s.post?.field) P.proposeField(s);
  const cfg = P.ncaaConfig(s);
  if (cfg.regionals) {
    const field = [...s.post.field].sort((a, b) => a.seed - b.seed);
    const plain = P.pods(field, cfg.regionals), fixed = P.pods(field, cfg.regionals, s);
    assert.ok(P.confClashes(fixed, s).length <= P.confClashes(plain, s).length, 'never more first-round rivals than the plain serpentine');
    assert.deepEqual(fixed.map(t => t[0]), plain.map(t => t[0]), 'the top line stays put');
    assert.deepEqual(fixed.flat().sort(), plain.flat().sort(), 'same teams');
    P.lockField(s);
    assert.deepEqual(s.post.regionals.map(ev => ev.seeds), fixed, 'the announced regionals match the preview');
  }
  console.log('conference matchups ok');
}

// A realignment from AAU Dynasty's Realignment page: moves, a school that
// plays this sport joining, a new conference with its logo; applied once.
{
  const store = {};
  globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => (store[k] = String(v)), removeItem: k => delete store[k] };
  const R = await import('../js/realign.js');
  const { NWCAA_SCHOOLS: SCH, NWCAA_PROGRAMS: PROG } = await import('../js/nwcaa-schools.js');
  const LG = await import('../js/league.js');
  const assert2 = (await import('node:assert/strict')).default;
  const d = LG.newLeague({ side: 'women' });
  d.draft = { year: d.currentYear + 1, teams: structuredClone(d.seasons[d.currentYear].teams), removed: {}, moves: [] };
  const T = d.draft.teams, names = Object.keys(T);
  // Every founding school with water polo is in; a school new to the NWCAA
  // with water polo (from the plan's info) joins.
  const mover = names[0], joiner = 'Nova Southeastern';
  assert2.ok(Object.keys(PROG.women).every(x => T[x] && SCH[x]));
  const schools = Object.fromEntries(names.map(n => [n, T[n].conference]));
  schools[mover] = 'Greater South Conference';
  if (joiner) schools[joiner] = 'Greater South Conference';
  store['nwcaa-realignment'] = JSON.stringify({ id: 't1', saved: new Date().toISOString(), schools, conferences: { 'Greater South Conference': { abbr: 'GSC', color: '#14284B', logo: 'img/conf/gsc.svg' } }, joins: [joiner], left: [], info: { [joiner]: { abbr: 'NSU', mascot: 'Sharks', color: '#003893', altColor: '#ffffff', city: 'Fort Lauderdale, Fla.', sports: ['water-polo'] } } });
  const r = R.realignmentFor(d);
  assert2.equal(r.moves.length, 1); assert2.deepEqual(r.newConfs, ['Greater South Conference']);
  R.applyRealignment(d, r, new Set([mover, ...(joiner ? [joiner] : [])]));
  assert2.equal(T[mover].conference, 'Greater South Conference');
  assert2.equal(d.conferences['Greater South Conference'].logo, 'img/conf/gsc.svg');
  if (joiner) assert2.equal(T[joiner].conference, 'Greater South Conference');
  assert2.equal(R.realignmentFor(d), null, 'applied once');
  console.log('realignment ok' + (joiner ? ` (${joiner} joins)` : ''));
}

// Travel partners: in conferences of four or more, a team that plays two
// conference games away in a weekend plays its two hosts, who are partners;
// every team plays the same number of conference games; partners can be
// changed by hand and turned off.
{
  const assert3 = (await import('node:assert/strict')).default;
  const LG = await import('../js/league.js'), SCH = await import('../js/schedule.js'), PT = await import('../js/partners.js');
  for (const side of ['women', 'men']) {
    let s; try { s = LG.currentSeason(LG.newLeague({ side })); } catch { continue; }
    const games = SCH.generateSchedule(s, 21).filter(g => g.confGame);
    assert3.ok(s.partnerConfs.length > 0, `${side}: some conferences travel in pairs`);
    const byConf = {};
    for (const [t, x] of Object.entries(s.teams)) if (!x.conference.startsWith('Indep')) (byConf[x.conference] ||= []).push(t);
    for (const [c, list] of Object.entries(byConf)) {
      if (list.length < 4) continue;
      const p = PT.partnersOf(s, c, list), mate = {}, used = s.partnerConfs.includes(c);
      for (const [a, b] of p.pairs) { mate[a] = b; mate[b] = a; }
      const mine = games.filter(g => list.includes(g.home));
      const cnt = {}, trips = {};
      for (const g of mine) { for (const t of [g.home, g.away]) cnt[t] = (cnt[t] || 0) + 1; (trips[`${g.away}|${g.week}`] ||= []).push(g.home); }
      assert3.equal(new Set(Object.values(cnt)).size, 1, `${side} ${c}: even conference schedules`);
      // Never more than two conference weekends in a row away from home.
      if (used) for (const t of list) {
        const wk = {};
        for (const g of mine) if (g.home === t || g.away === t) (wk[g.week] ||= []).push(g.home === t);
        let run = 0, prev = null;
        for (const w of Object.keys(wk).map(Number).sort((x, y) => x - y)) {
          run = (prev != null && w - prev > 1) ? 0 : run; prev = w;
          run = wk[w].every(h => !h) ? run + 1 : 0;
          assert3.ok(run <= 2, `${side} ${c}: ${t} away three conference weekends in a row`);
        }
      }
      for (const [k, hosts] of Object.entries(trips)) if (used && hosts.length === 2) assert3.equal(mate[hosts[0]], hosts[1], `${side} ${c}: ${k} visits ${hosts.join(' and ')}, not a pair`);
    }
  }
  const s = LG.currentSeason(LG.newLeague({}));
  const c = 'Northeast Conference', list = Object.keys(s.teams).filter(t => s.teams[t].conference === c); // the biggest: seven schools
  const [a, b] = PT.partnersOf(s, c, list).pairs[0], [x] = PT.partnersOf(s, c, list).pairs[1];
  s.settings.partners = { [c]: [[a, x]] };
  assert3.ok(PT.partnersOf(s, c, list).pairs.some(q => q.includes(a) && q.includes(x)), 'a hand-set pair is kept');
  // Two schools set to travel alone: still an even conference schedule.
  s.settings.partners = {}; s.settings.partnerSolos = { [c]: [a, b] };
  assert3.deepEqual(PT.partnersOf(s, c, list).solos.slice(0, 2), [a, b]);
  {
    const g2 = SCH.generateSchedule(s, 5).filter(g => g.confGame && list.includes(g.home)), cnt = {};
    for (const g of g2) for (const t of [g.home, g.away]) cnt[t] = (cnt[t] || 0) + 1;
    assert3.equal(new Set(Object.values(cnt)).size, 1, 'even with two schools alone');
  }
  s.settings.partnersOff = { [c]: true };
  assert3.equal(PT.partnersOf(s, c, list), null, 'turned off');
  console.log('travel partners ok');
}

// Conference home and away (the owner's rule, Nov. 2026): no team plays more
// than two conference weekends in a row away, or three at home, this season
// or the next (when once-a-year pairs swap hosts).
{
  const LG = await import('../js/league.js');
  const SC = await import('../js/schedule.js');
  const { homeAwayRuns, MAX_AWAY, MAX_HOME } = await import('../js/homeaway.js');
  const assert3 = (await import('node:assert/strict')).default;
  for (const side of ['women']) {
    const s = LG.currentSeason(LG.newLeague({ side }));
    let prev = null, over = 0, teams = 0;
    for (let y = 0; y < 3; y++) {
      const games = SC.generateSchedule(s, 900 + y, prev);
      const runs = homeAwayRuns(games, s.teams);
      const bad = Object.entries(runs).filter(([, v]) => v.away > MAX_AWAY || v.home > MAX_HOME);
      if (!prev) assert3.equal(bad.length, 0, `${side}: ${bad.map(([t, v]) => `${t} ${v.away} away, ${v.home} home`).join('; ')}`);
      over += bad.length; teams += Object.keys(runs).length;
      // A pair that meets twice still plays once at each school.
      const hosts = {};
      for (const g of games) if (g.type === 'regular' && g.confGame && !g.neutral) { const k = [g.home, g.away].sort().join('|'); (hosts[k] ||= new Set()).add(g.home); }
      const twice = {};
      for (const g of games) if (g.type === 'regular' && g.confGame && !g.neutral) { const k = [g.home, g.away].sort().join('|'); (twice[k] ||= new Set()).add(g.week); }
      for (const [k, w] of Object.entries(twice)) if (w.size > 1) assert3.equal(hosts[k].size, 2, `${k} meets twice, once at each school`);
      prev = { games };
    }
    // With last year's hosts swapped, the rule holds for nearly every team.
    assert3.ok(over <= Math.ceil(teams * 0.02), `${side}: ${over} of ${teams} teams over the limit`);
  }
  console.log('conference home and away ok');
}

// Recruiting, the transfer portal, the coaching shortlist, past classes and
// the KPI (from MCS Dynasty, Nov. 2026).
{ const LG = await import('../js/league.js'), RC = await import('../js/recruiting.js'), ST = await import('../js/standings.js');
  const Lr = LG.newLeague(), y0 = Lr.currentYear, s0 = Lr.seasons[y0];
  const n0 = Object.keys(s0.teams).length;
  assert.ok(Object.values(s0.teams).every(t => t.units?.length === 4 && t.units.every(u => u.kind === 'class' && u.rank)), 'a new dynasty starts with four ranked classes on every team');
  assert.deepEqual(Object.values(s0.teams).map(t => t.units.find(u => u.year === y0).rank).sort((a, b) => a - b), Array.from({ length: n0 }, (_, i) => i + 1));
  LG.simGames(s0, undefined, { autoLock: true });
  assert.equal(s0.phase, 'complete');
  // The KPI: every game -1 to +1, averaged; a Rankings tab and a Settings option.
  const K = ST.kpi(s0);
  const played = Object.keys(s0.teams).filter(t => K[t].games);
  assert.ok(played.length === n0 && played.every(t => K[t].kpi >= -1 && K[t].kpi <= 1 && K[t].best >= K[t].worst));
  const top = played.find(t => K[t].rank === 1), bottom = played.find(t => K[t].rank === n0);
  assert.ok(K[top].kpi > 0.2 && K[bottom].kpi < 0, `KPI spreads teams out (${K[top].kpi.toFixed(3)} to ${K[bottom].kpi.toFixed(3)})`);
  const was = s0.settings.index;
  s0.settings.index = 'kpi';
  assert.equal(ST.indexName(s0), 'KPI');
  assert.equal(ST.rating(s0)[top].rank, 1);
  s0.settings.index = was;
  { const PS = await import('../js/postseason.js'); assert.equal(PS.committeeSheet(s0).stat[top].kpiRank, 1); assert.ok(PS.COMMITTEE_TIERS[1].items.some(([k]) => k === 'kpi'), 'the KPI is a Tier 2 criterion'); }
  // The offseason: classes, the portal and development on top.
  const d = LG.beginOffseason(Lr);
  assert.ok(d.plan && Object.keys(d.plan.classes).length === n0, 'every team signs a class');
  assert.ok(Object.values(d.teams).every(t => t.dev.recruit && Math.abs(t.dev.recruit.total) <= 30));
  const vac = Object.keys(d.teams).sort()[0];
  d.teams[vac].coachId = null;
  const sl = LG.coachShortlist(Lr, vac);
  assert.ok(sl.length >= 3 && sl.some(c => c.kind === 'unnamed'), 'an open job gets a shortlist');
  const cand = sl.find(c => c.kind === 'unnamed'), id = LG.hireUnnamed(Lr, vac, cand, 'Pat Example');
  assert.equal(d.teams[vac].coachId, id);
  assert.equal(LG.prestigeOf(Lr, LG.coachResumes(Lr), id), cand.prestige, 'an unnamed hire starts at their pedigree');
  const s1 = LG.startNextSeason(Lr);
  assert.ok(Object.values(s1.teams).every(t => t.units.some(u => u.year === y0 + 1 && u.kind === 'class') && t.units.every(u => RC.lastYear(u) >= y0 + 1)), 'the new class in, the seniors out');
  assert.ok(s1.recruiting?.classes && Array.isArray(s1.recruiting.portal));
  assert.ok(s1.recruiting.portal.every(e => e.reason && e.to), 'each season keeps its portal moves');
  // An older save gets its past classes, ranked, from the season before.
  const old = JSON.parse(JSON.stringify(Lr));
  for (const se of Object.values(old.seasons)) { delete se.recruiting; for (const t of Object.values(se.teams)) delete t.units; }
  delete old.recruitVersion;
  LG.migrateLeague(old);
  for (const se of Object.values(old.seasons)) assert.ok(Object.values(se.teams).every(t => t.units?.length >= 4) && se.recruiting?.past);
  const c1 = Object.values(old.seasons[y0 + 1].teams).map(t => t.units.find(u => u.year === y0 + 1));
  assert.ok(c1.every(u => u && !u.legacy && u.rank >= 1), 'later classes come from the season before');
  console.log(`  recruiting ok: KPI ${top} ${K[top].kpi.toFixed(3)}, ${d.plan.entries.filter(e => e.to).length} transfers`);
}

// Custom brackets from AAU Dynasty's bracket editor (the owner's ask, Dec. 2026):
// pool play to semifinals, and double elimination with an if-necessary game.
{ const LG = await import('../js/league.js'), PS = await import('../js/postseason.js'), CB = await import('../js/custom-bracket.js'), ST = await import('../js/standings.js');
  const L = LG.newLeague(), s = LG.currentSeason(L);
  const confs = [...new Set(Object.values(s.teams).map(t => t.conference))].map(c => [c, Object.values(s.teams).filter(t => t.conference === c).length]).sort((a, b) => b[1] - a[1]);
  const nPool = confs[0][1] >= 8 ? 8 : 6, nDe = Math.min(6, confs[1][1]);
  const pool = CB.finish({ ...CB.poolPlayTemplate({ teams: nPool, pools: 2, advance: 'semis' }), id: 'b-pool' }, 'Pool play');
  const de = CB.finish({ ...CB.doubleElimTemplate({ teams: nDe }), id: 'b-de' }, 'Double elimination');
  assert.equal(CB.validate(pool).errors.length + CB.validate(de).errors.length, 0);
  s.settings.customBrackets = { [pool.id]: pool, [de.id]: de };
  s.settings.confFormat ||= {};
  s.settings.confFormat[confs[0][0]] = 'custom:b-pool';
  s.settings.confFormat[confs[1][0]] = 'custom:b-de';
  LG.simGames(s, g => g.type === 'regular');
  const evP = s.post.confT[confs[0][0]], evD = s.post.confT[confs[1][0]];
  assert.equal(evP.kind, 'custom'); assert.equal(evP.seeds.length, nPool); assert.equal(evD.kind, 'custom'); assert.equal(evD.seeds.length, nDe);
  LG.simGames(s, g => g.type === 'conf');
  for (const ev of [evP, evD]) {
    assert.ok(ev.champion && ev.seeds.includes(ev.champion), `${ev.bracketName} crowns a champion`);
    assert.ok(PS.runnerUp(ev) && PS.runnerUp(ev) !== ev.champion, 'and a runner-up');
    const games = s.games.filter(g => g.event === ev.id);
    assert.ok(games.every(g => ST.isFinal(g)));
    for (const g of games) assert.equal(g.day, ev.nodes.find(n => n.key === g.node).day, 'games on the bracket\'s days');
  }
  const perPool = pool.pools.reduce((a, p) => a + p.seeds.length * (p.seeds.length - 1) / 2, 0);
  assert.equal(s.games.filter(g => g.event === evP.id && evP.nodes.find(n => n.key === g.node).pool).length, perPool, 'a round robin in each pool');
  const sf = s.games.find(g => g.event === evP.id && g.node === 'SF1');
  const stA = CB.poolStandings(evP, 'A'), stB = CB.poolStandings(evP, 'B');
  assert.deepEqual(new Set([sf.home, sf.away]), new Set([stA.teams[0].team, stB.teams[1].team]), 'A1 v B2');
  const ifn = s.games.find(g => g.event === evD.id && g.node === 'IF'), ch = s.games.find(g => g.event === evD.id && g.node === 'CH');
  assert.equal(!!ifn, ST.winnerOf(ch) !== evD.nodes.find(n => n.code === 'W-Final').winner, 'the if-necessary game only when needed');
  console.log('  custom brackets ok');
}

// Travel partners carry from year to year while a conference doesn't change
// (the owner's ask, Dec. 2026), and follow a renamed school or conference.
{ const LG = await import('../js/league.js'), P = await import('../js/partners.js');
  const L = LG.newLeague(), s = LG.currentSeason(L);
  const conf = Object.keys(s.settings.partnersKept || {}).find(c => (s.settings.partnersKept[c].pairs || []).length >= 2);
  assert.ok(conf, 'the schedule keeps the pairs it used');
  const list = Object.values(s.teams).filter(t => t.conference === conf).map(t => t.school);
  const before = JSON.stringify(P.partnersOf(s, conf, list).pairs);
  const next = LG.newSeason(s.year + 1, s.teams, s.settings);
  assert.equal(JSON.stringify(P.partnersOf(next, conf, list).pairs), before, 'the same pairs next season');
  const t0 = list[0], city = s.teams[t0].city;
  s.teams[t0].city = s.teams[list[list.length - 1]].city; // distances change, the kept pairs don't
  assert.equal(JSON.stringify(P.partnersOf(s, conf, list).pairs), before);
  s.teams[t0].city = city;
  const fewer = list.slice(1), p2 = P.partnersOf(s, conf, fewer); // a school leaves: paired again
  assert.ok(p2.pairs.flat().every(t => fewer.includes(t)) && p2.pairs.flat().length + p2.solos.length === fewer.length);
  LG.renameTeam(L, s, t0, `${t0} X`);
  LG.renameConference(L, conf, `${conf} Y`);
  assert.ok(s.settings.partnersKept[`${conf} Y`] && !s.settings.partnersKept[conf], 'kept pairs follow the conference');
  const list2 = list.map(t => (t === t0 ? `${t0} X` : t));
  assert.equal(JSON.stringify(P.partnersOf(s, `${conf} Y`, list2).pairs), before.replaceAll(JSON.stringify(t0), JSON.stringify(`${t0} X`)), 'and the renamed school');
  console.log('  travel partners carry over ok');
}

// Up to 16 teams a region (the owner's ask, Dec. 2026): a field of four
// regions plays through to a champion, no team twice in a day.
{ const LG = await import('../js/league.js'), D = await import('../js/data.js'), PS = await import('../js/postseason.js');
  assert.deepEqual(PS.ncaaProblems({ regionals: 4, perRegional: 16, wsSize: 4 }, 72), []);
  assert.ok(PS.ncaaProblems({ regionals: 4, perRegional: 17, wsSize: 4 }, 90).length);
  for (const per of [12]) {
    const teams = D.seedTeams(), base = Object.values(teams);
    for (let i = 0; Object.keys(teams).length < 4 * per + 4; i++) { const t = base[i % base.length]; teams[`${t.school} B${i}`] = { ...JSON.parse(JSON.stringify(t)), school: `${t.school} B${i}`, coachId: null }; }
    const L = LG.newLeague({ side: 'women', teams }), s = LG.currentSeason(L);
    s.settings.ncaa = { ...(s.settings.ncaa || {}), regionals: 4, perRegional: per, wsSize: 4 };
    LG.simGames(s, () => true, { autoLock: true });
    assert.equal(s.phase, 'complete'); assert.equal(s.post.field.length, 4 * per);
    const reg = s.games.filter(g => g.type === 'regional');
    assert.equal(reg.length, 4 * (per - 1), `${per} a region: every round played`);
    const seen = new Set();
    for (const g of reg) for (const t of [g.home, g.away]) { const k = `${t}|${g.week}|${g.day}`; assert.ok(!seen.has(k), `${t} twice on week ${g.week} ${g.day}`); seen.add(k); }
  }
  console.log('  up to 16 a region ok');
}

// Custom brackets with home fields, series and re-seeding (the owner's ask,
// Dec. 2026): first round at the higher seed's field, re-seeded best-of-three
// semifinals, then the final at the host site.
{ const LG = await import('../js/league.js'), CB = await import('../js/custom-bracket.js'), ST = await import('../js/standings.js');
  const L = LG.newLeague(), s = LG.currentSeason(L);
  const confs = [...new Set(Object.values(s.teams).map(t => t.conference))].map(c => [c, Object.values(s.teams).filter(t => t.conference === c).length]).sort((a, b) => b[1] - a[1]);
  const conf = confs[0][0], n = Math.min(8, confs[0][1]);
  const br = CB.finish({ ...CB.singleElimTemplate({ teams: n, reseed: true, best: [1, 3, 1], sites: ['home'] }), id: 'b-ser' }, 'Series');
  assert.deepEqual(CB.validate(br).errors, []);
  s.settings.customBrackets = { [br.id]: br }; s.settings.confFormat = { ...(s.settings.confFormat || {}), [conf]: 'custom:b-ser' };
  LG.simGames(s, g => g.type === 'regular');
  LG.simGames(s, g => g.type === 'conf');
  const ev = s.post.confT[conf], games = s.games.filter(g => g.event === ev.id), seedOf = t => ev.seeds.indexOf(t);
  assert.ok(ev.champion, 'a champion');
  const r1 = games.filter(g => /^R1-/.test(g.node));
  for (const g of r1) assert.ok(!g.neutral && seedOf(g.home) < seedOf(g.away), 'first round at the higher seed\'s field');
  const sf = games.filter(g => /^R2-/.test(g.node));
  for (const k of [...new Set(ev.nodes.filter(x => x.series).map(x => x.series))]) {
    const sg = games.filter(g => ev.nodes.find(x => x.key === g.node)?.series === k), w = {};
    sg.forEach(g => (w[ST.winnerOf(g)] = (w[ST.winnerOf(g)] || 0) + 1));
    assert.equal(Math.max(...Object.values(w)), 2, `${k}: best of three`);
    assert.equal(sg.length, Object.keys(w).length === 1 ? 2 : 3, `${k}: game 3 only after a split`);
  }
  if (n === 8 && sf.length) {
    const left = r1.map(g => ST.winnerOf(g)).sort((a, b) => seedOf(a) - seedOf(b));
    const g1 = sf.find(g => g.node === 'R2-1-G1');
    assert.deepEqual([g1.home, g1.away].sort((a, b) => seedOf(a) - seedOf(b)), [left[0], left[3]], 're-seeded: best left v worst left');
  }
  console.log('  custom brackets with series, re-seeding and home fields ok');
}

// Teams with the same poll points share a rank (the owner's ask, Dec. 2026).
{ const P = await import('../js/polls.js');
  const poll = { ranks: [['A', 100], ['B', 90], ['C', 90], ['D', 80], ['E', 80], ['F', 80], ['G', 70]].map(([team, pts]) => ({ team, pts })) };
  assert.deepEqual(P.pollTies(poll.ranks).map(P.tieLabel), ['1', 'T-2', 'T-2', 'T-4', 'T-4', 'T-4', '7']);
  assert.deepEqual(P.pollRankMap(poll), { A: 1, B: 2, C: 2, D: 4, E: 4, F: 4, G: 7 });
  console.log('  tied poll ranks ok');
}
