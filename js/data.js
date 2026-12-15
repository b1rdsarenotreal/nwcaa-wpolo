// Starting league: the NWCAA's 20 founding schools with women's water polo, in
// the 2030 season after women's athletic departments formed their own
// association. Schools, colors and conferences are the commissioner's founding
// list (the NWCAA Dynasty hub's js/directory.js, Dec. 2026): Pac-10 5, WAC 7,
// Northeast Conference 4, Conference-USA 2, Big Ten 1, Big East 1. Realign in
// the offseason, or before the first game from each team page.
//
// Ratings: ATT (attack), MID (counterattack, swimming and the man-up game) and
// DEF (defense and goalkeeping), 40-99, stored internally as off / pit / def.
// There was no AAU water polo app, so every rating is an estimate of the
// program's usual level (the Pac-10's UCLA, Stanford, USC and California at the
// top, then Hawaii, UC Irvine, Arizona State, Michigan ...). Minnesota Duluth
// and Villanova have no varsity women's water polo in real life (the owner's
// list): new programs, low.

import { DEFAULT_LOGOS } from './logo-import.js?v=20261214173517';
import { foundingChanges, playsHere } from './founding.js?v=20261214173517';
// For the tests: the same module instance the app uses.
export { setFounding } from './founding.js?v=20261214173517';

export const START_YEAR = 2030;

// The NWCAA's conferences. Pac-10, Big Ten and WAC logos are the ones the
// owner picked for the AAU apps (linked); the rest are drawn for this
// dynasty (img/conf/, tools/nwcaa_conf_logos.py).
export const CONF_LOGO_LINKS = {
  wac: 'https://content.sportslogos.net/logos/153/4669/full/western_athletic_conference_logo_primary_19922010.png',
  bigten: 'https://content.sportslogos.net/logos/153/4661/full/big_ten_conference_logo_primary_20115933.png',
  pac10: 'https://content.sportslogos.net/logos/153/4945/full/pacific-10_conference_logo_wordmark_1995_sportslogosnet-1134.png',
};
const L = f => CONF_LOGO_LINKS[f] || `img/conf/${f}.svg`;
export const CONFERENCES = {
  "Pac-10": { abbr: "PAC", color: "#00539F", altColor: "#FFB81C", logo: L('pac10') },
  "Big 12": { abbr: "B12", color: "#C8102E", altColor: "#FFFFFF", logo: L('big12') },
  "SEC": { abbr: "SEC", color: "#0B2240", altColor: "#C99700", logo: L('sec') },
  "Big Ten": { abbr: "B1G", color: "#0088CE", altColor: "#FFFFFF", logo: L('bigten') },
  "ACC": { abbr: "ACC", color: "#013CA6", altColor: "#FFFFFF", logo: L('acc') },
  "Big East": { abbr: "BE", color: "#C4003E", altColor: "#FFFFFF", logo: L('bigeast') },
  "Northeast Conference": { abbr: "NEC", color: "#2E7D32", altColor: "#FFFFFF", logo: L('nec') },
  "Conference-USA": { abbr: "CUSA", color: "#6B2C91", altColor: "#FFFFFF", logo: L('cusa') },
  "WAC": { abbr: "WAC", color: "#008080", altColor: "#FFFFFF", logo: L('wac') },
};

