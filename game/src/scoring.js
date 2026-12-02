// Scoring: a word pays the sum of its letter values, stretched by a length
// bonus, then multiplied by the combo. A long word on a hot streak is where
// the big numbers come from — clearing short words just to survive pays
// almost nothing, so greed is rewarded and panic is not.
import { letterValue } from './letters.js';

/** Length bonus multiplier: a 3-letter word pays x1, each extra letter +25%. */
export function lengthBonus(length) {
  return 1 + 0.25 * Math.max(0, length - 3);
}

/** Combo multiplier: the first word in a streak pays x1, then x1.5, x2, ... */
export function comboMultiplier(combo) {
  return 1 + 0.5 * Math.max(0, combo - 1);
}

/**
 * Points for `word` at the given combo streak (combo counts the word itself,
 * so the first word of a game is combo 1). Rounded to a whole number.
 */
export function scoreWord(word, combo) {
  let base = 0;
  for (let index = 0; index < word.length; index += 1) {
    base += letterValue(word[index]);
  }
  return Math.round(base * lengthBonus(word.length) * comboMultiplier(combo));
}

/** Level from total score: a new level every LEVEL.points points. */
export function levelForScore(score, pointsPerLevel, maxLevel) {
  return Math.min(maxLevel, 1 + Math.floor(score / pointsPerLevel));
}

/** Points for clearing a word of `length` letters at `combo`, before letter values. */
export function flatWordPoints(length, combo) {
  return Math.round(10 * lengthBonus(length) * comboMultiplier(combo));
}
