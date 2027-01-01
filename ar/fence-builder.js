// Fence Panda procedural 3D fence builder for Live AR (GLB + USDZ).
// Units: meters (1 ft = 0.3048 m), Y-up, ground plane at y = 0, centered on X = 0, Z = 0.
import {
  Scene, Group, Mesh, BoxGeometry, CylinderGeometry, PlaneGeometry,
  MeshStandardMaterial, CanvasTexture, Color, SRGBColorSpace,
  RepeatWrapping, DoubleSide, GLTFExporter, USDZExporter,
} from '../vendor/three-ar.min.js';

export const FT = 0.3048;
const texCache = new Map();

function rgbStr(c, delta = 0) {
  const clamp = v => Math.max(0, Math.min(255, Math.round(v + delta)));
  return `rgb(${clamp(c[0])},${clamp(c[1])},${clamp(c[2])})`;
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function makeVinylTexture(style, panelsWide = 1) {
  const key = 'vinyl:' + style.id + ':' + panelsWide;
  if (texCache.has(key)) return texCache.get(key);
  const W = 512, H = 512;
  const cv = makeCanvas(W, H);
  const ctx = cv.getContext('2d');
  const base = style.c || [232, 229, 221];

  ctx.fillStyle = rgbStr(base);
  ctx.fillRect(0, 0, W, H);

  if (style.grain && style.palette && style.palette.length >= 3) {
    const [dark, mid, light] = style.palette;
    // Organic vertical wood-grain streaks across tongue-and-groove pickets
    for (let x = 0; x < W; x += 2) {
      const n = Math.sin(x * 0.13) * 0.5 + Math.sin(x * 0.41 + 1.7) * 0.3 + Math.cos(x * 0.07) * 0.2;
      const col = n < -0.2 ? dark : n > 0.25 ? light : mid;
      ctx.fillStyle = rgbStr(col);
      ctx.fillRect(x, 0, 2, H);
    }
    for (let i = 0; i < 140; i++) {
      const gx = (i * 37) % W;
      const gy = (i * 71) % H;
      const gh = 60 + ((i * 53) % 240);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.06)';
      ctx.fillRect(gx, gy, 1 + (i % 3), gh);
    }
  } else {
    // Subtle satin vertical micro-sheen for solid Homeland Vinyl
    for (let x = 0; x < W; x += 4) {
      const v = Math.sin(x * 0.09) * 3;
      ctx.fillStyle = rgbStr(base, v);
      ctx.fillRect(x, 0, 4, H);
    }
  }

  // Tongue-and-groove vertical seams (12 boards per 8 ft panel)
  const boards = 12;
  const bw = W / boards;
  for (let i = 0; i <= boards; i++) {
    const x = Math.round(i * bw);
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(x, 0, 2, H);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(x + 2, 0, 1, H);
  }

  const tex = new CanvasTexture(cv);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.repeat.set(panelsWide, 1);
  tex.needsUpdate = true;
  texCache.set(key, tex);
  return tex;
}

