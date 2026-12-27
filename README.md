# Aadi Baazi

A many-in-one game cartridge for iPad: original retro games in one offline home-screen app. No emulator, no ROMs.

1. **Rustbloom:** our own 16-bit style run and gun with two bosses
2. **Retro Racer**, 3. **Neon Breaker**, 4. **Unirush**, 5. **ONOFF:** open-source games by other people, see [CREDITS.md](CREDITS.md)

## Put it on an iPad
Host this folder on any HTTPS static host, open the address in Safari, then Share > Add to Home Screen. After the first launch it works offline.

## Controls
| | Touch | Controller | Keyboard |
|---|---|---|---|
| Move and aim | Pad | D-pad / left stick | Arrows |
| Jump | Jump | A / B | Z or Space |
| Fire (hold) | Fire | X / Y / RT | X |
| Stand still and aim | Aim | Shoulders | Shift |
| Pause | Pause | Start | Esc |

## Working on it
`npm start` serves it at http://localhost:8080. `npm test` checks the rules, including a bot that finishes the level.
`tools/touch.cjs`, `tools/guests.cjs` and `tools/shots.cjs` test touch and take screenshots with Playwright.

To add a game, make a folder in `src/games`, list it in `src/games/index.js`, and add its files to `sw.js` (a test checks this).

To add someone else's game, check its licence, put it in `games/<id>` with its `LICENSE`, load `../guest.js` first in its page, describe it in `src/games/borrowed.js`, and credit it in `CREDITS.md`.
