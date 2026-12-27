// The cartridge. Add a finished game here and it appears in the menu.
import { rustbloom } from './rustbloom/game.js';
import { BORROWED } from './borrowed.js';
export const GAMES = [rustbloom, ...BORROWED];
export const SLOTS = 42;