function makeCedarTexture(style) {
  const key = 'cedar:' + style.id;
  if (texCache.has(key)) return texCache.get(key);
  const W = 512, H = 512;
  const cv = makeCanvas(W, H);
  const ctx = cv.getContext('2d');
  const base = style.c || [178, 126, 80];

  ctx.fillStyle = rgbStr(base);
  ctx.fillRect(0, 0, W, H);

  // Subtle vertical cedar grain lines and natural knots
  for (let x = 0; x < W; x += 2) {
    const wave = Math.sin(x * 0.17) * 8 + Math.cos(x * 0.43) * 5;
    ctx.fillStyle = rgbStr(base, wave);
    ctx.fillRect(x, 0, 2, H);
  }
  for (let i = 0; i < 180; i++) {
    const x = (i * 29) % W;
    const y = (i * 83) % H;
    const h = 45 + ((i * 61) % 210);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(65,32,12,0.11)' : 'rgba(255,232,195,0.07)';
    ctx.fillRect(x, y, 1 + (i % 2), h);
  }
  // Small cedar knots
  for (let i = 0; i < 5; i++) {
    const kx = 40 + ((i * 97) % (W - 80));
    const ky = 60 + ((i * 113) % (H - 120));
    ctx.fillStyle = 'rgba(72,38,16,0.22)';
    ctx.beginPath();
    ctx.ellipse(kx, ky, 5, 11, 0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new CanvasTexture(cv);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.needsUpdate = true;
  texCache.set(key, tex);
  return tex;
}

function makeChainLinkTexture(style, widthM, heightM) {
  const key = 'mesh:' + style.id + ':' + widthM.toFixed(2) + ':' + heightM.toFixed(2);
  if (texCache.has(key)) return texCache.get(key);
  const S = 256;
  const cv = makeCanvas(S, S);
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, S, S);

  const isBlack = (style.c && style.c[0] < 80);
  const wireMain = isBlack ? 'rgba(28,30,33,0.96)' : 'rgba(182,188,194,0.96)';
  const wireHi = isBlack ? 'rgba(76,80,86,0.7)' : 'rgba(235,240,245,0.85)';

  // 4x4 diamonds per tile (~2 inch diamond mesh)
  const step = S / 4;
  ctx.lineCap = 'square';

  const drawPass = (color, lw, ox, oy) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.beginPath();
    for (let i = -4; i <= 8; i++) {
      ctx.moveTo(i * step + ox, 0 + oy);
      ctx.lineTo(i * step + S + ox, S + oy);
      ctx.moveTo(i * step + ox, 0 + oy);
      ctx.lineTo(i * step - S + ox, S + oy);
    }
    ctx.stroke();
  };

  drawPass(wireMain, 5.5, 0, 0);
  drawPass(wireHi, 1.8, -1, -1);

  const tex = new CanvasTexture(cv);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  // Each tile is ~0.26m x 0.26m (4 diamonds * ~2.5" pitch)
  tex.repeat.set(Math.max(1, widthM / 0.26), Math.max(1, heightM / 0.26));
  tex.needsUpdate = true;
  texCache.set(key, tex);
  return tex;
}

