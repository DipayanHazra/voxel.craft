/* Rendering: Three.js scene, chunk meshing with smooth lighting (ambient occlusion + sky light) for blocks, glass, plants and water. */

const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.setClearColor(0x86aefe);
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x86aefe, 45, RD * 16 + 6);
const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.1, 1000);
camera.rotation.order = "YXZ";
function applyFar() {
  camera.far = Math.max(1000, rdSet * 16 * 1.25 + 500);
  camera.updateProjectionMatrix();
}
applyFar();
addEventListener("resize", () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
});
const FACES = [
  {
    d: [-1, 0, 0],
    s: 0.7,
    c: [
      [0, 1, 0, 0, 1],
      [0, 0, 0, 0, 0],
      [0, 1, 1, 1, 1],
      [0, 0, 1, 1, 0],
    ],
  },
  {
    d: [1, 0, 0],
    s: 0.7,
    c: [
      [1, 1, 1, 0, 1],
      [1, 0, 1, 0, 0],
      [1, 1, 0, 1, 1],
      [1, 0, 0, 1, 0],
    ],
  },
  {
    d: [0, -1, 0],
    s: 0.5,
    c: [
      [1, 0, 1, 1, 0],
      [0, 0, 1, 0, 0],
      [1, 0, 0, 1, 1],
      [0, 0, 0, 0, 1],
    ],
  },
  {
    d: [0, 1, 0],
    s: 1,
    c: [
      [0, 1, 1, 1, 1],
      [1, 1, 1, 0, 1],
      [0, 1, 0, 1, 0],
      [1, 1, 0, 0, 0],
    ],
  },
  {
    d: [0, 0, -1],
    s: 0.85,
    c: [
      [1, 0, 0, 0, 0],
      [0, 0, 0, 1, 0],
      [1, 1, 0, 0, 1],
      [0, 1, 0, 1, 1],
    ],
  },
  {
    d: [0, 0, 1],
    s: 0.85,
    c: [
      [0, 0, 1, 0, 0],
      [1, 0, 1, 1, 0],
      [0, 1, 1, 0, 1],
      [1, 1, 1, 1, 1],
    ],
  },
];
const AO = [0.45, 0.65, 0.82, 1],
  NT = 43; // NT = tiles in atlas