// [school, conference, abbr, mascot, color, altColor, OVR]
// OVR is split into three ratings a few points apart (see seedTeams).
const T = [
  ["Stanford", "Pac-10", "STAN", "Cardinal", "#8C1515", "#FFFFFF", 93],
  ["California", "Pac-10", "CAL", "Golden Bears", "#003262", "#FDB515", 90],
  ["UCLA", "Pac-10", "UCLA", "Bruins", "#2D68C4", "#F2A900", 93],
  ["USC", "Pac-10", "USC", "Trojans", "#990000", "#FFC72C", 91],
  ["Arizona State", "Pac-10", "ASU", "Sun Devils", "#8C1D40", "#FFC627", 82],
  ["Michigan", "Big Ten", "MICH", "Wolverines", "#00274C", "#FFCB05", 80],
  ["Villanova", "Big East", "NOVA", "Wildcats", "#00205B", "#13B5EA", 48],
  ["Princeton", "Northeast Conference", "PRIN", "Tigers", "#E77500", "#000000", 78],
  ["Harvard", "Northeast Conference", "HARV", "Crimson", "#A51C30", "#FFFFFF", 70],
  ["Minnesota Duluth", "Conference-USA", "UMD", "Bulldogs", "#7A0019", "#FFCC33", 44],
  ["Hawaii", "WAC", "HAW", "Rainbow Wahine", "#024731", "#FFFFFF", 85],
  ["Long Beach State", "WAC", "LBSU", "Beach", "#000000", "#FFC72A", 76],
  ["Loyola Marymount", "WAC", "LMU", "Lions", "#AB0C2F", "#00205B", 74],
  ["San Diego State", "WAC", "SDSU", "Aztecs", "#A6192E", "#000000", 78],
  ["UC Santa Barbara", "WAC", "UCSB", "Gauchos", "#003660", "#FEBC11", 80],
  ["UC Irvine", "WAC", "UCI", "Anteaters", "#0064A4", "#FFD200", 84],
  ["San Jose State", "WAC", "SJSU", "Spartans", "#0055A2", "#E5A823", 76],
  ["Long Island", "Northeast Conference", "LIU", "Sharks", "#69B3E7", "#FFC72C", 58],
  ["California Baptist", "Conference-USA", "CBU", "Lancers", "#002554", "#A37400", 70],
  ["Wagner", "Northeast Conference", "WAG", "Seahawks", "#00483A", "#B9BBBD", 72],
];

// Home pools: [pool, city]. Every one can be edited on the team page.
export const SITES = {
  "Stanford": ["Avery Aquatic Center", "Stanford, Calif."],
  "California": ["Spieker Aquatics Complex", "Berkeley, Calif."],
  "UCLA": ["Spieker Aquatic Center", "Los Angeles, Calif."],
  "USC": ["Uytengsu Aquatics Center", "Los Angeles, Calif."],
  "Arizona State": ["Mona Plummer Aquatic Center", "Tempe, Ariz."],
  "Michigan": ["Canham Natatorium", "Ann Arbor, Mich."],
  "Villanova": ["", "Villanova, Pa."],
  "Princeton": ["DeNunzio Pool", "Princeton, N.J."],
  "Harvard": ["Blodgett Pool", "Cambridge, Mass."],
  "Minnesota Duluth": ["", "Duluth, Minn."],
  "Hawaii": ["Duke Kahanamoku Aquatic Complex", "Honolulu, Hawaii"],
  "Long Beach State": ["", "Long Beach, Calif."],
  "Loyola Marymount": ["Burns Aquatic Center", "Los Angeles, Calif."],
  "San Diego State": ["Aztec Aquaplex", "San Diego, Calif."],
  "UC Santa Barbara": ["Campus Pool", "Santa Barbara, Calif."],
  "UC Irvine": ["Anteater Aquatics Complex", "Irvine, Calif."],
  "San Jose State": ["Spartan Aquatics Center", "San Jose, Calif."],
  "Long Island": ["", "Long Island, New York"],
  "California Baptist": ["", "Riverside, Calif."],
  "Wagner": ["", "Staten Island, New York"],
};

// Names the logo lists may know a school by.
export const LOGO_ALIASES = { 'UConn': 'Connecticut', 'Long Island': 'LIU', 'Hawaii': "Hawai'i" };

// Head coaches: each program's head coach as of 2025-26 where known (general
// knowledge, not checked against school sites).
// Not found, so the job starts open (hire on the Coaches page):
// UCLA, USC, Villanova, Princeton, Harvard, Minnesota Duluth, Long Beach State, Loyola Marymount, San Diego State, San Jose State, Long Island, California Baptist, Wagner. By 2030 some will have moved on; rename
// anyone on the Coaches page.
export const COACHES = {
  "Stanford": "John Tanner",
  "California": "Coralie Simmons",
  "Arizona State": "Petra Pardi",
  "Michigan": "Marcelo Leonardi",
  "Hawaii": "Maureen Cole",
  "UC Santa Barbara": "Serela Kay",
  "UC Irvine": "Dan Klatt",
};

