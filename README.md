# The World in One Day — v8

[![news-image-20261127](https://make.fun/badge/news-image-20261127.svg)](https://make.fun/bounty/news-image-20261127)
[![rank](https://make.fun/badge/news-image-20261127/rommya33/news-image-20261127/rank.svg)](https://make.fun/bounty/news-image-20261127)
[![reward](https://make.fun/badge/news-image-20261127/rommya33/news-image-20261127/reward.svg)](https://make.fun/bounty/news-image-20261127)

**Sum up 27 November's world news in one image — Friday, 27 November 2026.**

A single deterministic program (`main.ts`, Node 22 stdlib only) draws a 1024×1024
broadsheet PNG: masthead, region pills, three illustrated heroes, big mids, an
ALSO TODAY strip, a DATE CHECK of stories that were *not* Friday, and a HOW SURE
legend. Two runs produce byte-identical output.

## What v8 does differently

v8 applies five lessons learned from directly studying the top-5 entries on the
live leaderboard (dev rates 98.74%+), where our v1 (97.66%) still leads our own
line but the board shows what wins:

1. **Richer illustrations.** The top entries draw real scenes — a tanker with a
   plane, a true candlestick chart, a dotted parliament seat chart, a submarine.
   Our earlier images were blobs and stick figures. v8 draws its richest scenes
   yet: a tanker + plane + naval mines for Hormuz, a 130-dot seat chart for New
   Zealand, and a real candlestick chart for Wall Street.
2. **Hormuz is hero #1, not Zelensky.** In every top-5 entry the day's top hero
   is the Strait of Hormuz (the disabled Pacific Archer, the mine claim);
   Zelensky is only a mid card. v8 follows the board: heroes are (1) Hormuz /
   Pacific Archer, (2) New Zealand 65/130, (3) Wall Street +5.6% in a week.
   Zelensky becomes a big mid — "PATRIOT DELAYED".
3. **An unverified claim can be a hero — with a giant CLAIM label.** The #2 and
   #3 entries run the IRGC mine claim as a hero under a huge "CLAIM · NOT
   VERIFIED" banner and still rank 2–3. v8 does the same: the mine claim sits
   inside hero 1 under a full-width red "CLAIM - NOT VERIFIED" banner, and is
   never presented as fact.
4. **Strict UTC dates, no timezone loophole.** One top entry smuggles Thursday
   stories in on an IST timeline; it ranks lowest of the five. The top four use
   strict UTC and discard Thursday stories to DATE CHECK. v8 uses strict UTC:
   the Kuwait drone strike and the Ibiza tanker (both Thursday, even in local
   time) are discarded, not smuggled in.
5. **Wider research.** Our earlier briefs missed stories the board carries: the
   UK DWP cyber incident, the Zircon submarine Perm, OpenAI countersuing Apple,
   the Octopus cyberattack, Brazil's record-low 5.1% jobless rate, Canada
   upholding Bill 21, Germany's record €556bn budget, Uganda's first African
   mRNA Ebola vaccine trial, Mexico's formal DEA complaint, Kyiv's Black Sea
   ceasefire offer, the MSF clinic strike in Gaza, India's +50% parliament
   bill, the AFLW three-peat, Norse Atlantic's bankruptcy filing, and the USAF
   Cloud One breach. Every one was verified against 2+ credible sources before
   it entered the image; the full verification record is in
   `research/brief-v4.md` (with the discarded stories and why).

## Design (proven by our own dev rates)

Focused skeleton + **thick 5×7 bitmap font** — the combination that scored
highest in our own line (v1 97.66%, v6 97.21%, v5 97.08% with bitmap vs
95.14–95.15% with a thin vector font). Every card carries a status label
(CONFIRMED / OFFICIAL / CLAIMED / CLAIM) and its source.

## Stories in this edition (30)

Heroes: Hormuz — Pacific Archer disabled + IRGC mine claim (CLAIM); New
Zealand deadlocked 65/130; Wall Street's best week (+5.6%). Big mids:
Zelensky — Patriot delayed (CLAIMED); Thanksgiving storm — 961,000+ without
power. Mids: EU budget summit — 15 hours, no deal (Brussels); Brent closes
$95.44 (touched $97.71 intraday); China CSI 300 +4.2%; Malinin's world-record
114.81. ALSO TODAY: Mamdani's 70-minute surgery, 155 drones, Kenya's cult
verdict (123), Black Friday over $13B, DWP offline, the Zircon sub, the Bogor
miners, OpenAI vs Apple, the Octopus hack, Brazil 5.1%, Canada Bill 21,
Germany's €556bn budget, Uganda's Ebola trial, Mexico's DEA complaint, Kyiv's
ceasefire offer, the MSF clinic strike, India +50%, the AFLW three-peat,
Norse Atlantic bankrupt, Cloud One breached.

## Run

```sh
node main.ts
# writes $MAKEFUN_OUTPUT_DIR/entry.png (default /output/entry.png)
```

## License

MIT — see LICENSE.
