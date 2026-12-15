# NWCAA Water Polo

A commissioner-style college water polo dynasty for the **NWCAA**, the
National Women's Collegiate Athletic Association. It's 2030: women's athletic
departments have formed their own association, for fair resources and
treatment. This dynasty covers the **20 founding schools with water polo**:
box scores by quarter, two overtimes and shootouts, standings, the NPI and
KPI, a voters' poll, conference tournaments, the **NWCAA National
Tournament** through the **National Championship**, coaches, recruiting and
the transfer portal, the offseason and a record book.

There was no AAU water polo app, so it's built on NWCAA Field Hockey's
engine (the closest: four quarters, overtime, a shootout, no ties), moved to
the spring and given water polo's rules. NWCAA Dynasty (the hub at
`../nwcaa-dynasty/`) reads this dynasty's save from the browser for the
all-sports calendar, record book and All-Sports Cup.

Open `index.html` through any static web server (GitHub Pages works: Settings
→ Pages → Deploy from a branch → `main`, `/ (root)`). The dynasty saves in the
browser; **Settings → Download backup** keeps a copy or moves it to another
device.

## The founding league

| Conference | Schools |
|---|---|
| Pac-10 | Arizona State, California, Stanford, UCLA, USC |
| WAC | Hawaii, Long Beach State, Loyola Marymount, San Diego State, San Jose State, UC Irvine, UC Santa Barbara |
| Northeast Conference | Harvard, Long Island, Princeton, Wagner |
| Conference-USA | California Baptist, Minnesota Duluth |
| Big Ten | Michigan |
| Big East | Villanova |

Only conferences of four or more (Pac-10, WAC, Northeast Conference) have
conference tournaments and automatic bids; the rest play for at-large bids.

Changes made on NWCAA Dynasty's **Membership** page (schools moved, added or
taken out, new conferences, colors) carry into a new dynasty here, and into
one whose first season hasn't started yet. After that, realign on the hub's
Realignment page and apply it on this app's Offseason page.

## Ratings

Every team has three ratings from 40 to 99: **ATT** (attack), **MID**
(counterattack, swimming and the man-up game) and **DEF** (defense and
goalkeeping). **OVR = 40% ATT + 30% MID + 30% DEF.** Every rating is an
estimate of the program's usual level: UCLA and Stanford 93, USC 91,
California 90, Hawaii 85, UC Irvine 84 … Villanova 48 and Minnesota Duluth
44 (neither has a varsity program in real life, so they start new). Pools and
coaches are filled in where known; 13 coaching jobs and 6 pools start open
(set them on the Coaches page and each team page).

## Games

- **Four 8-minute quarters**, played minute by minute from the ratings.
  Teams average about 10 goals, 26 shots and 8 exclusions drawn a game.
- **A game level after four quarters**, regular season or postseason, plays
  **two 3-minute overtime periods in full**, then a **shootout** (five
  penalty shots each, then one each until a team leads). The shootout winner
  gets the win: there are no ties.
- **Box scores** show goals by period (Q1–Q4, OT, 2OT), goals, shootout
  goals (SO), shots (Sh) and exclusions (EX).
- **Entering a score:** goals for each quarter; for a level game, add both
  overtimes, then the shootout. Shots and exclusions left blank are
  estimated from the goals.

## The season

Week 1 is the week of the last Monday in January. Two games a week (Friday
and Sunday), conference play as a round robin (home and away for six or
fewer), then conference tournaments (top 4), and the national tournament:
12 teams in four regions of three at the top seed's pool, then the finals at
Avery Aquatic Center (Stanford). The rest (polls, recruiting, the coaching
carousel, realignment, custom conference brackets from NWCAA Dynasty) works
as in the other NWCAA apps.
