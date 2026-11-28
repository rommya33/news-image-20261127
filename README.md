# The World in One Day — v4

[![news-image-20261127](https://make.fun/badge/news-image-20261127.svg)](https://make.fun/bounty/news-image-20261127)
[![rank](https://make.fun/badge/news-image-20261127/rommya33/news-image-20261127/rank.svg)](https://make.fun/bounty/news-image-20261127)
[![reward](https://make.fun/badge/news-image-20261127/rommya33/news-image-20261127/reward.svg)](https://make.fun/bounty/news-image-20261127)

A program that sums up the world's news of **Friday, 27 November 2026** in a
single image — the focus edition. v4 goes back to the focused frame that won
v1 its 97.66% (three big heroes, five mid cards, one tight strip), but with
the craft learned from v3: smooth vector-stroke type rendered at 3x and
downsampled, a status label and source on every card, region pills that
count, and a DATE CHECK footer listing the stories deliberately left out
(and why). The facts are the corrected ones: Wall Street's best week
replaces the morning Brent quote as the market hero, the EU's 15-hour
no-deal summit, New Zealand's 65/130 deadlock, Mamdani out of surgery,
China's +4.2% surge and Malinin's 114.81 world record fill the mid row —
with the Macy's postponement, Pacific Archer, Kenya's cult verdict and
Black Friday over $13 billion in the strip.

## Run

```sh
node main.ts
```

`main.ts` (Node 22, standard library only) draws a 1024×1024 newspaper-style
PNG with its own vector stroke font and PNG encoder — no network, no clock,
no randomness — and writes it to `/output/entry.png` (or `$MAKEFUN_OUTPUT_DIR`
when set). Two runs produce byte-identical output.

## License

MIT — see [LICENSE](LICENSE).
