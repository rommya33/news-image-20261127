# The World in One Day — v9

[![News Image](https://make.fun/badge/news-image-20261127.svg)](https://make.fun/bounty/news-image-20261127)
[![Rank](https://make.fun/badge/news-image-20261127/rommya33/news-image-20261127/rank.svg)](https://make.fun/bounty/news-image-20261127)
[![Reward](https://make.fun/badge/news-image-20261127/rommya33/news-image-20261127/reward.svg)](https://make.fun/bounty/news-image-20261127)

A single 1024×1024 image that sums up **Friday, 27 November 2026** — the
world's news in one day, in one broadsheet.

## What v9 does

- **41 stories, 6 regions** — up from 30 in v8, matching the top of the
  leaderboard (37–42 stories). New verified Friday stories: England's T20I
  win over Australia, India's 6–2 women's hockey semi-final, Antonelli
  topping Qatar GP practice, the unconfirmed Nvidia AI-server halt in
  Singapore, ASE's packaging outlook, and Rocket Lab's 101st launch.
- **Richer illustrations** — every card is drawn, not just labelled: a
  container tanker under a plane and a spiked mine off Hormuz, a 130-dot
  parliament seat chart for New Zealand, a real candlestick chart for Wall
  Street, a blue-and-yellow shield with a trident for Zelensky, a storm
  cloud with lightning and a leaning power pole, the EU's circle of stars,
  an oil barrel with a falling arrow, a rising CSI line chart, a skater,
  and a rocket with a "101" badge.
- **Top-board lessons applied** — the Hormuz mine claim is the hero, but
  only as a claim, with a giant red **CLAIM — NOT VERIFIED** banner; the
  Pacific Archer is the confirmed story beside it. New Zealand's 65–130
  deadlock and Wall Street's best week in over a year are the other two
  heroes. Zelensky stays a big mid card ("PATRIOT DELAYED", claimed).
  Brent is the Friday close, $95.44 — it touched $97.71 intraday, never
  the close.
- **Thick 5×7 bitmap font** — proven across our entries to stay legible at
  ~300 px, where a thin vector font washes out.
- **Strict UTC** — every story is Friday 27 November 2026 in UTC. The
  "DATE CHECK" footer lists the famous stories we deliberately left out
  and the day they actually happened (Kuwait strike Thursday, Ibiza tanker
  25–26 Nov, AI gigafactories 14 Nov, and more). Every card carries a
  status label (CONFIRMED / OFFICIAL / REPORTED / CLAIM) and its source,
  and the "HOW SURE" legend explains what each label means.

## How to run

```sh
node main.ts
```

`main.ts` (Node 22, standard library only) writes one image to
`$MAKEFUN_OUTPUT_DIR/entry.png` (or `/output/entry.png`). It is fully
deterministic: two runs produce byte-identical output, with no network,
clock, or randomness.
