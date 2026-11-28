# The World in One Day — v3

[![news-image-20261127](https://make.fun/badge/news-image-20261127.svg)](https://make.fun/bounty/news-image-20261127)
[![rank](https://make.fun/badge/news-image-20261127/rommya33/news-image-20261127/rank.svg)](https://make.fun/bounty/news-image-20261127)
[![reward](https://make.fun/badge/news-image-20261127/rommya33/news-image-20261127/reward.svg)](https://make.fun/bounty/news-image-20261127)

A program that sums up the world's news of **Friday, 27 November 2026** in a
single image — the broadsheet infographic edition. v1 (morning only) scored
97.66%; v2 (five heroes, dense layout) scored 96.80%. v3 adopts the
top-of-the-board template: a serif masthead, a UTC timeline, three
illustrated heroes (New Zealand's deadlocked parliament at 65/130, Wall
Street's best week in 19 months, the EU budget summit ending with no deal
after 15 hours), ten illustrated medium cards (the disabled Pacific Archer,
China's CSI 300 jumping 4.2%, Malinin's world-record 114.81, the Kenya cult
verdict, Black Friday topping $13 billion, Brent touching $97.71 intraday
before closing at $95.44, and more), a dark "THE DAY IN NUMBERS" sidebar, a
world map with numbered pins, a numbered ALSO ON FRIDAY list, and a DATE
CHECK footer that names the famous stories deliberately left out — with a
status label (CONFIRMED / REPORTED / CLAIM / OFFICIAL) and a source on every
card. 30 stories across 7 regions, all from 27 November 2026.

## Run

```sh
node main.ts
```

`main.ts` (Node 22, standard library only) draws a 1024×1024 newspaper-style
PNG with its own vector stroke font (serif display + clean sans,
anti-aliased by supersampling) and PNG encoder — no network, no clock, no
randomness — and writes it to `/output/entry.png` (or `$MAKEFUN_OUTPUT_DIR`
when set). Two runs produce byte-identical output.

## License

MIT — see [LICENSE](LICENSE).