function addBox(parent, w, h, d, mat, x, y, z, name = '') {
  const m = new Mesh(new BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  if (name) m.name = name;
  parent.add(m);
  return m;
}

function addCyl(parent, rTop, rBot, h, mat, x, y, z, rotZ = 0, segs = 12) {
  const m = new Mesh(new CylinderGeometry(rTop, rBot, h, segs), mat);
  m.position.set(x, y, z);
  if (rotZ) m.rotation.z = rotZ;
  parent.add(m);
  return m;
}

function addHardware(parent, xHinge, xLatch, H, zHalf, mat) {
  // Two hinges on hinge side + latch handle on latch side
  const y1 = Math.min(H * 0.24, 0.38);
  const y2 = H * 0.76;
  addBox(parent, 0.055, 0.045, zHalf * 2 + 0.025, mat, xHinge, y1, 0);
  addBox(parent, 0.055, 0.045, zHalf * 2 + 0.025, mat, xHinge, y2, 0);
  addBox(parent, 0.06, 0.13, zHalf * 2 + 0.032, mat, xLatch, H * 0.56, 0);
}

/**
 * Compute default panel count & total feet for a style.
 * @param {object} style - Style entry from YardView.ALL_STYLES
 * @param {number} panels - Number of standard fence panels (1, 2, or 3)
 * @param {boolean} gate - Include a 4 ft walk gate bay
 */
export function layoutInfo(style, panels = 2, gate = false) {
  const gapFt = style.gap || 8;
  const p = Math.max(1, Math.min(4, Math.round(panels || 2)));
  const gateFt = gate ? 4 : 0;
  return { gapFt, panels: p, gateFt, totalFt: p * gapFt + gateFt };
}

/**
 * Build a Three.js Scene containing the true-to-scale 3D fence section.
 * Ground is y = 0; fence is centered along X = 0, Z = 0.
 */
export function buildFenceScene(style, opts = {}) {
  const H = (opts.h || (style.hs && style.hs[0]) || 6) * FT;
  const panels = Math.max(1, Math.min(4, Math.round(opts.panels || 2)));
  const withGate = !!opts.gate;
  const gapFt = style.gap || 8;
  const bayW = gapFt * FT;
  const gateW = 4 * FT;
  const totalW = panels * bayW + (withGate ? gateW : 0);
  const x0 = -totalW / 2;

  const scene = new Scene();
  scene.name = 'FencePanda_' + style.id;
  const root = new Group();
  root.name = 'FenceSection';
  scene.add(root);

  const baseColor = new Color().setRGB(
    (style.c[0] || 180) / 255,
    (style.c[1] || 180) / 255,
    (style.c[2] || 180) / 255,
    SRGBColorSpace
  );

  const hwMat = new MeshStandardMaterial({
    color: new Color(0x1b1d20),
    roughness: 0.42,
    metalness: 0.65,
  });

  if (style.kind === 'vinyl') {
    const postW = 0.127; // 5" x 5" Homeland Vinyl post
    const railH = 0.14;  // 5.5" rail
    const railD = 0.051; // 2" thick
    const postMat = new MeshStandardMaterial({
      color: style.grain ? new Color(0xffffff) : baseColor,
      map: style.grain ? makeVinylTexture(style, 0.25) : null,
      roughness: 0.36,
      metalness: 0.02,
    });
    const capMat = new MeshStandardMaterial({
      color: style.grain ? baseColor.clone().multiplyScalar(0.92) : baseColor.clone().multiplyScalar(0.98),
      roughness: 0.32,
      metalness: 0.02,
    });
    const panelMat = new MeshStandardMaterial({
      color: new Color(0xffffff),
      map: makeVinylTexture(style, 1),
      roughness: 0.38,
      metalness: 0.02,
    });

    const addVinylPost = (x) => {
      const ph = H + 0.055;
      addBox(root, postW, ph, postW, postMat, x, ph / 2, 0, 'VinylPost');
      // New England / Pyramid cap
      addBox(root, postW + 0.022, 0.022, postW + 0.022, capMat, x, ph + 0.011, 0);
      addBox(root, postW + 0.004, 0.026, postW + 0.004, capMat, x, ph + 0.035, 0);
      addBox(root, postW * 0.55, 0.018, postW * 0.55, capMat, x, ph + 0.057, 0);
    };

    const addVinylBay = (bx0, w, isGate) => {
      const clearW = w - postW - (isGate ? 0.045 : 0);
      const cx = bx0 + w / 2;
      const botY = 0.06 + railH / 2;
      const topY = H - railH / 2 - 0.02;
      const infillH = topY - botY - railH;
      const infillY = (topY + botY) / 2;

      addBox(root, clearW, railH, railD, postMat, cx, botY, 0);
      addBox(root, clearW, railH, railD, postMat, cx, topY, 0);
      const pMat = isGate
        ? new MeshStandardMaterial({ color: 0xffffff, map: makeVinylTexture(style, 0.5), roughness: 0.38, metalness: 0.02 })
        : panelMat;
      addBox(root, clearW - (isGate ? 0.08 : 0), infillH, 0.026, pMat, cx, infillY, 0);

      if (isGate) {
        // Gate side stiles
        addBox(root, 0.055, H - 0.08, railD + 0.006, postMat, cx - clearW / 2 + 0.0275, H / 2 + 0.02, 0);
        addBox(root, 0.055, H - 0.08, railD + 0.006, postMat, cx + clearW / 2 - 0.0275, H / 2 + 0.02, 0);
        addHardware(root, bx0 + postW / 2 + 0.015, bx0 + w - postW / 2 - 0.015, H, railD / 2, hwMat);
      }
    };

    let cx = x0;
    addVinylPost(cx);
    for (let i = 0; i < panels; i++) {
      addVinylBay(cx, bayW, false);
      cx += bayW;
      addVinylPost(cx);
    }
    if (withGate) {
      addVinylBay(cx, gateW, true);
      cx += gateW;
      addVinylPost(cx);
    }
  } else if (style.kind === 'board') {
    // 4 ft or 6 ft Cedar privacy — dog-ear pickets, boxed cedar posts, 2 or 3 back rails
    const postW = 0.14; // 5.5" boxed cedar post
    const cedarTex = makeCedarTexture(style);
    const picketMat = new MeshStandardMaterial({ color: 0xffffff, map: cedarTex, roughness: 0.84, metalness: 0.0 });
    const picketMatAlt = new MeshStandardMaterial({ color: new Color(0xf2e6da), map: cedarTex, roughness: 0.86, metalness: 0.0 });
    const postMat = new MeshStandardMaterial({ color: new Color(0xebd8c5), map: cedarTex, roughness: 0.82, metalness: 0.0 });
    const railMat = new MeshStandardMaterial({ color: new Color(0xe0c8b0), map: cedarTex, roughness: 0.86, metalness: 0.0 });

    const addCedarPost = (x) => {
      const ph = H + 0.02;
      addBox(root, postW, ph, postW, postMat, x, ph / 2, -0.025, 'CedarPost');
      addBox(root, postW + 0.02, 0.024, postW + 0.02, postMat, x, ph + 0.012, -0.025);
    };

    const addCedarBay = (bx0, w, isGate) => {
      const margin = isGate ? postW / 2 + 0.022 : 0.0;
      const startX = bx0 + margin;
      const spanW = w - margin * 2;
      const cx = bx0 + w / 2;

      // Back rails (3 for 6 ft, 2 for 4 ft)
      const railYs = H > 1.5 ? [0.22, H * 0.52, H - 0.22] : [0.22, H - 0.22];
      for (const ry of railYs) {
        addBox(root, spanW, 0.089, 0.038, railMat, cx, ry, -0.024);
      }

      // Dog-ear pickets (5.5" wide = 0.14m with 4mm shadow gap)
      const pitch = 0.144;
      const count = Math.max(4, Math.round(spanW / pitch));
      const pw = spanW / count - 0.004;
      const bodyH = H - 0.065;
      for (let i = 0; i < count; i++) {
        const px = startX + (i + 0.5) * (spanW / count);
        const mat = (i % 3 === 1) ? picketMatAlt : picketMat;
        addBox(root, pw, bodyH, 0.019, mat, px, 0.03 + bodyH / 2, 0.015);
        // Dog-ear crown
        addBox(root, pw * 0.72, 0.035, 0.019, mat, px, 0.03 + bodyH + 0.0175, 0.015);
      }

      if (isGate) {
        // Gate Z-brace frame on back + black hinges/latch
        addBox(root, 0.07, H - 0.28, 0.036, railMat, startX + 0.035, H / 2, -0.024);
        addBox(root, 0.07, H - 0.28, 0.036, railMat, startX + spanW - 0.035, H / 2, -0.024);
        addHardware(root, bx0 + postW / 2 + 0.012, bx0 + w - postW / 2 - 0.012, H, 0.03, hwMat);
      }
    };

    let cx = x0;
    addCedarPost(cx);
    for (let i = 0; i < panels; i++) {
      addCedarBay(cx, bayW, false);
      cx += bayW;
      addCedarPost(cx);
    }
    if (withGate) {
      addCedarBay(cx, gateW, true);
      cx += gateW;
      addCedarPost(cx);
    }
  } else if (style.kind === 'rail') {
    // 4 ft or 5 ft Black Aluminum — Flat Top or Puppy Picket (6 ft bays)
    const postW = 0.051; // 2" x 2" aluminum post
    const railH = 0.032;
    const railD = 0.026;
    const picketW = 0.016; // 5/8" square picket
    const aluMat = new MeshStandardMaterial({
      color: baseColor,
      roughness: 0.30,
      metalness: 0.58,
    });

    const addAluPost = (x, heavy = false) => {
      const pw = heavy ? 0.064 : postW;
      const ph = H + 0.02;
      addBox(root, pw, ph, pw, aluMat, x, ph / 2, 0, 'AluPost');
      addBox(root, pw + 0.012, 0.012, pw + 0.012, aluMat, x, ph + 0.006, 0);
    };

    const addAluBay = (bx0, w, isGate) => {
      const gap = isGate ? 0.048 : postW / 2;
      const clearW = w - gap * 2;
      const cx = bx0 + w / 2;
      const botY = 0.08;
      const topY = H - railH / 2;
      const midTopY = H - 0.14;
      const puppyY = botY + 0.457; // 18" puppy picket zone

      // 3 standard horizontal rails (flush flat top, upper mid, bottom)
      addBox(root, clearW, railH, railD, aluMat, cx, topY, 0);
      addBox(root, clearW, railH, railD, aluMat, cx, midTopY, 0);
      addBox(root, clearW, railH, railD, aluMat, cx, botY, 0);

      if (style.puppy) {
        addBox(root, clearW, railH * 0.85, railD, aluMat, cx, puppyY, 0);
      }

      if (isGate) {
        // Gate vertical stiles
        addBox(root, 0.036, H - botY, 0.036, aluMat, cx - clearW / 2 + 0.018, (H + botY) / 2, 0);
        addBox(root, 0.036, H - botY, 0.036, aluMat, cx + clearW / 2 - 0.018, (H + botY) / 2, 0);
        addHardware(root, bx0 + 0.038, bx0 + w - 0.038, H, 0.022, hwMat);
      }

      // Vertical pickets (~4" on center)
      const count = Math.max(6, Math.round(clearW / 0.108));
      const step = clearW / count;
      const pH = topY - botY;
      for (let i = 1; i < count; i++) {
        const px = (cx - clearW / 2) + i * step;
        addBox(root, picketW, pH, picketW, aluMat, px, (topY + botY) / 2, 0);
      }
      if (style.puppy) {
        // Intermediate lower puppy pickets between every main picket
        const pupH = puppyY - botY;
        for (let i = 0; i < count; i++) {
          const px = (cx - clearW / 2) + (i + 0.5) * step;
          addBox(root, picketW * 0.9, pupH, picketW * 0.9, aluMat, px, (puppyY + botY) / 2, 0);
        }
      }
    };

    let cx = x0;
    addAluPost(cx, true);
    for (let i = 0; i < panels; i++) {
      addAluBay(cx, bayW, false);
      cx += bayW;
      addAluPost(cx, withGate && i === panels - 1);
    }
    if (withGate) {
      addAluBay(cx, gateW, true);
      cx += gateW;
      addAluPost(cx, true);
    }
  } else {
    // Chain link (kind === 'mesh', 10 ft bays, galvanized silver or black vinyl-coated)
    const isBlack = (style.c && style.c[0] < 80);
    const pipeMat = new MeshStandardMaterial({
      color: baseColor,
      roughness: isBlack ? 0.48 : 0.32,
      metalness: isBlack ? 0.35 : 0.78,
    });

    const addChainPost = (x, terminal = false) => {
      const r = terminal ? 0.030 : 0.024;
      const ph = H + (terminal ? 0.05 : 0.02);
      addCyl(root, r, r, ph, pipeMat, x, ph / 2, 0);
      addCyl(root, r * 0.7, r * 1.15, 0.035, pipeMat, x, ph + 0.017, 0);
    };

    const addMeshBay = (bx0, w, isGate) => {
      const inset = isGate ? 0.055 : 0.025;
      const clearW = w - inset * 2;
      const cx = bx0 + w / 2;
      const meshH = H - 0.06;

      // Top rail + bottom tension wire (or full tubular frame for gate)
      addCyl(root, 0.017, 0.017, clearW, pipeMat, cx, H - 0.02, 0, Math.PI / 2);
      addCyl(root, isGate ? 0.017 : 0.004, isGate ? 0.017 : 0.004, clearW, pipeMat, cx, 0.045, 0, Math.PI / 2);

      if (isGate) {
        addCyl(root, 0.017, 0.017, meshH, pipeMat, cx - clearW / 2, H / 2, 0);
        addCyl(root, 0.017, 0.017, meshH, pipeMat, cx + clearW / 2, H / 2, 0);
        addHardware(root, bx0 + 0.038, bx0 + w - 0.038, H, 0.025, hwMat);
      }

      const meshMat = new MeshStandardMaterial({
        color: 0xffffff,
        map: makeChainLinkTexture(style, clearW, meshH),
        transparent: true,
        alphaTest: 0.28,
        roughness: isBlack ? 0.5 : 0.35,
        metalness: isBlack ? 0.3 : 0.7,
        side: DoubleSide,
      });
      const plane = new Mesh(new PlaneGeometry(clearW, meshH), meshMat);
      plane.position.set(cx, 0.045 + meshH / 2, 0);
      plane.name = isGate ? 'ChainLinkGateMesh' : 'ChainLinkMesh';
      root.add(plane);
    };

    let cx = x0;
    addChainPost(cx, true);
    for (let i = 0; i < panels; i++) {
      addMeshBay(cx, bayW, false);
      cx += bayW;
      addChainPost(cx, i === panels - 1);
    }
    if (withGate) {
      addMeshBay(cx, gateW, true);
      cx += gateW;
      addChainPost(cx, true);
    }
  }

  return { scene, widthM: totalW, heightM: H, layout: layoutInfo(style, panels, withGate) };
}

export async function exportFenceGLB(style, opts = {}) {
  const { scene, widthM, heightM, layout } = buildFenceScene(style, opts);
  const exporter = new GLTFExporter();
  const ab = await exporter.parseAsync(scene, { binary: true });
  return {
    bytes: new Uint8Array(ab),
    blob: new Blob([ab], { type: 'model/gltf-binary' }),
    widthM,
    heightM,
    layout,
  };
}

export async function exportFenceUSDZ(style, opts = {}) {
  const { scene, widthM, heightM, layout } = buildFenceScene(style, opts);
  const exporter = new USDZExporter();
  const bytes = await exporter.parseAsync(scene);
  return {
    bytes,
    blob: new Blob([bytes], { type: 'model/vnd.usdz+zip' }),
    widthM,
    heightM,
    layout,
  };
}
