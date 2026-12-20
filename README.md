# Voxel Craft

A Minecraft-style voxel sandbox that runs in the browser. Infinite Perlin-noise world, mining, building,
water, sand, glass, trees, ores, crafting, tools, furnace screen, day/night cycle, seeds, creative mode and
touch or keyboard controls.

## Run it

Double-click `index.html`. That's it: no install, no server, no internet needed
(the 3D library, the font and all textures are included).

## Folder layout

```
voxel-craft/
├─ index.html              page structure (menu, HUD, inventory) and the script order
├─ css/style.css           all styling (uses the Pixelify Sans font everywhere)
├─ js/
│  ├─ lib/three.min.js     Three.js r128
│  ├─ 00_textures.js       texture names -> file paths (TEX.<name>)
│  ├─ textures-embedded.js copy of the PNG textures that the game actually loads when opened by double-click
│  ├─ 01_settings.js            saved options: sensitivity, auto jump, instant break, render distance, creative, fog
│  ├─ 02_noise.js               Perlin noise
│  ├─ 03_world.js               terrain, caves, oceans, sand, ores, trees, grass, flowers
│  ├─ 04_rendering.js           Three.js scene, chunk meshes, smooth lighting, glass
│  ├─ 05_streaming.js           generate / mesh / unload chunks around the player
│  ├─ 06_distant_terrain.js     distant terrain rings (view distance beyond 32 chunks)
│  ├─ 07_editing.js             placing/removing blocks, water (sources, drying, cliffs), falling sand
│  ├─ 08_sky.js                 day/night cycle, sun, moon, stars, clouds
│  ├─ 09_player.js              player body and spawn
│  ├─ 10_input.js               keyboard, mouse and touch input, sprint, F3, pause
│  ├─ 11_interaction.js         targeting ray, placing, bucket, crafting table, furnace
│  ├─ 12_effects.js             hand and held item, cracks, particles, splash, mining
│  ├─ 13_drops.js               dropped items and smooth falling sand
│  ├─ 14_leaves.js              leaf drops and decay
│  ├─ 15_debug.js               F3 debug screen
│  ├─ 16_game_loop.js           per-frame update (walk, swim, fly) and render loop
│  ├─ 17_inventory.js           hotbar, inventory, stacks, crafting, furnace screen, creative palette
│  ├─ 18_menu.js                main menu, seeds, creative option, loading screen
│  ├─ 19_boot.js                loads textures, builds the texture atlas, starts the game
├─ assets/
│  ├─ fonts/              Pixelify Sans in six weights (see "Font licence" below)
│  └─ textures/
│     ├─ blocks/   grass_top, grass_side, dirt, stone, cobblestone, log_top, log_side, leaves, sand, planks, glass,
│     │            coal_ore, iron_ore, diamond_ore, crafting_table_top/side, furnace_top/side/front/front_on, water
│     ├─ plants/   tall_grass, poppy
│     ├─ items/    coal, raw_iron, iron_ingot, diamond, stick, apple, bucket, water_bucket, shears
│     ├─ tools/    pickaxe / axe / sword in wood, stone, iron, diamond
│     ├─ sky/      moon
│     ├─ effects/  break_stages (6 crack frames, small to big)
│     ├─ hand/     arm
│     └─ ui/       hotbar_touch, hotbar_keyboard, inventory
└─ licenses/
   ├─ OFL.txt                      licence of the Pixelify Sans font (SIL Open Font License 1.1)
   └─ three.js-license.txt         licence of Three.js (MIT)
```

The `js/` files are normal scripts that share one global scope. They must be loaded in the order listed
in `index.html` (the numbers in the file names show that order).

## Controls

| Action | Keyboard + mouse | Touch |
| --- | --- | --- |
| Move / look | WASD / mouse | left stick / drag right side |
| Jump | Space | ▲ button |
| Sprint | hold Shift | push the stick to the edge |
| Mine / place / use | left / right click | ⛏ / ▣ buttons |
| Select slot | 1-9 or wheel | tap the hotbar |
| Inventory | E | 3-dots slot in the hotbar |
| Debug screen | F3 | "Debug screen" in the pause menu |
| Pause menu | Esc | ❚❚ button |
| Fly (creative only) | double-tap Space, Space up, Shift down | double-tap ▲, ▲ up, ▼ down |

## Pause menu options

Look sensitivity, render distance (4 to 2048 chunks, logarithmic slider), auto jump, instant break,
creative mode, fog on/off, debug screen, time of day.
Up to 32 chunks are fully detailed; beyond that the view is extended with cheap, flat-coloured distant terrain.

## Gameplay

- You start with nothing but the water bucket. Mine blocks, walk over the drops to collect them.
- Placing a block uses one up. Stone drops cobblestone, grass drops dirt, leaves drop sticks and apples sometimes, ores drop coal / raw iron / diamond.
- Inventory: click an item, then a slot, to move it. Right-click (long-press on touch) places one item or splits a stack.
- **Bucket:** placing water empties it. Aim the empty bucket at a water source and use it to fill it again.
- **Water:** a source spreads 5 blocks on flat ground, pours down cliffs without spreading, and dries up when the source is blocked or picked up.
- **Crafting** (2x2 in the inventory, 3x3 at a crafting table - right-click the table). Shapes can sit anywhere in the grid:
  - 1 log = 4 planks; 4 planks in a square = crafting table; 2 planks stacked = 4 sticks
  - 2 iron ingots anywhere = shears; 3 iron ingots in a V = bucket (table)
  - 8 cobblestone in a ring = furnace (table)
  - Sword (2 material + stick), pickaxe (3 material + 2 sticks), axe (3 material in an L + 2 sticks), in wood (planks), stone (cobblestone), iron (iron ingot) and diamond (table)
- **Furnace:** right-click it. Raw iron -> iron ingot, sand -> glass, cobblestone -> stone, 10 seconds per item.
  Fuel: coal 80 s, log 15 s, planks 15 s, stick 5 s. It keeps working when closed and its front lights up.
- Tools, glass, iron ingots and the furnace can also be taken from the creative palette.
- The full list of recipes and ideas for improving the game is in `recipes_and_ideas.txt`.
- **Creative mode** (tick it in the main menu or pause menu): infinite items from a palette, blocks break instantly, no drops, flying.

## Textures

The PNG files in `assets/textures/` are the source art (blocks are 16x16 pixels). When you open the game by
double-click it reads the copy in `js/textures-embedded.js`, so replacing a PNG alone will not change what you
see until that file is regenerated from the PNGs.

## Font licence

The whole game uses **Pixelify Sans** (Copyright 2022 Stefie Justprince), included unmodified in `assets/fonts/`
under the **SIL Open Font License 1.1** (`licenses/OFL.txt`). In short, the licence lets you use, study, copy,
embed and share the font, including in games and websites, as long as:

- the licence text (`licenses/OFL.txt`) and the copyright notice stay with any copy of the font;
- the font is not sold by itself;
- a modified version does not use the original font name.

Three.js is under the MIT licence (`licenses/three.js-license.txt`).
