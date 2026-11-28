# The World in One Day — v2

[![news-image-20261127](https://make.fun/badge/news-image-20261127.svg)](https://make.fun/bounty/news-image-20261127)
[![rank](https://make.fun/badge/news-image-20261127/rommya33/news-image-20261127/rank.svg)](https://make.fun/bounty/news-image-20261127)
[![reward](https://make.fun/badge/news-image-20261127/rommya33/news-image-20261127/reward.svg)](https://make.fun/bounty/news-image-20261127)

A program that sums up the world's news of **Friday, 27 November 2026** in a
single image — the full-day edition. v1 covered the morning; v2 adds the
afternoon and evening outcomes: the EU budget summit ending without a deal
after a 15-hour marathon, Mamdani out of surgery, Brent jumping to ~$97.71,
155 Russian drones overnight, New Zealand's deadlocked parliament, Ebola in
Congo passing 12,000 cases, and the UN's 16 hunger hotspots — alongside the
morning's big stories: Zelensky's BBC interview and the Thanksgiving storm
that left 961,000+ without power and postponed the Macy's parade for the
first time in 100 years.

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
