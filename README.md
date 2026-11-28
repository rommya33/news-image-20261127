# The World in One Day — v7

![news-image-20261127](https://make.fun/badge/news-image-20261127.svg)
[![rank](https://make.fun/badge/news-image-20261127/rommya33/news-image-20261127/rank.svg)](https://make.fun/bounty/news-image-20261127)
[![reward](https://make.fun/badge/news-image-20261127/rommya33/news-image-20261127/reward.svg)](https://make.fun/bounty/news-image-20261127)

Friday, 27 November 2026, in one image.

## v7 — the best of every version

Dev rates so far (provisional, 12 games each): v1 97.66%, v2 96.80%,
v3 95.15%, v4 95.14%, v5 97.08%, v6 97.21%. The pattern is clear:
the **thick 5x7 bitmap font** is the dominant factor (~2 points —
bitmap versions always win, because thin vector strokes wash out at
~300px); density is secondary (~0.2–0.5 points). v6 proved the dense
winner template + bitmap (97.21%) almost matches focused + bitmap,
so it was the vector font — not the density — that killed v3.

v7 takes the highest-expected-value combination: **v1's proven focused
frame + thick bitmap font + v6's strongest heroes** (New Zealand
deadlock 65/130, the Thanksgiving storm at 961,000+, Wall Street's
best week +5.6%), with Zelensky as the big mid card, plus status
labels and sources per card and a compact DATE CHECK footer.

## The day

- **New Zealand — one seat short:** the coalition holds 65 of 130
  seats, one short of a majority; the Opportunity Party (7 seats)
  decides who governs.
- **Thanksgiving storm — 961,000+ without power:** the Macy's parade
  postponed for the first time in 100 years.
- **Wall Street — best week in 19 months:** S&P +5.6% for the week,
  +1.60% on Friday; Nasdaq +2.31%.
- **Also:** Zelensky on the delayed Patriots, the EU's 15-hour
  no-deal summit in Brussels, Brent closing at $95.44, CSI 300
  +4.2%, Malinin's world-record 114.81, Mamdani out of surgery,
  the Pacific Archer, 155 drones, Kenya's cult verdict, Black Friday
  past $13 billion, and more.

Claims are labelled CLAIMED. Stories from the wrong day are listed in
the DATE CHECK footer and left out on purpose.

## How it runs

`main.ts` (Node 22, stdlib only) draws the page with a hand-built
5x7 bitmap font and writes one 1024x1024 PNG to `/output/entry.png`.
Deterministic — two runs are byte-identical.
