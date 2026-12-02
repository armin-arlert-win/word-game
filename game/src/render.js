// Drawing only: the game state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred. The board sits
// on the left, the score panel on the right; the title, pause and game-over
// screens are panels over the board. Feedback for a submitted word is drawn
// big across the board so it reads at a glance in a screenshot.
import { FIELD, FONT, GRID, PALETTE, WORD } from './config.js';
import { letterValue } from './letters.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Right-hand panel and the two buttons drawn inside it. */
export const PANEL = { x: 640, y: 96, width: 560, height: 560 };
export const SUBMIT_BUTTON = { x: 680, y: 500, width: 220, height: 56 };
export const CLEAR_BUTTON = { x: 920, y: 500, width: 220, height: 56 };

/** Pixel centre of a grid cell, in playfield coordinates. */
export function cellCentre(col, row) {
  return {
    x: GRID.x + col * GRID.cell + GRID.cell / 2,
    y: GRID.y + (GRID.maxRows - 1 - row) * GRID.cell + GRID.cell / 2,
  };
}

/** Pixel rectangle of a grid cell, in playfield coordinates. */
export function cellRect(col, row) {
  return {
    x: GRID.x + col * GRID.cell + 3,
    y: GRID.y + (GRID.maxRows - 1 - row) * GRID.cell + 3,
    width: GRID.cell - 6,
    height: GRID.cell - 6,
  };
}

function roundRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, baseline) {
    if (!fonts.has(size)) fonts.set(size, `bold ${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align ?? 'left';
    context.textBaseline = baseline ?? 'alphabetic';
    context.fillText(value, x, y);
  }

  function plainText(value, x, y, size, color, align, baseline) {
    if (!fonts.has(`p${size}`)) fonts.set(`p${size}`, `${size}px ${FONT}`);
    context.font = fonts.get(`p${size}`);
    context.fillStyle = color;
    context.textAlign = align ?? 'left';
    context.textBaseline = baseline ?? 'alphabetic';
    context.fillText(value, x, y);
  }

  function drawBoard(state) {
    // Board slab and the danger line at its top edge.
    context.fillStyle = PALETTE.board;
    roundRect(context, GRID.x - 14, GRID.y - 14, GRID.cols * GRID.cell + 28, GRID.maxRows * GRID.cell + 28, 14);
    context.fill();
    context.strokeStyle = PALETTE.boardEdge;
    context.lineWidth = 2;
    context.stroke();
    const tallest = state.grid.height();
    context.fillStyle = tallest >= GRID.maxRows - 1 ? PALETTE.danger : PALETTE.dangerSoft;
    context.fillRect(GRID.x - 14, GRID.y - 26, GRID.cols * GRID.cell + 28, 8);
    plainText('DANGER LINE — do not let the letters cross it', GRID.x, GRID.y - 34, 15, tallest >= GRID.maxRows - 1 ? PALETTE.red : PALETTE.muted, 'left', 'alphabetic');

    // Empty cell slots, then the letter tiles.
    for (let col = 0; col < GRID.cols; col += 1) {
      for (let row = 0; row < GRID.maxRows; row += 1) {
        const rect = cellRect(col, row);
        context.fillStyle = PALETTE.cell;
        roundRect(context, rect.x, rect.y, rect.width, rect.height, 8);
        context.fill();
      }
    }
    const traceSet = new Set((state.trace ?? []).map((cell) => `${cell.col},${cell.row}`));
    for (let col = 0; col < GRID.cols; col += 1) {
      const column = state.grid.columns[col];
      for (let row = 0; row < column.length; row += 1) {
        const rect = cellRect(col, row);
        const inTrace = traceSet.has(`${col},${row}`);
        context.fillStyle = inTrace ? PALETTE.cellTrace : PALETTE.tile;
        roundRect(context, rect.x, rect.y, rect.width, rect.height, 8);
        context.fill();
        const centre = cellCentre(col, row);
        text(column[row], centre.x, centre.y + 2, 30, inTrace ? '#241a4d' : PALETTE.tileText, 'center', 'middle');
        plainText(String(letterValue(column[row])), rect.x + rect.width - 7, rect.y + rect.height - 6, 12, inTrace ? '#5a4a00' : '#7a6fb0', 'right', 'alphabetic');
      }
    }

    // The trace path, drawn over the tiles.
    const trace = state.trace ?? [];
    if (trace.length > 0) {
      context.strokeStyle = PALETTE.traceLine;
      context.lineWidth = 6;
      context.lineJoin = 'round';
      context.lineCap = 'round';
      context.beginPath();
      trace.forEach((cell, index) => {
        const centre = cellCentre(cell.col, cell.row);
        if (index === 0) context.moveTo(centre.x, centre.y);
        else context.lineTo(centre.x, centre.y);
      });
      context.stroke();
      const first = cellCentre(trace[0].col, trace[0].row);
      context.fillStyle = PALETTE.traceLine;
      context.beginPath();
      context.arc(first.x, first.y, 8, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawSidePanel(state, best) {
    const p = PANEL;
    context.fillStyle = PALETTE.panel;
    roundRect(context, p.x, p.y, p.width, p.height, 16);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.stroke();

    text('SCORE', p.x + 28, p.y + 40, 18, PALETTE.muted, 'left');
    text(String(state.score), p.x + 28, p.y + 84, 46, PALETTE.text, 'left');
    text('BEST', p.x + 300, p.y + 40, 18, PALETTE.muted, 'left');
    text(String(Math.max(best, state.score)), p.x + 300, p.y + 84, 46, PALETTE.gold, 'left');

    plainText(`LEVEL ${state.level}   •   COMBO x${state.combo}   •   WORDS ${state.wordsCleared}`, p.x + 28, p.y + 118, 20, PALETTE.text, 'left');
    plainText(`Longest word: ${state.longestWord || '—'}`, p.x + 28, p.y + 148, 20, PALETTE.muted, 'left');

    // Next-row timer bar.
    plainText('NEXT ROW FALLS IN', p.x + 28, p.y + 186, 16, PALETTE.muted, 'left');
    const barWidth = p.width - 56;
    context.fillStyle = PALETTE.cell;
    roundRect(context, p.x + 28, p.y + 196, barWidth, 14, 7);
    context.fill();
    const fraction = Math.max(0, Math.min(1, 1 - state.dropTimer / state.dropInterval));
    context.fillStyle = fraction > 0.75 ? PALETTE.danger : PALETTE.gold;
    if (fraction > 0) {
      roundRect(context, p.x + 28, p.y + 196, barWidth * fraction, 14, 7);
      context.fill();
    }

    // The word currently being traced.
    plainText('YOUR WORD', p.x + 28, p.y + 258, 16, PALETTE.muted, 'left');
    const word = state.currentWord || '';
    text(word === '' ? 'trace letters on the board…' : word, p.x + 28, p.y + 306, 40, word === '' ? PALETTE.muted : PALETTE.gold, 'left');
    const hint = word.length > 0
      ? (word.length < WORD.minLength ? `need ${WORD.minLength - word.length} more letter${WORD.minLength - word.length === 1 ? '' : 's'} — min ${WORD.minLength}` : 'press Enter or Submit to clear it!')
      : 'drag across touching letters, min 3';
    plainText(hint, p.x + 28, p.y + 336, 18, PALETTE.muted, 'left');

    // Feedback line: the last word's result, in words.
    if (state.feedback) {
      plainText(state.feedback, p.x + 28, p.y + 372, 22, state.feedbackKind === 'bad' ? PALETTE.red : PALETTE.green, 'left');
    }

    // Buttons sit above the how-to footer, both inside the panel.
    for (const [button, label] of [[SUBMIT_BUTTON, 'SUBMIT  ⏎'], [CLEAR_BUTTON, 'CLEAR  Esc']]) {
      context.fillStyle = PALETTE.button;
      roundRect(context, button.x, button.y, button.width, button.height, 12);
      context.fill();
      text(label, button.x + button.width / 2, button.y + button.height / 2 + 2, 22, PALETTE.buttonText, 'center', 'middle');
    }

    plainText('How to play — trace a real word (3+ letters) through', p.x + 28, p.y + 500, 16, PALETTE.muted, 'left');
    plainText('touching letters. Cleared letters vanish, the rest fall.', p.x + 28, p.y + 522, 16, PALETTE.muted, 'left');
  }

  function drawHeader() {
    text('WORD CASCADE', 24, 52, 40, PALETTE.text, 'left');
    plainText('falling Boggle — trace words before the pile crosses the line', 372, 50, 18, PALETTE.muted, 'left');
  }

  function drawFeedbackBanner(state) {
    if (!state.banner) return;
    // Centred over the board (not the whole field) so it never covers the
    // score panel on the right.
    const centreX = GRID.x + (GRID.cols * GRID.cell) / 2;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.font = `bold 44px ${FONT}`;
    context.fillStyle = state.bannerKind === 'bad' ? PALETTE.red : PALETTE.green;
    context.fillText(state.banner, centreX, 360);
  }

  function drawOverlayPanel(title, lines, prompt, accent) {
    const width = 760;
    const height = 150 + lines.length * 36 + 70;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(10, 7, 22, 0.82)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    roundRect(context, x, y, width, height, 18);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.stroke();
    text(title, FIELD.width / 2, y + 74, 52, accent ?? PALETTE.text, 'center');
    lines.forEach((line, index) => {
      plainText(line.text, FIELD.width / 2, y + 132 + index * 36, line.size ?? 21, line.color ?? PALETTE.text, 'center');
    });
    text(prompt, FIELD.width / 2, y + height - 36, 22, PALETTE.gold, 'center');
  }

  /** Paint one frame: header, board, side panel, then the screen's overlay. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawHeader();
    drawBoard(state);
    drawSidePanel(state, best);
    drawFeedbackBanner(state);
    if (screen === SCREEN_TITLE) {
      drawOverlayPanel('WORD CASCADE', [
        { text: 'Boggle that falls. Trace real words through touching letters.', size: 23 },
        { text: 'New rows rain down — clear words to make room before the pile', size: 21, color: PALETTE.muted },
        { text: 'crosses the DANGER LINE at the top of the board.', size: 21, color: PALETTE.muted },
        { text: 'HOW TO PLAY', size: 22, color: PALETTE.gold },
        { text: 'Mouse: drag across touching letters  •  Enter: submit  •  Esc: cancel  •  P: pause', size: 20 },
        { text: 'Min 3 letters. Longer words + streaks (combos) pay much more.', size: 20 },
        { text: 'Rare letters (J, Q, X, Z) are worth 8–10 points each.', size: 20 },
        { text: `Best score: ${best}`, size: 21, color: PALETTE.gold },
      ], 'Click or press Enter to play');
    } else if (screen === SCREEN_PAUSED) {
      drawOverlayPanel('PAUSED', [
        { text: 'The letters will wait for you.', size: 22, color: PALETTE.muted },
      ], 'Press P or Enter to resume');
    } else if (screen === SCREEN_OVER) {
      drawOverlayPanel('GAME OVER', [
        { text: `Score  ${state.score}      Best  ${Math.max(best, state.score)}`, size: 26, color: PALETTE.gold },
        { text: `Words cleared: ${state.wordsCleared}      Longest word: ${state.longestWord || '—'}`, size: 21 },
        { text: 'The pile crossed the danger line.', size: 21, color: PALETTE.muted },
      ], 'Press Enter or click to play again', PALETTE.red);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
