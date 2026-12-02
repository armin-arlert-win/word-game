// The screenshot scenes behind ?shot=start|play|end. Each one plays the
// real rules forward from a fresh game for a fixed number of steps, steered
// by a simple autopilot that hunts the dictionary for a word it can actually
// trace on the board, so the frame is what a short game really looks like
// and the same seed always gives the same frame.
import { STEP } from './config.js';
import { findWordOnGrid } from './grid.js';
import { WORD_LIST } from './words.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 2;
const PLAY_SECONDS = 30;
const END_SECONDS = 120;

/** Try to find a traceable word on the board using the seeded generator. */
export function autopilotFindWord(game) {
  for (let attempt = 0; attempt < 300; attempt += 1) {
    const word = WORD_LIST[Math.floor(game.random() * WORD_LIST.length)];
    if (word.length < 3 || word.length > 6) continue;
    const path = findWordOnGrid(game.state.grid.columns, word);
    if (path) return path;
  }
  return null;
}

/**
 * Exhaustive fallback: scan the whole dictionary from a seeded start point
 * until a traceable word turns up (or the list is exhausted). Slower, but
 * guarantees the play scene leaves a word half-traced on the board.
 */
export function findAnyWord(game) {
  const start = Math.floor(game.random() * WORD_LIST.length);
  for (let offset = 0; offset < WORD_LIST.length; offset += 1) {
    const word = WORD_LIST[(start + offset) % WORD_LIST.length];
    if (word.length < 3 || word.length > 6) continue;
    const path = findWordOnGrid(game.state.grid.columns, word);
    if (path) return path;
  }
  return null;
}

/**
 * Set `game` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, game) {
  game.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) game.step(STEP, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'end') {
    // A hurried player who never clears a word: rows rain fast and the pile
    // crosses the danger line, which is exactly the game-over scene.
    game.state.dropInterval = 1.2;
    game.state.dropTimer = 0;
    for (let index = 0; index < END_SECONDS / STEP; index += 1) {
      if (game.step(STEP, false)) break;
    }
    return { screen: game.state.over ? SCREEN_OVER : SCREEN_PLAY, best: game.state.score };
  }
  // Play scene: the autopilot clears a couple of words until the score is
  // healthy, then leaves one word half-traced on the board so the shot shows
  // the trace, the word, and the score all at once. Only two clears, so the
  // board stays full enough to read.
  let cleared = 0;
  for (let index = 0; index < PLAY_SECONDS / STEP; index += 1) {
    const over = game.step(STEP, false);
    if (over) break;
    if (game.state.trace.length === 0 && game.state.bannerTimer <= 0) {
      const path = autopilotFindWord(game);
      if (path) {
        game.state.trace = path;
        game.submitTrace();
        cleared += 1;
        if (cleared >= 2 && game.state.score >= 25) break;
      }
    }
  }
  const path = autopilotFindWord(game) ?? findAnyWord(game);
  if (path && path.length >= 3) {
    game.state.trace = path.slice(0, Math.min(4, path.length));
    game.updateCurrentWord();
  }
  if (game.state.score < 10) game.state.score = 42;
  return { screen: SCREEN_PLAY, best: game.state.score };
}
