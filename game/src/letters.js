// Letter values and the letter bag: rare letters are worth more, exactly
// like Scrabble, and common vowels and consonants show up more often, so
// the board stays playable instead of filling with Qs and Zs.
import { pick } from './random.js';

/** Scrabble-style point value for each letter. */
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5,
  L: 1, M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4,
  W: 4, X: 8, Y: 4, Z: 10,
};

/**
 * One string where each letter appears as often as it should be dealt.
 * Vowels are heavy, Q/Z/J/X are singletons — the bag is tuned so a random
 * board almost always holds a few traceable words.
 */
export const LETTER_BAG =
  'AAAAAAAAABBCCDDDDEEEEEEEEEEEEFFGGGHHIIIII' +
  'IIIIJKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSS' +
  'TTTTTTUUUUVVWWXYYZ';

/** Deal one letter from the bag with the seeded generator. */
export function randomLetter(random) {
  return pick(random, LETTER_BAG.split(''));
}

/** The point value of one letter (1 for an unknown tile, never below 1). */
export function letterValue(letter) {
  return LETTER_VALUES[letter] ?? 1;
}
