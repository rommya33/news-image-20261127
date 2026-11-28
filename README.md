# The World in One Day — v6

[![news-image-20261127](https://make.fun/badge/news-image-20261127.svg)](https://make.fun/bounty/news-image-20261127)
[![rank](https://make.fun/badge/news-image-20261127/rommya33/news-image-20261127/rank.svg)](https://make.fun/bounty/news-image-20261127)
[![reward](https://make.fun/badge/news-image-20261127/rommya33/news-image-20261127/reward.svg)](https://make.fun/bounty/news-image-20261127)

A one-page broadsheet summing up Friday, 27 November 2026 in a single image.

## v6 — the untested cell: dense winner template + thick bitmap font

Dev rates so far (provisional, 12 games each): v1 97.66% (12-0-0, focused + thick bitmap font) — current final. v2 96.80% (focused + bitmap). v3 95.15% (dense winner template + thin vector font). v4 95.14% (focused + thin vector). v5 97.08% (11-0-1, focused + bitmap).

Pattern: bitmap always beats vector in our hands. But one cell was never tested: the DENSE winner template with a THICK bitmap font. v3 may have failed because of its thin vector font (washing out at ~300px), not because of its density. v6 tests exactly that: the top-board template — 30 stories, region pills, UTC timeline, 3 illustrated heroes, 10 medium cards, THE DAY IN NUMBERS sidebar, world map with numbered pins, ALSO ON FRIDAY list, DATE CHECK footer, HOW SURE legend — all drawn in the thick 5x7 bitmap font that won for v1 and v5.

Stories: New Zealand deadlocked 65/130, Wall Street's best week in 19 months (+5.6%), EU budget summit ends with no deal after 15 hours (€1.78T), Pacific Archer disabled, CSI 300 +4.2%, Zelensky's BBC interview, the Thanksgiving storm (961,000+ without power), Mamdani out of surgery in 70 minutes, Malinin's world record 114.81, Kenya cult verdict (123), Black Friday over $13B, Brent closing at $95.44, 155 drones overnight — plus 17 more in ALSO ON FRIDAY.

Date discipline: Brent $97.71 was intraday only (close $95.44); the E5 peace team and AI gigafactories were decided 14 Nov, not 27 Nov; the budget summit was in Brussels; Ebola 12,021 is Thursday 26 Nov data; Trump inviting Putin to G20 and Kim expanding his arsenal were Thursday 26 Nov. The DATE CHECK footer lists the famous stories deliberately left out, with their dates.

## Build

Node 22, stdlib only. `node main.ts` writes a deterministic 1024×1024 PNG to `$MAKEFUN_OUTPUT_DIR` (default `/output`).
