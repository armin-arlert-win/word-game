// Word Cascade — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// fit the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** The letter grid: 8 columns, at most 8 letters stacked in a column. */
export const GRID = {
  cols: 8,
  maxRows: 8,
  startRows: 4,
  cell: 58,
  x: 130,
  y: 168,
};

/** Seconds between new rows falling in, at level 1 and how fast it shrinks.
 *  Level 1 gives a relaxed 9 seconds; by level 8 a row falls every ~4 s. */
export const DROP = { firstSeconds: 9, perLevel: 0.7, minSeconds: 3.5 };

/** Points scored per level, and the last level (drop speed stops growing). */
export const LEVEL = { points: 150, max: 12 };

export const WORD = { minLength: 3, maxLength: 8 };

export const PALETTE = {
  backdrop: '#14101f',
  board: '#1d1830',
  boardEdge: '#3a2f5e',
  cell: '#2a2350',
  cellTrace: '#f2c94c',
  cellHot: '#7b5cff',
  tile: '#efe9ff',
  tileText: '#241a4d',
  traceLine: '#f2c94c',
  danger: '#e5534b',
  dangerSoft: 'rgba(229,83,75,0.25)',
  panel: '#221c3d',
  panelEdge: '#4a3f7d',
  text: '#f4f1ff',
  muted: '#a99fd0',
  gold: '#f2c94c',
  green: '#4ade80',
  red: '#ff6b61',
  button: '#7b5cff',
  buttonText: '#ffffff',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'word-cascade.best';