function hashName(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; }

export function makeTeam({ school, conference, abbr, mascot = '', coach = '', coachId = null, color = '#555555', altColor = '#dddddd', off = 65, pit = 65, def = 65, stadium, city }) {
  const known = SITES[school] || [];
  return {
    school, conference, abbr: abbr || school.replace(/[^A-Za-z ]/g, '').split(/\s+/).map(w => w[0]).join('').slice(0, 4).toUpperCase(),
    mascot, coach, coachId, color, altColor, off, pit, def, base: { off, pit, def }, logoOverride: null,
    stadium: stadium || known[0] || '', city: city || known[1] || '',
  };
}

// Gives a team its home field from SITES if it has none yet (older saves).
export function fillSite(t) {
  if (t.stadium !== undefined && t.city !== undefined) return;
  const known = SITES[t.school] || [];
  t.stadium ??= known[0] || '';
  t.city ??= known[1] || '';
}

// OVR → ATT / MID / DEF: each team leans a little one way (a high-scoring
// attack, a possession team, a stingy back line and goalkeeper), keeping the
// same OVR.
export function splitOvr(school, ovr) {
  const h = hashName(school);
  const a = (h % 7) - 3, b = ((h >>> 4) % 5) - 2;
  const off = ovr + a, pit = ovr + b, def = Math.round(ovr - (0.4 * a + 0.3 * b) / 0.3);
  const c = x => Math.max(40, Math.min(99, x));
  return { off: c(off), pit: c(pit), def: c(def) };
}

// One league: every NWCAA sport is a women's sport. `side` stays 'women' so
// the code matches the AAU apps.
export const SIDES = {
  women: { label: "Women's", name: 'NWCAA Water Polo' },
  men: { label: "Women's", name: 'NWCAA Water Polo' },
};
export const sideOf = () => 'women';

// A school the commissioner adds on NWCAA Dynasty's Membership page starts
// at this rating in each category.
export const NEW_SCHOOL_RATING = 60;

// The starting teams: T, with the commissioner's founding-list changes from
// NWCAA Dynasty on top (js/founding.js): schools moved, restyled, added
// (at NEW_SCHOOL_RATING) or taken out (no conference, or not playing this
// sport).
export function seedTeams() {
  const teams = {};
  for (const [school, conference, abbr, mascot, color, altColor, ovr] of T) {
    teams[school] = makeTeam({ school, conference, abbr, mascot, coach: COACHES[school] || '', color, altColor, ...splitOvr(school, ovr) });
    // The AAU Dynasty's logos win over the automatic logo lists.
    teams[school].logoOverride = DEFAULT_LOGOS[school] || null;
  }
  for (const [school, x] of Object.entries(foundingChanges().schools)) {
    if (!playsHere(x)) { delete teams[school]; continue; }
    const t = teams[school] ||= makeTeam({ school, conference: x.conference, coach: '', off: NEW_SCHOOL_RATING, pit: NEW_SCHOOL_RATING, def: NEW_SCHOOL_RATING });
    t.conference = x.conference;
    for (const k of ['abbr', 'mascot', 'color', 'altColor']) if (x[k]) t[k] = x[k];
    if (x.city && !SITES[school]) t.city = x.city;
    if (x.logo) t.logoOverride = x.logo;
    else t.logoOverride ??= DEFAULT_LOGOS[school] || null;
  }
  return teams;
}
// The conferences: data.js's, with the founding list's new or restyled ones.
export function conferencesFor() {
  const out = JSON.parse(JSON.stringify(CONFERENCES));
  for (const [c, x] of Object.entries(foundingChanges().conferences)) out[c] = { ...(out[c] || {}), abbr: x.abbr || out[c]?.abbr || c.slice(0, 4).toUpperCase(), color: x.color || out[c]?.color || '#5b2a86', altColor: x.altColor || out[c]?.altColor || '#ffffff', ...(x.logo ? { logo: x.logo } : {}) };
  return out;
}
