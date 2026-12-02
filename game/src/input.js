// Keyboard and pointer input for tracing words. A trace is a list of grid
// cells: pointer down on a tile starts it, dragging onto a neighbouring
// tile extends it, pointer up keeps the word on screen until the player
// submits (Enter / Submit button) or cancels (Esc / Clear button). One-shot
// presses are queued as bit flags and taken once by the loop, so a press
// between two frames is never lost and never counted twice.
import { FIELD, GRID } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SUBMIT = 4;
export const ACTION_CANCEL = 8;
export const ACTION_BACK = 16;

const CONFIRM = new Set(['Space', 'Enter']);
const SUBMIT = new Set(['Enter']);
const CANCEL = new Set(['Escape']);
const PAUSE = new Set(['KeyP']);
const BACK = new Set(['Backspace']);

function cellAt(clientX, clientY, canvas) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
  const offsetX = (rect.width - FIELD.width * scale) / 2;
  const offsetY = (rect.height - FIELD.height * scale) / 2;
  const x = (clientX - rect.left - offsetX) / scale;
  const y = (clientY - rect.top - offsetY) / scale;
  const col = Math.floor((x - GRID.x) / GRID.cell);
  const rowFromTop = Math.floor((y - GRID.y) / GRID.cell);
  if (col < 0 || col >= GRID.cols || rowFromTop < 0 || rowFromTop >= GRID.maxRows) return null;
  return { col, row: GRID.maxRows - 1 - rowFromTop };
}

export function createInput(canvas, hooks) {
  let actions = 0;
  let tracing = false;

  window.addEventListener('keydown', (event) => {
    if (SUBMIT.has(event.code)) {
      // Enter both starts the game (confirm) and submits a traced word, so
      // it sets both flags; the loop applies the one its screen needs.
      if (!event.repeat) actions |= ACTION_CONFIRM | ACTION_SUBMIT;
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (CANCEL.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CANCEL;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (BACK.has(event.code)) {
      if (!event.repeat) actions |= ACTION_BACK;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('blur', () => {
    tracing = false;
    hooks.onTraceEnd?.();
  });

  canvas.addEventListener('pointerdown', (event) => {
    const cell = cellAt(event.clientX, event.clientY, canvas);
    if (cell) {
      tracing = true;
      hooks.onTraceStart?.(cell);
    } else {
      hooks.onCanvasClick?.(event.clientX, event.clientY);
    }
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!tracing) return;
    const cell = cellAt(event.clientX, event.clientY, canvas);
    if (cell) hooks.onTraceMove?.(cell);
  });
  window.addEventListener('pointerup', () => {
    if (tracing) {
      tracing = false;
      hooks.onTraceEnd?.();
    }
  });

  return {
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
