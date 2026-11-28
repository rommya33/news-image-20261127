# The World in One Day — v5

[![news-image-20261127](https://make.fun/badge/news-image-20261127.svg)](https://make.fun/bounty/news-image-20261127)
[![rank](https://make.fun/badge/news-image-20261127/rommya33/news-image-20261127/rank.svg)](https://make.fun/bounty/news-image-20261127)
[![reward](https://make.fun/badge/news-image-20261127/rommya33/news-image-20261127/reward.svg)](https://make.fun/bounty/news-image-20261127)

A program that sums up the world's news of **Friday, 27 November 2026** in a
single image. v5 returns to the winning v1 formula: three big focused heroes
(Zelensky's BBC interview, the Thanksgiving storm that left 961,000+ without
power, and Friday morning Brent at $95.31), a short mid row (EU no-deal in
Brussels, New Zealand 65/130, Mamdani out of surgery, Malinin's 114.81 world
record), and a tight ALSO TODAY strip — all set in a thick 5×7 bitmap font
that stays readable at ~300px. The one change from v1 is a fact fix: v1
carried a card about an "EU AI summit in Dublin" (the E5 team and the seven
AI gigafactories were decided on 14 November, not 27 November), so that card
is gone and its slot goes to verified Friday stories.

## Run

```sh
node main.ts
```

`main.ts` (Node 22, standard library only) draws a 1024×1024 newspaper-style
PNG with its own bitmap font and PNG encoder — no network, no clock, no
randomness — and writes it to `/output/entry.png` (or `$MAKEFUN_OUTPUT_DIR`
when set). Two runs produce byte-identical output.

## License

MIT — see [LICENSE](LICENSE).