let mat, pmat, wmat;
function put(c, k, P, U, Cc, I, mt, ro) {
  if (c[k]) {
    scene.remove(c[k]);
    c[k].geometry.dispose();
    c[k] = null;
  }
  if (!P.length) return;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(Cc, 3));
  g.setIndex(I);
  const m = new THREE.Mesh(g, mt);
  m.frustumCulled = false;
  if (ro) m.renderOrder = ro;
  scene.add(m);
  c[k] = m;
}
function buildChunk(c) {
  const cx = c.cx,
    cz = c.cz,
    x0 = cx * 16,
    z0 = cz * 16,
    S = 18,
    e = 0.002;
  const B = new Uint8Array(S * S * H),
    Wl = new Uint8Array(S * S * H),
    T = new Int16Array(S * S);
  for (let j = 0; j < S; j++)
    for (let i = 0; i < S; i++) {
      const wx = i - 1,
        wz = j - 1,
        n = chunks.get(K(cx + (wx < 0 ? -1 : wx > 15 ? 1 : 0), cz + (wz < 0 ? -1 : wz > 15 ? 1 : 0)));
      if (!n) {
        T[i + S * j] = H;
        continue;
      }
      const col = (wx & 15) + 16 * (wz & 15);
      T[i + S * j] = n.top[col];
      for (let y = 0; y < H; y++) {
        B[i + S * (j + S * y)] = n.b[col + 256 * y];
        Wl[i + S * (j + S * y)] = n.w[col + 256 * y];
      }
    }
  const g = (x, y, z) => (y < 0 ? 3 : y >= H ? 0 : B[x - x0 + 1 + S * (z - z0 + 1 + S * y)]);
  const so = (x, y, z) => {
    const t = g(x, y, z);
    return t && t != 7 && t != 8 && t != 37 ? 1 : 0;
  };
  const lt = (x, y, z) => (y > T[x - x0 + 1 + S * (z - z0 + 1)] ? 1 : 0);
  const pos = [],
    uv = [],
    col = [],
    ind = [],
    pp = [],
    pu = [],
    pc = [],
    pi = [],
    wp = [],
    wu = [],
    wc = [],
    wi = [];
  for (let y = 0; y < H; y++)
    for (let lz = 0; lz < 16; lz++)
      for (let lx = 0; lx < 16; lx++) {
        const x = x0 + lx,
          z = z0 + lz,
          t = c.b[lx + 16 * lz + 256 * y];
        if (!t) continue;
        if (t == 8) {
          const v = 0.35 + 0.65 * lt(x, y, z),
            bb = v * 0.75,
            qa = 0.05,
            qb = 0.95;
          for (const [q0, q1] of [
            [
              [qa, qa],
              [qb, qb],
            ],
            [
              [qb, qa],
              [qa, qb],
            ],
          ]) {
            const n = pp.length / 3;
            pp.push(
              x + q0[0],
              y,
              z + q0[1],
              x + q1[0],
              y,
              z + q1[1],
              x + q0[0],
              y + 1,
              z + q0[1],
              x + q1[0],
              y + 1,
              z + q1[1],
            );
            const tl = c.w[lx + 16 * lz + 256 * y] == 1 ? 15 : 7;
            pu.push((tl + e) / NT, e, (tl + 1 - e) / NT, e, (tl + e) / NT, 1 - e, (tl + 1 - e) / NT, 1 - e);
            pc.push(bb, bb, bb, bb, bb, bb, v, v, v, v, v, v);
            pi.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
          }
          continue;
        }
        if (t == 7) {
          const up = g(x, y + 1, z) == 7;
          const wh = (xx, zz) => {
            const t2 = g(xx, y, zz);
            if (t2 == 7)
              return g(xx, y + 1, zz) == 7
                ? 1
                : 0.15 + (0.75 * (Math.min(8, Wl[xx - x0 + 1 + S * (zz - z0 + 1 + S * y)] || 8) - 1)) / 7;
            return t2 && t2 != 8 ? -1 : 0;
          };
          const ch = (qx, qz) => {
            let s = 0,
              k = 0;
            for (const [a, b2] of [
              [qx - 1, qz - 1],
              [qx, qz - 1],
              [qx - 1, qz],
              [qx, qz],
            ]) {
              const v = wh(x + a, z + b2);
              if (v == 1) return 1;
              if (v >= 0) {
                s += v;
                k++;
              }
            }
            return k ? s / k : 0.5;
          };
          for (const f of FACES) {
            const nb = g(x + f.d[0], y + f.d[1], z + f.d[2]);
            if (nb == 7 || (nb && nb != 8 && nb != 37)) continue;
            const n = wp.length / 3;
            for (const q of f.c) {
              wp.push(x + q[0], y + (q[1] ? ch(q[0], q[2]) : 0), z + q[2]);
              wu.push((9 + (q[3] ? 1 - e : e)) / NT, q[4] ? 1 - e : e);
              wc.push(f.s, f.s, f.s);
            }
            wi.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
          }
          continue;
        }
        for (let fi = 0; fi < 6; fi++) {
          const f = FACES[fi];
          if (t == 37) {
            // glass: see-through cube faces go to the alpha-tested mesh
            const gx = x + f.d[0],
              gy = y + f.d[1],
              gz = z + f.d[2];
            if (g(gx, gy, gz) == 37 || so(gx, gy, gz)) continue;
            const n = pp.length / 3,
              v = f.s * (0.35 + 0.65 * lt(gx, gy, gz));
            for (const q of f.c) {
              pp.push(x + q[0], y + q[1], z + q[2]);
              pu.push((41 + (q[3] ? 1 - e : e)) / NT, q[4] ? 1 - e : e);
              pc.push(v, v, v);
            }
            pi.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
            continue;
          }
          if (so(x + f.d[0], y + f.d[1], z + f.d[2])) continue;
          const tile =
              t == 23
                ? fi == 3 || fi == 2
                  ? 23
                  : fi + 1 == (c.w[lx + 16 * lz + 256 * y] & 7)
                    ? c.w[lx + 16 * lz + 256 * y] & 8
                      ? 42
                      : 25
                    : 24
                : t == 20
                  ? fi == 3
                    ? 21
                    : fi == 2
                      ? 11
                      : 22
                  : t > 8
                    ? t + 1
                    : t == 6
                      ? 8
                      : t == 5
                        ? 6
                        : t == 4
                          ? fi == 2 || fi == 3
                            ? 4
                            : 5
                          : t == 3
                            ? 3
                            : t == 2
                              ? 2
                              : fi == 3
                                ? 0
                                : fi == 2
                                  ? 2
                                  : 1,
            n = pos.length / 3;
          const ax = f.d[0] ? 0 : f.d[1] ? 1 : 2,
            a1 = (ax + 1) % 3,
            a2 = (ax + 2) % 3;
          const bx = x + f.d[0],
            by = y + f.d[1],
            bz = z + f.d[2],
            ao = [];
          for (const q of f.c) {
            pos.push(x + q[0], y + q[1], z + q[2]);
            uv.push((tile + (q[3] ? 1 - e : e)) / NT, q[4] ? 1 - e : e);
            const s1 = q[a1] ? 1 : -1,
              s2 = q[a2] ? 1 : -1;
            const p1 = [bx, by, bz],
              p2 = [bx, by, bz],
              p3 = [bx, by, bz];
            p1[a1] += s1;
            p2[a2] += s2;
            p3[a1] += s1;
            p3[a2] += s2;
            const o1 = so(...p1),
              o2 = so(...p2),
              o3 = so(...p3);
            const a = o1 && o2 ? 0 : 3 - (o1 + o2 + o3);
            ao.push(a);
            const sky = (lt(bx, by, bz) + lt(...p1) + lt(...p2) + lt(...p3)) / 4;
            const v = f.s * AO[a] * (0.35 + 0.65 * sky);
            col.push(v, v, v);
          }
          if (ao[0] + ao[3] > ao[1] + ao[2]) ind.push(n, n + 1, n + 3, n, n + 3, n + 2);
          else ind.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
        }
      }
  put(c, "m", pos, uv, col, ind, mat);
  put(c, "pm", pp, pu, pc, pi, pmat);
  put(c, "wm", wp, wu, wc, wi, wmat, 1);
  c.meshed = true;
}
function dispose(c) {
  for (const k of ["m", "pm", "wm"])
    if (c[k]) {
      scene.remove(c[k]);
      c[k].geometry.dispose();
      c[k] = null;
    }
  c.meshed = false;
}
