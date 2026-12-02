// The grid: eight columns of stacked letters. A column is an array read
// bottom-up (index 0 is the bottom tile), so gravity is just "keep the
// letters packed at the bottom". New rows arrive from the top, one letter
// per column, and the stack grows until a word is cleared or the pile
// crosses the danger line at the top of the board.
import { GRID } from './config.js';
import { randomLetter } from './letters.js';

export const EVENT_OVER = 1;
export const EVENT_ROW = 2;

/** Two cells are neighbours when they touch, including diagonally. */
export function isAdjacent(a, b) {
  return Math.abs(a.col - b.col) <= 1 && Math.abs(a.row - b.row) <= 1
    && !(a.col === b.col && a.row === b.row);
}

/** The word spelled by tracing `path` through `columns`. */
export function pathWord(columns, path) {
  let word = '';
  for (const cell of path) word += columns[cell.col][cell.row];
  return word;
}

/** A path is legal when every step is adjacent and no cell is used twice. */
export function isLegalPath(path) {
  const seen = new Set();
  for (let i = 0; i < path.length; i += 1) {
    const key = `${path[i].col},${path[i].row}`;
    if (seen.has(key)) return false;
    seen.add(key);
    if (i > 0 && !isAdjacent(path[i - 1], path[i])) return false;
  }
  return true;
}

/** Find an adjacent path spelling `word` on the board, or null. */
export function findWordOnGrid(columns, word) {
  const letters = word.split('');
  const path = [];
  const used = new Set();
  function search(index) {
    if (index === letters.length) return true;
    for (let col = 0; col < GRID.cols; col += 1) {
      const column = columns[col];
      for (let row = 0; row < column.length; row += 1) {
        if (column[row] !== letters[index]) continue;
        if (index > 0 && !isAdjacent(path[index - 1], { col, row })) continue;
        const key = `${col},${row}`;
        if (used.has(key)) continue;
        used.add(key);
        path.push({ col, row });
        if (search(index + 1)) return true;
        path.pop();
        used.delete(key);
      }
    }
    return false;
  }
  return search(0) ? path : null;
}

export function createGrid(random) {
  const columns = [];
  for (let col = 0; col < GRID.cols; col += 1) {
    const column = [];
    for (let row = 0; row < GRID.startRows; row += 1) column.push(randomLetter(random));
    columns.push(column);
  }
  return {
    columns,
    random,
    /** Remove the traced cells, then let the letters above fall down. */
    clearPath(path) {
      const byColumn = new Map();
      for (const cell of path) {
        if (!byColumn.has(cell.col)) byColumn.set(cell.col, new Set());
        byColumn.get(cell.col).add(cell.row);
      }
      for (const [col, rows] of byColumn) {
        this.columns[col] = this.columns[col].filter((_, row) => !rows.has(row));
      }
    },
    /** Drop one fresh letter onto every column; true when a column overflows. */
    addRow() {
      let overflow = false;
      for (let col = 0; col < GRID.cols; col += 1) {
        this.columns[col].push(randomLetter(this.random));
        if (this.columns[col].length > GRID.maxRows) overflow = true;
      }
      return overflow;
    },
    /** The tallest column, in letters. */
    height() {
      let tallest = 0;
      for (const column of this.columns) tallest = Math.max(tallest, column.length);
      return tallest;
    },
  };
}
