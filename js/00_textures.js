/* Texture paths.
   Every texture lives in assets/textures/ as a normal PNG file, so you can edit or replace them.
   The game reads them as TEX.<name> (for example TEX.top = grass top).

   When index.html is opened by double-click (file://) browsers block reading pixels of local images,
   so the copy in js/textures-embedded.js is used instead. With a local server the PNG files are used. */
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
  grass: "plants/tall_grass.png",
  flower: "plants/poppy.png",
  icoal: "items/coal.png",
  iiron: "items/raw_iron.png",
  idia: "items/diamond.png",
  istick: "items/stick.png",
  iapple: "items/apple.png",
  bucket: "items/water_bucket.png",
  moon: "sky/moon.png",
  puff: "effects/break_stages.png",
  hand: "hand/arm.png",
  hotbar: "ui/hotbar_touch.png",
  hotbar9: "ui/hotbar_keyboard.png",
  inv: "ui/inventory.png",
};

const TEX = {};
for (const [name, file] of Object.entries(TEXTURE_FILES)) {
  const useEmbedded = location.protocol === "file:" && window.EMBEDDED_TEXTURES;
  TEX[name] = useEmbedded ? EMBEDDED_TEXTURES[name] : "assets/textures/" + file;
}
