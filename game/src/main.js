// Boot and the one loop: input is read every frame, the game advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between four screens: title, play, paused and game over. The game itself
// lives in the `game` object below: a grid of letter columns, a drop timer
// that rains new rows, a trace the player draws across touching letters,
// and scoring with length bonuses and combo streaks.
//
// ?seed=N fixes the letter cascade. ?shot=start|play|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, DROP, FIELD, LEVEL, STEP, WORD } from './config.js';
import { createRandom } from './random.js';
import { createGrid, isAdjacent, isLegalPath, pathWord } from './grid.js';
import { isValidWord } from './words.js';
import { levelForScore, scoreWord } from './scoring.js';
import { ACTION_BACK, ACTION_CANCEL, ACTION_CONFIRM, ACTION_PAUSE, ACTION_SUBMIT, createInput } from './input.js';
import { CLEAR_BUTTON, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SUBMIT_BUTTON, createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;
/** Seconds a big feedback banner stays on screen. */
const BANNER_SECONDS = 1.6;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');

/** One whole game: grid, timers, score, trace and feedback. */
function createGame(random) {
  const game = {
    random,
    state: null,
    reset() {
      this.state = {
        grid: createGrid(this.random),
        score: 0,
        level: 1,
        combo: 0,
        wordsCleared: 0,
        longestWord: '',
        trace: [],
        currentWord: '',
        feedback: '',
        feedbackKind: 'good',
        banner: '',
        bannerKind: 'good',
        bannerTimer: 0,
        dropInterval: DROP.firstSeconds,
        dropTimer: 0,
        elapsed: 0,
        over: false,
      };
    },
    updateCurrentWord() {
      const s = this.state;
      s.currentWord = s.trace.length === 0 ? '' : pathWord(s.grid.columns, s.trace);
    },
    showBanner(text, kind) {
      const s = this.state;
      s.banner = text;
      s.bannerKind = kind;
      s.bannerTimer = BANNER_SECONDS;
      s.feedback = text;
      s.feedbackKind = kind;
    },
    /** Submit the current trace as a word; returns true when it scored. */
    submitTrace() {
      const s = this.state;
      if (s.trace.length === 0) return false;
      const word = pathWord(s.grid.columns, s.trace);
      if (s.trace.length < WORD.minLength || !isLegalPath(s.trace)) {
        s.combo = 0;
        this.showBanner('TOO SHORT — min 3 letters', 'bad');
        s.trace = [];
        s.currentWord = '';
        return false;
      }
      if (!isValidWord(word)) {
        s.combo = 0;
        this.showBanner(`"${word}" IS NOT A WORD`, 'bad');
        s.trace = [];
        s.currentWord = '';
        return false;
      }
      const points = scoreWord(word, s.combo + 1);
      s.combo += 1;
      s.score += points;
      s.wordsCleared += 1;
      if (word.length > s.longestWord.length) s.longestWord = word;
      s.level = levelForScore(s.score, LEVEL.points, LEVEL.max);
      s.dropInterval = Math.max(DROP.minSeconds, DROP.firstSeconds - DROP.perLevel * (s.level - 1));
      s.grid.clearPath(s.trace);
      s.trace = [];
      s.currentWord = '';
      this.showBanner(`+${points}  ${word}`, 'good');
      return true;
    },
    /** Advance the game by one fixed step; returns true when the game ends. */
    step(dt, attract) {
      const s = this.state;
      if (s.over) return true;
      if (s.bannerTimer > 0) {
        s.bannerTimer -= dt;
        if (s.bannerTimer <= 0) s.banner = '';
      }
      if (attract) return false;
      s.elapsed += dt;
      s.dropTimer += dt;
      if (s.dropTimer >= s.dropInterval) {
        s.dropTimer = 0;
        if (s.grid.addRow()) {
          s.over = true;
          return true;
        }
      }
      return false;
    },
  };
  game.reset();
  return game;
}

const game = createGame(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score lasts one visit.
  }
}

function runShot(name) {
  const scene = stageShot(name, game);
  let painted = 0;
  function paint() {
    renderer.draw(game.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    game.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing Word Cascade. Trace words before the pile crosses the danger line.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (game.state.score > best) {
      best = game.state.score;
      saveBest(best);
    }
    announce(`Game over. Score ${game.state.score}. Best ${best}. Longest word ${game.state.longestWord || 'none'}. Press Enter to play again.`);
  }

  function traceStart(cell) {
    if (screen !== SCREEN_PLAY) return;
    game.state.trace = [cell];
    game.updateCurrentWord();
  }

  function traceMove(cell) {
    if (screen !== SCREEN_PLAY) return;
    const trace = game.state.trace;
    if (trace.length === 0) {
      trace.push(cell);
    } else {
      const lastCell = trace[trace.length - 1];
      if (lastCell.col === cell.col && lastCell.row === cell.row) return;
      if (trace.length >= 2) {
        const before = trace[trace.length - 2];
        if (before.col === cell.col && before.row === cell.row) {
          trace.pop();
          game.updateCurrentWord();
          return;
        }
      }
      if (!isAdjacent(lastCell, cell)) return;
      if (trace.some((c) => c.col === cell.col && c.row === cell.row)) return;
      trace.push(cell);
    }
    game.updateCurrentWord();
  }

  function canvasClick(clientX, clientY) {
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      startGame();
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    // Buttons live in playfield coordinates; map the click the same way.
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const offsetX = (rect.width - FIELD.width * scale) / 2;
    const offsetY = (rect.height - FIELD.height * scale) / 2;
    const x = (clientX - rect.left - offsetX) / scale;
    const y = (clientY - rect.top - offsetY) / scale;
    if (x >= SUBMIT_BUTTON.x && x <= SUBMIT_BUTTON.x + SUBMIT_BUTTON.width
      && y >= SUBMIT_BUTTON.y && y <= SUBMIT_BUTTON.y + SUBMIT_BUTTON.height) {
      if (game.submitTrace()) announce(`Cleared a word. Score ${game.state.score}.`);
    } else if (x >= CLEAR_BUTTON.x && x <= CLEAR_BUTTON.x + CLEAR_BUTTON.width
      && y >= CLEAR_BUTTON.y && y <= CLEAR_BUTTON.y + CLEAR_BUTTON.height) {
      game.state.trace = [];
      game.updateCurrentWord();
    }
  }

  const input = createInput(canvas, {
    onTraceStart: traceStart,
    onTraceMove: traceMove,
    onTraceEnd: () => {},
    onCanvasClick: canvasClick,
  });

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_BACK && screen === SCREEN_PLAY && game.state.trace.length > 0) {
      game.state.trace.pop();
      game.updateCurrentWord();
    }
    if (actions & ACTION_SUBMIT && screen === SCREEN_PLAY) {
      if (game.submitTrace()) announce(`Cleared a word. Score ${game.state.score}.`);
    }
    if (actions & ACTION_CANCEL && screen === SCREEN_PLAY) {
      game.state.trace = [];
      game.updateCurrentWord();
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE) {
      while (accumulator >= STEP) {
        game.step(STEP, true);
        accumulator -= STEP;
      }
    } else if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        if (game.step(STEP, false)) endGame();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(game.state, screen, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Word Cascade. Press Enter or click to start. Trace words through touching letters.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
