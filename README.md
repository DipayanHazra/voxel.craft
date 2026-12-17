# Voxel Craft

A Minecraft-style voxel sandbox that runs in the browser. Infinite Perlin-noise world, mining, building,
water, sand, trees, ores, crafting, tools, day/night cycle, seeds, creative mode and touch or keyboard controls.

## Run it

Double-click `index.html`. That's it: no install, no server, no internet needed
(the 3D library and all textures are included).

## Folder layout

```
voxel-craft/
├─ index.html              page structure (menu, HUD, inventory) and the script order
├─ css/style.css           all styling
├─ js/
│  ├─ lib/three.min.js     Three.js r128 (MIT licence next to it)
│  ├─ 00_textures.js       texture names -> file paths (TEX.<name>)
│  ├─ textures-embedded.js copy of the PNG textures that the game actually loads when opened by double-click
│  ├─ 01_settings.js       saved options: sensitivity, auto jump, instant break, render distance, creative
│  ├─ 02_noise.js          Perlin noise
│  ├─ 03_world.js          terrain, caves, water, sand, ores, trees, grass, flowers
│  ├─ 04_rendering.js      Three.js scene, chunk meshes, smooth lighting
│  ├─ 05_streaming.js      generate / mesh / unload chunks around the player
│  ├─ 06_editing.js        placing/removing blocks, water (sources, drying, cliffs), falling sand
│  ├─ 07_sky.js            day/night cycle, sun, moon, stars, clouds
│  ├─ 08_player.js         player body and spawn
│  ├─ 09_input.js          keyboard, mouse and touch input, sprint, pause
│  ├─ 10_interaction.js    targeting ray, placing, bucket, crafting table, furnace
│  ├─ 11_effects.js        hand and held item, cracks, particles, splash, mining
│  ├─ 12_drops.js          dropped items and smooth falling sand
│  ├─ 13_leaves.js         leaf drops and decay
│  ├─ 14_game_loop.js      per-frame update (walk, swim, fly) and render loop
│  ├─ 15_inventory.js      hotbar, inventory, stacks, crafting (2x2 and table 3x3), creative palette
│  ├─ 16_menu.js           main menu, seeds, creative option, loading screen
│  └─ 17_boot.js           loads textures, builds the texture atlas, starts the game
└─ assets/textures/
   ├─ blocks/   grass_top, grass_side, dirt, stone, cobblestone, log_top, log_side, leaves, sand, planks, coal_ore,
   │            iron_ore, diamond_ore, crafting_table_top/side, furnace_top/side/front/front_on, water
   ├─ plants/   tall_grass, poppy
   ├─ items/    coal, raw_iron, diamond, stick, apple, bucket, water_bucket, shears
   ├─ tools/    pickaxe / axe / sword in wood, stone, iron, diamond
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
| Mine / place / use | left / right click | ⛏ / ▣ buttons |
| Select slot | 1-9 or wheel | tap the hotbar |
| Inventory | E | 3-dots slot in the hotbar |
| Pause menu | Esc | ❚❚ button |
| Fly (creative only) | double-tap Space, Space up, Shift down | double-tap ▲, ▲ up, ▼ down |

## Gameplay

- You start with nothing but the water bucket. Mine blocks, walk over the drops to collect them.
- Placing a block uses one up. Stone drops cobblestone, grass drops dirt, leaves drop sticks and apples sometimes, ores drop coal / raw iron / diamond.
- Inventory: click an item, then a slot, to move it. Right-click (long-press on touch) places one item or splits a stack.
- **Bucket:** placing water empties it. Aim the empty bucket at a water source and use it to fill it again.
- **Water:** a source spreads 5 blocks on flat ground, pours down cliffs without spreading, and dries up when the source is blocked or picked up.
- **Crafting (2x2 in the inventory, 3x3 at a crafting table - right-click the table):**
  - 1 log = 4 planks
  - 4 planks in a square = crafting table
  - 2 planks stacked = 4 sticks
  - 2 raw iron anywhere = shears
  - 3 raw iron in a V (3 wide, 2 tall) = bucket (needs the table)
- Swords, axes, pickaxes and the furnace exist as items/blocks but have no recipes yet (get them in creative mode).
- **Creative mode** (tick it in the main menu or pause menu): infinite items from a palette, blocks break instantly, no drops, flying.

## Textures

The PNG files in `assets/textures/` are the source art (blocks are 16x16 pixels). When you open the game by
double-click it reads the copy in `js/textures-embedded.js`, so replacing a PNG alone will not change what you
see until that file is regenerated from the PNGs.
