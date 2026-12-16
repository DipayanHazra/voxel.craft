# Voxel Craft

A Minecraft-style voxel sandbox that runs in the browser. Infinite Perlin-noise world, mining, building,
water, sand, trees, ores, crafting, day/night cycle, seeds and touch or keyboard controls.

## Run it

**Easiest:** double-click `index.html`. It works offline (the 3D library is bundled and the textures are
embedded as a fallback).

**Recommended (uses the real texture files):** start a tiny local server so the game reads `assets/textures/*.png`.

- Windows: double-click `start-server.bat`
- Mac / Linux: run `./start-server.sh`
- or manually: `python -m http.server 8000` and open http://localhost:8000

## Folder layout

```
voxel-craft/
├─ index.html              page structure (menu, HUD, inventory) and the script order
├─ css/
│  └─ style.css            all styling
├─ js/
│  ├─ lib/three.min.js     Three.js r128 (MIT licence next to it)
│  ├─ 00_textures.js       texture names -> file paths (TEX.<name>)
│  ├─ textures-embedded.js auto-generated copy of the PNGs, used only when opened by double-click
│  ├─ 01_settings.js       saved options: sensitivity, auto jump, instant break, render distance
│  ├─ 02_noise.js          Perlin noise
│  ├─ 03_world.js          terrain, caves, water, sand, ores, trees, grass, flowers
│  ├─ 04_rendering.js      Three.js scene, chunk meshes, smooth lighting
│  ├─ 05_streaming.js      generate / mesh / unload chunks around the player
│  ├─ 06_editing.js        placing and removing blocks, water flow, falling sand
│  ├─ 07_sky.js            day/night cycle, sun, moon, stars, clouds
│  ├─ 08_player.js         player body and spawn
│  ├─ 09_input.js          keyboard, mouse and touch input, sprint, pause
│  ├─ 10_interaction.js    targeting ray, block highlight, placing
│  ├─ 11_effects.js        hand and held item, cracks, particles, splash, mining
│  ├─ 12_drops.js          dropped items and smooth falling sand
│  ├─ 13_leaves.js         leaf drops and decay
│  ├─ 14_game_loop.js      per-frame update and render loop
│  ├─ 15_inventory.js      hotbar, inventory, stacks, crafting
│  ├─ 16_menu.js           main menu, seeds, loading screen
│  └─ 17_boot.js           loads textures, builds the texture atlas, starts the game
└─ assets/textures/
   ├─ blocks/   grass_top, grass_side, dirt, stone, cobblestone, log_top, log_side, leaves, sand, planks,
   │            coal_ore, iron_ore, diamond_ore, crafting_table_top, crafting_table_side, water
   ├─ plants/   tall_grass, poppy
   ├─ items/    coal, raw_iron, diamond, stick, apple, water_bucket
   ├─ sky/      moon
   ├─ effects/  break_stages (6 crack frames, small to big)
   ├─ hand/     arm
   └─ ui/       hotbar_touch, hotbar_keyboard, inventory
```

The `js/` files are normal scripts that share one global scope. They must be loaded in the order listed
in `index.html` (the numbers in the file names show that order).

## Controls

| Action | Keyboard + mouse | Touch |
| --- | --- | --- |
| Move / look | WASD / mouse | left stick / drag right side |
| Jump | Space | ▲ button |
| Sprint | hold Shift | push the stick to the edge |
| Mine / place | left / right click | ⛏ / ▣ buttons |
| Select slot | 1-9 or wheel | tap the hotbar |
| Inventory | E | 3-dots slot in the hotbar |
| Pause menu | Esc | ❚❚ button |

Inventory: click an item, then a slot, to move it. Right-click (long-press on touch) places one item or splits a stack.
Crafting (2x2 grid): 1 log = 4 planks, 4 planks = crafting table, 2 planks stacked = 4 sticks.

## Changing textures

Replace any PNG in `assets/textures/` (blocks use 16x16 pixels) and run through the local server to see it.
To refresh the double-click fallback, regenerate `js/textures-embedded.js` from the PNGs.
