# Word Cascade — Falling Boggle

[![Competition](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/armin-arlert-win/word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/armin-arlert-win/word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Boggle that falls. An 8×8 board of letters rains new rows from the top while
you trace real words through touching letters — drag across neighbours,
submit with Enter, and watch the cleared letters vanish as the rest fall.
Let the pile cross the danger line and the game is over.

## How to play

- **Trace a word:** drag the mouse across touching letters (including
  diagonally). Minimum 3 letters.
- **Submit:** press Enter or click SUBMIT. **Cancel:** Esc or CLEAR.
  **Pause:** P. Backspace removes the last letter of your trace.
- **Scoring:** letter values like Scrabble (J/Q/X/Z pay 8–10), a length
  bonus (+25% per letter past 3), and a combo multiplier for word streaks.
- **Pressure:** a new row falls every few seconds, faster as your level
  rises. Clear words to make room — if any column grows past 8 letters and
  crosses the danger line, it is game over.
- **Goal:** the highest score, the longest word, and the longest streak.
- **Replayability:** every game deals a fresh seeded cascade of letters, so
  no two boards play the same.

## Play it

Serve `game/` locally (no build step, no network needed):

```sh
node serve.ts
# open http://localhost:8080
```

`main.ts` hands the entry in: it copies `game/` and `screenshots/` to
`/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json`.

## Source map

- `game/index.html` — canvas + status line, loads `src/main.js`
- `game/src/main.js` — boot, loop, screens, trace and submit wiring
- `game/src/config.js` — tuning, palette, board geometry
- `game/src/words.js` — the dictionary (~2,500 common English words, 3–8 letters)
- `game/src/letters.js` — letter values and the weighted letter bag
- `game/src/grid.js` — columns, gravity, row drops, word finding
- `game/src/scoring.js` — word score, length bonus, combo multiplier, levels
- `game/src/input.js` — mouse tracing and keyboard
- `game/src/render.js` — board, trace path, HUD, panels, game over
- `game/src/shots.js` — staged screenshot scenes with a deterministic autopilot
- `game/src/random.js` — seeded RNG (mulberry32)
- `main.ts` — hand-in program (copies game + screenshots, writes dossier)
- `serve.ts` — local static server for development

Built for [make.fun](https://make.fun) — Build a Word Game People Want to Play.
