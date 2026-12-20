/* Boot: loads textures, builds the texture atlas, icons and starts the game. */

function loadImg(src) {
  return new Promise((r) => {
    const i = new Image();
    i.onload = () => r(i);
    i.src = src;
  });
}
(async () => {
  const imgs = await Promise.all(
    [
      TEX.top,
      TEX.side,
      TEX.bottom,
      TEX.nstone,
      TEX.log,
      TEX.logside,
      TEX.leaves,
      TEX.grass,
      TEX.sand,
      TEX.water,
      TEX.stone,
      TEX.planks,
      TEX.coal,
      TEX.iron,
      TEX.diamond,
      TEX.flower,
      TEX.icoal,
      TEX.iiron,
      TEX.idia,
      TEX.istick,
      TEX.iapple,
      TEX.ttop,
      TEX.tside,
      TEX.ftop,
      TEX.fside,
      TEX.ffront,
      TEX.ebucket,
      TEX.shears,
      TEX.pickaxe_wood,
      TEX.pickaxe_stone,
      TEX.pickaxe_iron,
      TEX.pickaxe_diamond,
      TEX.axe_wood,
      TEX.axe_stone,
      TEX.axe_iron,
      TEX.axe_diamond,
      TEX.sword_wood,
      TEX.sword_stone,
      TEX.sword_iron,
      TEX.sword_diamond,
      TEX.ingot,
      TEX.glass,
      TEX.ffronton,
      TEX.moon,
      TEX.bucket,
      TEX.puff,
    ].map(loadImg),
  );
  const cv = document.createElement("canvas");
  cv.width = NT * 16;
  cv.height = 16;
  const cx = cv.getContext("2d");
  cx.imageSmoothingEnabled = false;
  for (let i = 0; i < NT; i++) cx.drawImage(imgs[i], i * 16, 0, 16, 16);
  for (let i = 0; i < NT; i++) {
    const tc = document.createElement("canvas");
    tc.width = tc.height = 16;
    tc.getContext("2d").drawImage(cv, i * 16, 0, 16, 16, 0, 0, 16, 16);
    TILEURL[i] = tc.toDataURL();
  }
  for (let i = 0; i < NT; i++) {
    const d = cx.getImageData(i * 16, 0, 16, 16).data;
    let r = 0,
      g = 0,
      b = 0,
      n = 0;
    for (let p = 0; p < d.length; p += 4)
      if (d[p + 3] > 128) {
        r += d[p];
        g += d[p + 1];
        b += d[p + 2];
        n++;
      }
    TCOL[i] = n ? [r / n / 255, g / n / 255, b / n / 255] : [0.6, 0.6, 0.6];
    TPX[i] = d;
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  mat = new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, side: THREE.DoubleSide });
  pmat = new THREE.MeshBasicMaterial({
    map: tex,
    vertexColors: true,
    side: THREE.DoubleSide,
    alphaTest: 0.5,
  });
  wmat = new THREE.MeshBasicMaterial({
    map: tex,
    vertexColors: true,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const mt = new THREE.Texture(imgs[43]);
  mt.needsUpdate = true;
  mt.magFilter = mt.minFilter = THREE.NearestFilter;
  mt.generateMipmaps = false;
  moonM = new THREE.Mesh(
    new THREE.PlaneGeometry(31, 31),
    new THREE.MeshBasicMaterial({ map: mt, fog: false }),
  );
  moonM.frustumCulled = false;
  scene.add(moonM);
  const iso = (el, tp, lf, rt, bg) => {
    const c = el.getContext("2d");
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, 64, 64);
    c.fillStyle = bg || "#2b2118";
    c.beginPath();
    c.moveTo(32, 6);
    c.lineTo(56, 18);
    c.lineTo(56, 44);
    c.lineTo(32, 56);
    c.lineTo(8, 44);
    c.lineTo(8, 18);
    c.closePath();
    c.fill();
    const face = (img, m, pts, sh) => {
      c.setTransform(...m);
      c.drawImage(img, 0, 0);
      c.setTransform(1, 0, 0, 1, 0, 0);
      if (sh) {
        c.fillStyle = "rgba(0,0,0," + sh + ")";
        c.beginPath();
        pts.forEach((p, i) => c[i ? "lineTo" : "moveTo"](p[0], p[1]));
        c.closePath();
        c.fill();
      }
    };
    face(
      lf,
      [1.5, 0.75, 0, 1.625, 8, 18],
      [
        [8, 18],
        [32, 30],
        [32, 56],
        [8, 44],
      ],
      0.28,
    );
    face(
      rt,
      [1.5, -0.75, 0, 1.625, 32, 30],
      [
        [32, 30],
        [56, 18],
        [56, 44],
        [32, 56],
      ],
      0.5,
    );
    face(tp, [1.5, 0.75, -1.5, 0.75, 32, 6], [], 0);
  };
  const ic = document.createElement("canvas");
  ic.width = ic.height = 64;
  const mk = (a, b, c) => {
    iso(ic, a, b, c);
    return ic.toDataURL();
  };
  ICON[1] = mk(imgs[0], imgs[1], imgs[1]);
  ICON[2] = mk(imgs[2], imgs[2], imgs[2]);
  ICON[3] = mk(imgs[3], imgs[3], imgs[3]);
  ICON[4] = mk(imgs[4], imgs[5], imgs[5]);
  ICON[5] = mk(imgs[6], imgs[6], imgs[6]);
  ICON[6] = mk(imgs[8], imgs[8], imgs[8]);
  for (let id = 9; id <= 13; id++) ICON[id] = mk(imgs[id + 1], imgs[id + 1], imgs[id + 1]);
  {
    const c2 = ic.getContext("2d");
    c2.clearRect(0, 0, 64, 64);
    c2.imageSmoothingEnabled = false;
    c2.drawImage(imgs[44], 1, 1, 62, 62);
    ICON[7] = ic.toDataURL();
  } // water = bucket
  {
    const mkS = (im) => {
      const c2 = ic.getContext("2d");
      c2.setTransform(1, 0, 0, 1, 0, 0);
      c2.clearRect(0, 0, 64, 64);
      c2.imageSmoothingEnabled = false;
      c2.drawImage(im, 2, 2, 60, 60);
      return ic.toDataURL();
    };
    for (const id in ITEM_TILE) ICON[id] = mkS(imgs[ITEM_TILE[id]]);
    ICON[20] = mk(imgs[21], imgs[22], imgs[22]);
    ICON[23] = mk(imgs[23], imgs[25], imgs[24]);
    iso(ic, imgs[41], imgs[41], imgs[41], "rgba(200,235,240,.4)");
    ICON[37] = ic.toDataURL();
  } // poppy, coal, raw iron, diamond
  buildUI();
  $("arm").style.backgroundImage = `url(${TEX.hand})`;
  crackT = makeCrack(imgs[45]);
  for (let i = 0; i < 6; i++) {
    const c3 = document.createElement("canvas");
    c3.width = c3.height = 16;
    const x3 = c3.getContext("2d");
    x3.imageSmoothingEnabled = false;
    x3.drawImage(imgs[45], i * 16, 0, 16, 16, 0, 0, 16, 16);
    const tx = new THREE.CanvasTexture(c3);
    tx.magFilter = tx.minFilter = THREE.NearestFilter;
    tx.generateMipmaps = false;
    FR.push(tx);
  }
  {
    const c = document.createElement("canvas");
    c.width = c.height = 16;
    const x = c.getContext("2d");
    x.drawImage(imgs[2], 0, 0, 16, 16);
    x.fillStyle = "rgba(0,0,0,.62)";
    x.fillRect(0, 0, 16, 16);
    $("menu").style.backgroundImage = $("load").style.backgroundImage = `url(${c.toDataURL()})`;
  } // darker dirt tiles
  buildOffs();
  applyFar();
  setSeed(0);
  $("create").disabled = false;
  loop();
})();
