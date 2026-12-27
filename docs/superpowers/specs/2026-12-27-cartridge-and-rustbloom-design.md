# Aadi Baazi cartridge + game 01, Rustbloom

**Why:** bring back the feeling of childhood many-in-one cartridges, on an iPad, with games built in rather than emulated.

**Goals:** home-screen web app, full screen, offline; numbered cartridge menu with room for 42 games showing only finished ones; one complete, tough-but-fair run-and-gun level; touch and Bluetooth controller play; one player.

**Non-goals:** co-op, App Store release, ROMs or emulation, copies of existing games. All names, art, levels and music are original.

**Rustbloom:** Juno Brack, a mechanic in a yellow raincoat, fights runaway garden machines from an overgrown jungle into the greenhouse works. Eight-way aiming, one-hit deaths, 3 lives (7 on easy), four weapon pickups (Thorn Fan, Arc Lance, Seekers, Ember Pot), mini-boss (the Pruner), final boss (Mother Boiler), checkpoint continues, saved high score.

**Approaches:** (1) static web app, no build step - chosen: installs from Safari, no Mac needed; (2) native Swift app - needs a Mac and signing; (3) game engine export - large download and slow start on iPad.

**Structure:** `src/core` is shared by every game (input, sound, drawing, saves). Each game is a folder in `src/games` listed in `src/games/index.js`. Rustbloom's rules (`world.js`, `level.js`) never touch the screen, so they run in tests.
