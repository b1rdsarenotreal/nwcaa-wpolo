# NWCAA Water Polo

The water polo dynasty of the NWCAA (National Women's Collegiate Athletic
Association), the owner's alternate 2030 where women's athletic departments
formed their own association. One league (every NWCAA sport is women's):
the 20 founding schools with water polo. There was no AAU water polo app:
it started as a copy of NWCAA Field Hockey (Dec. 2026), the closest engine
(four quarters, overtime, a shootout winner, no ties), moved to the spring
and given water polo's rules; the NWCAA Dynasty hub (nwcaa-dynasty) reads
its save.

**It is not synced with NWCAA Field Hockey or the AAU apps.** Changes here
aren't ported there, or theirs here, unless the owner asks.

## NWCAA specifics

- One side: `league.side` is always 'women'; `js/store.js` has one save
  (IndexedDB `nwcaa-wpolo`, key `nwcaa-wpolo-league`), the women's/men's
  switch is hidden. `league.sport` is 'water-polo' (the hub finds the save
  by it; the hub's sport id is 'water-polo' too).
- Starting teams (`js/data.js`): the founding list from the hub's
  `js/directory.js`: Pac-10 5, WAC 7, Northeast Conference 4,
  Conference-USA 2, Big Ten 1 (Michigan), Big East 1 (Villanova). Every
  rating is an estimate of the program's usual level (no AAU source); pools
  and coaches from general knowledge where known (13 jobs and 6 pools start
  open). Minnesota Duluth and Villanova have no real program: new, low.
  Pac-10, Big Ten and WAC logos are linked; the others are drawn
  (`tools/nwcaa_conf_logos.py`, `img/conf/`).
- The commissioner's founding-list changes (`js/founding.js`): the hub's
  Membership page keeps changes in IndexedDB `nwcaa-realignment`, key
  'directory'. `loadFounding` reads it at boot and whenever the tab
  comes back into view (never creating the database); `seedTeams`/`conferencesFor` put it on top of data.js (moves,
  looks, new schools at `NEW_SCHOOL_RATING`, schools out with no conference
  or no water polo). `alignmentId()` is `ALIGNMENT` plus its fingerprint,
  so an unstarted dynasty picks up later changes (`applyAlignment`; schools
  the list brought in and later deleted leave again, `league.foundingJoined`).
- Pick lists (`js/nwcaa-schools.js`): `NWCAA_SCHOOLS` (every founding school
  with its sports), `NWCAA_CONFERENCES`, `NWCAA_PROGRAMS` (arena and coach
  of each water polo school). Realignment plans come from the hub
  (`nwcaa-realignment`, key 'plan'); a school joins if it plays water polo
  (its `sports`, here or in the plan's `info`).
- Brackets from the hub's editor: IndexedDB `nwcaa-brackets`
  (`js/custom-bracket.js` is a verbatim copy of the hub's `bracket-core.js`).
- The look: the hub's (plum `--board`, coral `--optic`, Big Shoulders
  Display, Barlow Condensed, Figtree, pill menu; the "NWCAA" section at the
  end of `css/styles.css`), the NWCAA wordmark `img/nwcaa-word.svg`.
  The national tournament is the "NWCAA National Tournament".
- "Logos from an AAU Dynasty backup" (Settings) still works: it reads the
  owner's AAU Dynasty file for logos.

## Water polo adaptations to keep in mind

- Game fields keep the MCS names: `homeLine`/`awayLine` are goals per period
  (four quarters, then two overtimes), `homeR`/`awayR` goals, `homeH`/`awayH`
  shots, `homeE`/`awayE` exclusions drawn (shown as EX), and `g.pk` the
  shootout goals ({ home, away }) after a level overtime. A record's
  `rs`/`ra` are goals for and against.
- Rules (`js/sim.js`): four 8-minute quarters (`QUARTER`, `QUARTERS`); a
  game level after them, regular season or postseason, plays two 3-minute
  overtime periods in full (`OT`, `OT_PERIODS`: not sudden victory), then a
  shootout (five penalty shots each, then one each until a team leads). The
  shootout winner gets the W (`winnerOf`, `resultFor`; `isTie` is only true
  for an unfinished hand entry). About 10 goals a team (`GOALS`), 26 shots,
  8 exclusions. Score entry (`openGame` in `js/ui.js`) asks for both
  overtimes and refuses one alone.
- Three-team tournaments (the owner's ask, Dec. 2026): on
  `settings.tourneyWeekends` of the weeks before conference play ('conf', the
  default since Dec. 20, 2026: every one, the preseason being tournaments
  as in college water polo; Settings also offers 0 to 3), every team plays
  a round robin, Friday to Sunday,
  at one school's pool (`invitationals` in `js/schedule.js` with
  `tourneySize` 3, never with a conference rival; a team that can't be
  placed plays two matches outside them; teams then trade events to cut
  travel and repeat opponents). `shuffleNonConfRounds` leaves
  those weeks alone.
- Dates: a spring sport. Week 1 is the week of the last Monday in January
  of the year after the season's year (`gameDate` in `js/views-league.js`;
  the hub's `START.janMon`).
- Ratings are stored as `off`, `pit`, `def` and shown as ATT, MID (counterattack, swimming, the man-up game), DEF (defense and goalkeeping).
  OVR = 0.4/0.3/0.3.
- Schedule: two matches a week, Friday and Sunday; conference play is a
  double round robin, everyone home and away, in every conference, at most
  `confMatches` (16) a team (the owner's rule, Dec. 20, 2026; `confTarget`,
  `DOUBLE_ROUND_ROBIN_MAX` is Infinity; `confVersion` 1 moved saves on 10
  to 16); non-conference matches pair nearby teams of similar level (few marquee games each: top-third pairings get costlier per one a team has, `MARQUEE` in `js/schedule.js`);
  cap 18.
- Non-conference dates are shuffled (`shuffleNonConfRounds`, the owner's
  ask, Nov. 2026): the non-conference weekends are drawn one after another,
  each pairing similar teams, so a top team's best opponents would come in
  a row; the rounds are then dealt out to the non-conference dates at random.
- **Automatic bids only for conferences with at least `settings.aqMin` (4)
  teams** (`aqConferences` in `js/postseason.js`); conference tournaments (top
  4, single elimination) default to the same conferences.
- Postseason stages keep the MCS internal names: `regionals` = regions,
  `supers`, `mcws` = the Final Four. Default 4 regions of 3 (12 teams): top
  seed byes, Friday first round and Sunday quarterfinal at the higher seed's
  field in one week (`ncaa.homeSites`, `homeWeeks: 1`); finals (`mcwsName` 'National Championship') at Avery Aquatic Center,
  Stanford, semifinals Friday and final Sunday. User-facing text
  never says NCAA, MCWS, set, innings, runs or ties.
- Selection uses the Power Index (NPI): `npi` in `js/standings.js`, with
  the women's NCAA dials in `settings.npi` (`NPI_BY_SIDE` in
  `js/league.js`), when `settings.index` is 'npi' (the default;
  `indexVersion` 1 switched older saves from the current or next season
  on). A level game counts as a tie in the NPI even if penalty kicks or a
  shootout decided it. The committee goes straight down the NPI: no tiers
  (`sheet.tiers` empty). `rating(season)` gives the season's index in the
  RPI's shape (value in `rpi`, plus `rank`, `sosRank`); use it, not
  `rpi()`, and `indexName(season)` for on-screen labels.
- The AAU look (Nov. 2026), built to match the owner's mockups: a two-row
  top bar (brand row, then the menu); scoreboard cards (`gameCard`: the
  conference's color bar and logo, a row per team with each quarter and the
  final, the loser faded); standings with the conference list down the side
  (`st-*`), each conference in its colors (`confVars`, `confHead`), All
  conferences compact; the poll as a board (`pb-*`) beside movers, receiving
  votes and dropped out, under the No. 1 team's card; the team page header in
  the team's colors with title banners and a numbers strip (`teamHero`) and
  schedule boxes (`ts2-*`); Postseason → Full bracket (`renderBoard`).
  It was navy and gold, Oswald, Saira Condensed, Inter; now plum and coral
  in the NWCAA fonts (above).
- Match cards (`gameCard` in `js/ui.js`, design D, the same as NWCAA
  Volleyball's, the owner's ask, Dec. 2026): a conference match's top strip is
  filled with the conference's color, its logo and "<Name> Conference"; any
  other match's strip is plain with the event; the status at the right.
  Square team logos, the poll rank, and under each name the record
  (`recordLine`: overall, then the conference record once conference play
  has begun); each period's score with the period's winner darker, and a modest final (shootout goals beside it).
- On-screen text says "match", not "game".
- Travel partners (`js/partners.js`, the owner's ask, Nov. 2026): in a
  conference of four or more, nearby schools travel as a pair (picked by
  distance, `autoPartners`; the commissioner can re-pair them or turn them
  off in Standings → Commissioner: `settings.partners[conf]`,
  `settings.partnersOff[conf]`). A pair visits a pair for a weekend: each
  visitor plays one host on the first day and the other on the second.
  Partners meet on their pair's open weekend (or a rivalry weekend); a
  school without a partner (the odd one out, or any the commissioner sets:
  `settings.partnerSolos[conf]`; every school's partner is a menu) plays
  both schools of a pair in a weekend, or one match against another school on
  its own. No team is away more than two conference weekends in a row, or
  home more than three (the owner's rule, Nov. 2026: hosts and the order of
  weekends are searched for it). A partner match can't share a weekend with
  a school on its own (three schools need three days).
  `partnerRounds` builds everyone-once, everyone-twice or in between (second
  meetings left out by whole weekends where it can), with hosts chosen so
  each team is home for half (one off at most when meetings aren't all
  doubled); when it can't (an 8-team single round robin, for one), the
  conference gets the plain round robin. `season.partnerConfs` lists the
  conferences scheduled in pairs.
  Partners carry from year to year (the owner's ask, Dec. 2026): building a
  schedule keeps the distance pairs it used (`keepPartners`,
  `settings.partnersKept[conf]`), and the next season reuses them while the
  same schools are left to pair; a school joining or leaving pairs the
  conference again. Renaming a school or conference carries its partners
  (`renamePartnerTeam`; `renameConference` moves the conference's settings).
- Conference home and away (`js/homeaway.js`, the owner's rule, Nov. 2026):
  no team plays more than two conference weekends in a row away (`MAX_AWAY`)
  or three at home (`MAX_HOME`); a week without a conference match ends a
  run. `generateSchedule` draws the season (`drawSchedule`), then
  `spreadConfHomes` trades hosts between a pair's two meetings, turns around
  triangles of single meetings or a single meeting (every team within one
  match or series of half), and trades two conference weeks when every team
  plays on the same days in both. A pair meeting twice keeps one at each
  school. Travel-partner conferences are left alone (they're built that
  way). A once-a-year pair swaps hosts from last year unless the rule needs
  otherwise.
- Regionals avoid first-round matchups between conference rivals
  (`avoidConferenceMatchups` in `js/postseason.js`, the owner's rule): after
  the serpentine, teams on one seed line trade regionals (lowest lines
  first), then, as a last resort, a team moves one seed line; the top line
  never moves. `pods(field, n, season)` applies it, so bracketology, the
  selection preview and the announced field agree. Bracketology and the
  preview show each regional's first-round matchups.
- Realignment from NWCAA Dynasty (`js/realign.js`, Nov. 2026): the hub's
  Realignment page leaves a plan in IndexedDB `nwcaa-realignment` (read
  when the app loads or comes back into view, never created here); the
  Offseason page shows it (`realignBanner`) with a review where each move,
  join and leave can be unticked (`realignModal`). Only teams in the NWCAA's
  all-sports conferences move; schools join only if they play this sport
  (`NWCAA_PROGRAMS`), at `JOIN_RATING` (60) with their venue and logo; new
  conferences get their logo; empty ones can be retired. Applied or skipped
  is kept in `league.realign[planId]`.
- Recruiting, the transfer portal and the coaching search (`js/recruiting.js`,
  ported from the owner's MCS Dynasty, Nov. 2026): every team carries
  recruiting classes and transfers (`t.units`; a class adds 35% as freshmen,
  70% as sophomores, all of it after that, and graduates after four). Each
  offseason (`syncRecruiting`) every school signs a class (program prestige,
  coach, last season's record, hotbed states, its current level
  `LEVEL_PULL` so the AAU's Division I to III spread holds, and luck; stars
  by rank), players enter the portal and land at programs that fit, and
  ratings move `REC.pull` toward what the pipeline supports; development
  points (`devPoints`, `DEV_DRIFT`, the coach) are placed on top. The
  commissioner can set a class's stars or send a transfer elsewhere
  (`draft.recruit`). An open job gets a shortlist (`coachShortlist`:
  step-up head coaches, available coaches, unnamed assistants and a
  small-school winner; `hireUnnamed`, pedigree in `coach.seed`, `prestigeOf`).
  Saves from before, and new dynasties, get past classes
  (`backfillRecruiting`, `recruitVersion` 1). The team page shows the roster
  pipeline.
  Every season keeps its recruiting (`season.recruiting`: each class's
  stars, rank and value, and the portal moves with their reasons, saved as
  the season starts): History → Recruiting shows any season's class
  rankings and portal, the top classes by season and the most top-10
  classes, and a team's Program history has a Recruiting card (the owner's
  ask, Nov. 2026).
- The KPI (`kpi` in `js/standings.js`, the owner's ask, Nov. 2026): every
  match is worth -1 to +1 by opponent strength, site and margin
  (`KPI_MARGIN`), averaged. It has a Rankings tab, and Settings can make it
  the selection index (`settings.index` 'kpi', `usesKpi`; `rating()` then
  returns it, the committee keeping its tiers). Otherwise it's a Tier 2
  criterion of the committee (`kpiRank` in `committeeSheet`, the owner's ask).
- Custom conference tournaments (Dec. 2026, the owner's ask): brackets
  built in NWCAA Dynasty's bracket editor (IndexedDB `nwcaa-brackets`, read
  by `js/bracket-library.js`, never created here; schema and resolver in
  `js/custom-bracket.js`, a verbatim copy of the hub's
  `js/bracket-core.js`) show under "Bracket editor" in each conference's
  format pick (Standings → Commissioner, Postseason) when they fit the
  conference. Picking one copies it into `settings.customBrackets`
  (format 'custom:<id>', size fixed to the bracket's teams); the event is
  `kind: 'custom'` (pools, `final`, `flipOf`, `series`), drawn by
  `customBracketView` as pool tables and day columns. A game marked for
  the higher seed's home field (`node.homeField`) is hosted by that school
  in `advanceEvent`; series winners and re-seeded places are resolved by
  `js/custom-bracket.js` (Dec. 2026).

## Before every commit

- `python3 tools/stamp.py`
- `sh tools/check.sh`
- `node tests/logic.test.mjs`
- `python3 tests/ui_test.py` (Playwright; Chromium is preinstalled)
