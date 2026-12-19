/* Texture paths.
   Every texture lives in assets/textures/ as a normal PNG file, so you can edit or replace them.
   The game reads them as TEX.<name> (for example TEX.top = grass top).

   When index.html is opened by double-click (file://) the copy in js/textures-embedded.js is used,
   because browsers do not let a page read the pixels of local image files.
   If the game is hosted on a website, the PNG files are loaded instead. */
const TEXTURE_FILES = {
  top: "blocks/grass_top.png",
  side: "blocks/grass_side.png",
  bottom: "blocks/dirt.png",
  nstone: "blocks/stone.png",
  stone: "blocks/cobblestone.png",
  log: "blocks/log_top.png",
  logside: "blocks/log_side.png",
  leaves: "blocks/leaves.png",
  sand: "blocks/sand.png",
  planks: "blocks/planks.png",
  coal: "blocks/coal_ore.png",
  iron: "blocks/iron_ore.png",
  diamond: "blocks/diamond_ore.png",
  ttop: "blocks/crafting_table_top.png",
  tside: "blocks/crafting_table_side.png",
  water: "blocks/water.png",
  ftop: "blocks/furnace_top.png",
  fside: "blocks/furnace_side.png",
  ffront: "blocks/furnace_front.png",
  ffronton: "blocks/furnace_front_on.png",
  glass: "blocks/glass.png",
  grass: "plants/tall_grass.png",
  flower: "plants/poppy.png",
  icoal: "items/coal.png",
  iiron: "items/raw_iron.png",
  ingot: "items/iron_ingot.png",
  idia: "items/diamond.png",
  istick: "items/stick.png",
  iapple: "items/apple.png",
  bucket: "items/water_bucket.png",
  ebucket: "items/bucket.png",
  shears: "items/shears.png",
  moon: "sky/moon.png",
  puff: "effects/break_stages.png",
  hand: "hand/arm.png",
  hotbar: "ui/hotbar_touch.png",
  hotbar9: "ui/hotbar_keyboard.png",
  inv: "ui/inventory.png",
  pickaxe_wood: "tools/pickaxe_wood.png",
  pickaxe_stone: "tools/pickaxe_stone.png",
  pickaxe_iron: "tools/pickaxe_iron.png",
  pickaxe_diamond: "tools/pickaxe_diamond.png",
  axe_wood: "tools/axe_wood.png",
  axe_stone: "tools/axe_stone.png",
  axe_iron: "tools/axe_iron.png",
  axe_diamond: "tools/axe_diamond.png",
  sword_wood: "tools/sword_wood.png",
  sword_stone: "tools/sword_stone.png",
  sword_iron: "tools/sword_iron.png",
  sword_diamond: "tools/sword_diamond.png",
};

const TEX = {};
for (const [name, file] of Object.entries(TEXTURE_FILES)) {
  const useEmbedded = location.protocol === "file:" && window.EMBEDDED_TEXTURES;
  TEX[name] = useEmbedded ? EMBEDDED_TEXTURES[name] : "assets/textures/" + file;
}
