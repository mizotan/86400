/* 86400 Chronos — Real Canvas Engine Bundle (Zero shadowBlur) */


/* === renderer-utils.js === */

/* ==========================================================================
   86400 — Shared Canvas Rendering Engine v13.2 (renderer.js)
   Refinements over v11:
   - Removed stray lower-glass parenthesis-like bounce-light arcs in _drawGlassFront.
   - Upgraded NIXIE socket pins with machined base collars, contact AO, tapered
     chamfered tips, high-contrast brass/gold specular gradients, and tip rim glints.
   - Cleaned up constructor initialization order.
   - Preserves v11 refinements:
   - New Paid Material `MERCURY` (Liquid Chrome): Convex meniscus (non-wetting
     dark gap), 7-stop studio chrome reflection, 1Hz heavy spherical drop with
     damped coalescence wobble & platinum contact flash, 0:00 pearl-split &
     re-coalescence flip, and satin gunmetal frame.
   - New Paid Material `AQUA` (Luminous Water): Concave double-band meniscus,
     translucent body revealing background starfield, breathing bottom caustics,
     upper-wall micro condensation, 1Hz necking prism drop with capillary wave &
     micro-bubbles, 0:00 rising champagne bubble aftermath, and clear silver frame.
   - Preserves v10 refinements:
   - Decoupled Background Engine: Separated `skin` (hourglass unit) and
     `background` (8 modes: pure_black, studio_vignette, time_flow,
     constellation_3d, caustics, celestial_drift, silk_veil, gallery_spot).
     100% backward-compatible when `background` is omitted.
   - CONSTELLATION 3D (Paid Flagship): 7-cluster 160-node 3D perspective
     starfield with zero-GC Float32Array buffers, 2-pass batched edges,
     3-bucket depth rendering, 1-minute active cluster drift, and 0:00 spin
     acceleration (no text/console chrome).
   - Skin-Harmonized Color Matrix & Hourly Subtle Pulse across all dynamic BGs.
   - Preserves v9 refinements:
   - Ultra-Fine Nixie Sand Rim Plasma: Refined NIXIE upper sand rim
     (7.5/3.2/1.1 -> 2.0/0.9/0.50) and lower sand mound crest
     (8.5/3.4/1.15 -> 2.4/1.0/0.55) to delicate hairline filaments matching
     the needle-tip waist and 1-dot grain scale.
   - Preserves v8 refinements:
   - Micro-Scale Particles: Reduced ambient dust (0.30-0.65px), crystal glints
     (0.40-0.75px), 0:00 dissolve motes (0.40-0.85px + half bloom), and pointer
     trails (0.45-0.90px) for refined luxury scale.
   - Still Landing & Pinpoint Contact Flash: Removed lower sand mound crater
     wobble, ellipse ripple ring, rebound sparks, fines, and surface creep.
     Replaced with a quiet, pinpoint contact glint (1.2px core, 4-6px soft
     micro-glow) at the moment the 1-dot grain touches the apex.
   - Preserves v7 refinements:
   - Ultra-Fine Needle-Tip Capillary Waist (waistX: 2.2, inner bore: 1.8):
     Sharpened lower bulb curve (control y=-22) to eliminate tubular neck,
     dynamically tapered glass wall/negative-fill thickness at the waist to
     prevent black crush, and aligned orifice sand tip & pinpoint caustics.
   - Preserves v6 refinements:
   - 1-Dot Falling Grain & Delicate Effect Mode: Replaced stretched ellipse
     with a razor-sharp 1-dot luminous core, ultra-fine 0.65px light trail,
     compact micro-bloom, and matching 1-dot surface creep/spark motes.
   - Preserves v5 refinements:
   - Tapered Orifice Tip: Replaced flat horizontal bottom cut of upper sand
     with a curved droplet/inverted-cone tip tucked cleanly into the waist
     (y = 0), seamlessly feeding the 1Hz Pendular Hold -> Pinch-Off -> Fall.
   - 0:00 Luminous Dissolve & Recondensation Flip:
       * 0..55 deg   : Sand volume dissolves smoothly into luminous micro-grains
       * 55..180 deg : Swirling gold/plasma particles migrate cleanly toward the
                       new upper chamber inside the crystal glass
       * 180->0 lock : Particle local coords invert (-x, -y) for zero-warp
                       continuity; sand recondenses quietly into the upper bulb
                       as the mechanical latch clicks
   - Preserves all v3/v4 optical glass, 7-stop metal, walnut inlay, Nixie
     3-layer additive plasma, stratification, edge granularity & 3-tier pools.
   - 100% API compatible with index.html, clock.html, settings.html
   ========================================================================== */

(function (global) {
  "use strict";

  const SECONDS_PER_DAY = 86400;
  const TWO_PI = Math.PI * 2;
  const DEG_TO_RAD = Math.PI / 180;
  const GEAR_MODULE = 3.2; // Exact pitch module for 72 : 54 : 36 : 27 meshing

  // Strict particle pool caps
  const MAX_DUST = 28;
  const MAX_GLINTS = 28;
  const MAX_CREEP = 24;
  const MAX_IMPACT = 16;
  const MAX_DISSOLVE = 60;

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpRgb(c1, c2, t) {
    return [
      Math.round(lerp(c1[0], c2[0], t)),
      Math.round(lerp(c1[1], c2[1], t)),
      Math.round(lerp(c1[2], c2[2], t))
    ];
  }

  function rgbStr(c, a) {
    return a === undefined
      ? "rgb(" + c[0] + "," + c[1] + "," + c[2] + ")"
      : "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a.toFixed(3) + ")";
  }

  function hslToRgb(h, s, l) {
    const hh = (((h % 360) + 360) % 360) / 360;
    const ss = clamp(s, 0, 1);
    const ll = clamp(l, 0, 1);
    if (ss === 0) {
      const v = Math.round(ll * 255);
      return [v, v, v];
    }
    const q = ll < 0.5 ? ll * (1 + ss) : ll + ss - ll * ss;
    const p = 2 * ll - q;
    const hue2rgb = function (t) {
      let tt = t;
      if (tt < 0) tt += 1;
      if (tt > 1) tt -= 1;
      if (tt < 1 / 6) return p + (q - p) * 6 * tt;
      if (tt < 1 / 2) return q;
      if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
      return p;
    };
    return [
      Math.round(hue2rgb(hh + 1 / 3) * 255),
      Math.round(hue2rgb(hh) * 255),
      Math.round(hue2rgb(hh - 1 / 3) * 255)
    ];
  }

  // 3-Tone Cosmic Harmony with Luxury Hue-Adaptive Desaturation Guard
  // Prevents harsh neon/gaming-PC saturation in lime, magenta, and pure-red bands
  // while keeping sapphire/cyan/amber/amethyst jewel-like across 0..360 deg.
  function getCosmosPalette(hue) {
    const h = (((typeof hue === "number" && !isNaN(hue) ? hue : 200) % 360) + 360) % 360;
    const angDist = function (a, b) {
      let d = Math.abs(a - b) % 360;
      return d > 180 ? 360 - d : d;
    };
    const gauss = function (center, sigma) {
      const d = angDist(h, center) / sigma;
      return Math.exp(-0.5 * d * d);
    };
    const limeDamp = gauss(108, 34);     // Fluorescent lime/green -> deep jade/emerald
    const magentaDamp = gauss(318, 28);  // Neon hot-pink -> amethyst/rosewood
    const redDamp = gauss(4, 24);        // Alarm red -> garnet/ruby

    const satGuard = clamp(1.0 - (limeDamp * 0.28 + magentaDamp * 0.22 + redDamp * 0.18), 0.64, 1.0);
    const lumShift = -(limeDamp * 0.065 + magentaDamp * 0.04 + redDamp * 0.045);

    const main   = hslToRgb(h, 0.86 * satGuard, clamp(0.56 + lumShift, 0.44, 0.58));
    const bright = hslToRgb((h - 8 + 360) % 360, 0.82 * satGuard, clamp(0.79 + lumShift * 0.5, 0.72, 0.81));
    const deep   = hslToRgb((h + 28) % 360, 0.76 * satGuard, clamp(0.28 + lumShift * 0.4, 0.22, 0.30));
    const outer  = hslToRgb((h + 62) % 360, 0.70 * satGuard, clamp(0.36 + lumShift * 0.4, 0.28, 0.38));
    const dark   = hslToRgb((h + 38) % 360, 0.72 * satGuard, 0.11);
    const spark  = hslToRgb((h + 148) % 360, 0.72 * satGuard, 0.84);
    const csv = function (c) { return c[0] + "," + c[1] + "," + c[2]; };
    return {
      main, bright, deep, outer, dark, spark,
      mainCsv: csv(main),
      brightCsv: csv(bright),
      outerCsv: csv(outer),
      deepCsv: csv(deep),
      sparkCsv: csv(spark)
    };
  }

  // Crisp 4-point star lens flare (zero shadowBlur)
  function drawCrossLensFlare(ctx, x, y, armLen, colCore, colTint, alpha) {
    if (alpha <= 0.01 || armLen <= 1) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.translate(x, y);

    // Horizontal & vertical razor flare beams
    const drawBeam = function (len, thick, aMult) {
      const g = ctx.createLinearGradient(-len, 0, len, 0);
      g.addColorStop(0.00, "rgba(" + colTint + ",0)");
      g.addColorStop(0.32, "rgba(" + colTint + "," + (alpha * 0.42 * aMult).toFixed(3) + ")");
      g.addColorStop(0.50, "rgba(" + colCore + "," + (alpha * 0.96 * aMult).toFixed(3) + ")");
      g.addColorStop(0.68, "rgba(" + colTint + "," + (alpha * 0.42 * aMult).toFixed(3) + ")");
      g.addColorStop(1.00, "rgba(" + colTint + ",0)");
      ctx.strokeStyle = g;
      ctx.lineWidth = thick;
      ctx.beginPath();
      ctx.moveTo(-len, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();
    };

    drawBeam(armLen, 1.05, 1.0);
    ctx.rotate(Math.PI / 2);
    drawBeam(armLen * 1.18, 1.15, 1.0);
    // Subtle diagonal 45-deg micro rays
    ctx.rotate(Math.PI / 4);
    drawBeam(armLen * 0.44, 0.65, 0.55);
    ctx.rotate(Math.PI / 2);
    drawBeam(armLen * 0.44, 0.65, 0.55);

    ctx.restore();
  }

  // Heavy mechanical easing (zero bounce): weighted start -> smooth glide -> firm lock
  function easeMechanicalFlip(t) {
    const x = clamp(t, 0, 1);
    return x < 0.5
      ? 8 * x * x * x * x
      : 1 - Math.pow(-2 * x + 2, 4) / 2;
  }

  // Quiet cubic-bezier(0.22, 1, 0.36, 1) approximation
  function easeOutQuint(t) {
    const x = clamp(t, 0, 1);
    return 1 - Math.pow(1 - x, 4);
  }

  function easeInOutSine(t) {
    const x = clamp(t, 0, 1);
    return -(Math.cos(Math.PI * x) - 1) / 2;
  }

  // Exact meshed rotation angle for driven gear B from driving gear A
  function getMeshedAngle(thetaA, teethA, teethB, phi) {
    return phi + Math.PI - (Math.PI - teethA * (phi - thetaA)) / teethB;
  }

  // Inverse-square 3-layer additive bloom helper (zero shadowBlur)
  function drawInverseSquareBloom(ctx, x, y, rCore, rMid, rHalo, colCore, colMid, colHalo, intensity) {
    const m = clamp(intensity === undefined ? 1 : intensity, 0, 2);
    if (m <= 0.005) return;

    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    if (rHalo > 0) {
      const gHalo = ctx.createRadialGradient(x, y, 0, x, y, rHalo);
      gHalo.addColorStop(0, "rgba(" + colHalo + "," + (0.14 * m).toFixed(3) + ")");
      gHalo.addColorStop(0.55, "rgba(" + colHalo + "," + (0.045 * m).toFixed(3) + ")");
      gHalo.addColorStop(1, "rgba(" + colHalo + ",0)");
      ctx.fillStyle = gHalo;
      ctx.beginPath();
      ctx.arc(x, y, rHalo, 0, TWO_PI);
      ctx.fill();
    }

    if (rMid > 0) {
      const gMid = ctx.createRadialGradient(x, y, 0, x, y, rMid);
      gMid.addColorStop(0, "rgba(" + colMid + "," + (0.56 * m).toFixed(3) + ")");
      gMid.addColorStop(0.45, "rgba(" + colMid + "," + (0.20 * m).toFixed(3) + ")");
      gMid.addColorStop(1, "rgba(" + colMid + ",0)");
      ctx.fillStyle = gMid;
      ctx.beginPath();
      ctx.arc(x, y, rMid, 0, TWO_PI);
      ctx.fill();
    }

    if (rCore > 0) {
      const gCore = ctx.createRadialGradient(x, y, 0, x, y, rCore);
      gCore.addColorStop(0, "rgba(" + colCore + "," + Math.min(1, 0.94 * m).toFixed(3) + ")");
      gCore.addColorStop(0.6, "rgba(" + colCore + "," + (0.38 * m).toFixed(3) + ")");
      gCore.addColorStop(1, "rgba(" + colCore + ",0)");
      ctx.fillStyle = gCore;
      ctx.beginPath();
      ctx.arc(x, y, rCore, 0, TWO_PI);
      ctx.fill();
    }

    ctx.restore();
  }

  // Time-of-day palette interpolation for FLOW skin (muted chic aesthetic)
  const FLOW_PALETTES = [
    { h: 0,  bgTop: [4, 7, 15],    bgBot: [1, 2, 6],    waveA: [148, 178, 218], waveB: [216, 190, 138] },
    { h: 6,  bgTop: [14, 21, 36],  bgBot: [5, 8, 16],   waveA: [184, 206, 236], waveB: [232, 200, 158] },
    { h: 12, bgTop: [12, 22, 38],  bgBot: [4, 9, 18],   waveA: [170, 204, 238], waveB: [222, 212, 188] },
    { h: 18, bgTop: [24, 17, 26],  bgBot: [6, 7, 14],   waveA: [224, 168, 140], waveB: [176, 158, 208] },
    { h: 22, bgTop: [6, 10, 20],   bgBot: [2, 4, 9],    waveA: [148, 178, 218], waveB: [216, 190, 138] },
    { h: 24, bgTop: [4, 7, 15],    bgBot: [1, 2, 6],    waveA: [148, 178, 218], waveB: [216, 190, 138] }
  ];

  function getFlowPalette(hourFloat) {
    const h = ((hourFloat % 24) + 24) % 24;
    for (let i = 0; i < FLOW_PALETTES.length - 1; i++) {
      const a = FLOW_PALETTES[i];
      const b = FLOW_PALETTES[i + 1];
      if (h >= a.h && h <= b.h) {
        const t = (h - a.h) / Math.max(0.0001, b.h - a.h);
        return {
          bgTop: lerpRgb(a.bgTop, b.bgTop, t),
          bgBot: lerpRgb(a.bgBot, b.bgBot, t),
          waveA: lerpRgb(a.waveA, b.waveA, t),
          waveB: lerpRgb(a.waveB, b.waveB, t)
        };
      }
    }
    return FLOW_PALETTES[0];
  }

  // Skin-harmonized color matrix for decoupled backgrounds
  const BG_SKIN_PALETTES = Object.freeze({
    plain:     { base: "#000000", primary: [200, 206, 216], accent: [224, 230, 240] },
    flow:      { base: "#03060c", primary: [156, 184, 222], accent: [224, 204, 160] },
    astrolabe: { base: "#000000", primary: [216, 190, 138], accent: [250, 236, 202] },
    nixie:     { base: "#000000", primary: [218, 92, 24],   accent: [255, 196, 124] },
    mercury:   { base: "#020305", primary: [186, 198, 214], accent: [244, 248, 255] },
    aqua:      { base: "#02070c", primary: [124, 186, 212], accent: [216, 244, 255] },
    cosmos:    { base: "#01030a", primary: [68, 154, 255],  accent: [186, 236, 255] }
  });

  function getBgPalette(skin) {
    return BG_SKIN_PALETTES[skin] || BG_SKIN_PALETTES.flow;
  }

  function resolveBackgroundId(bg, skin) {
    if (bg && bg !== "auto") return bg;
    if (skin === "plain") return "studio_vignette";
    if (skin === "flow") return "time_flow";
    return "pure_black";
  }

  function createCausticsTile() {
    const size = 128;
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");
    const img = ctx.createImageData(size, size);
    const data = img.data;
    for (let y = 0; y < size; y++) {
      const ny = (y / size) * TWO_PI;
      for (let x = 0; x < size; x++) {
        const nx = (x / size) * TWO_PI;
        const v1 = Math.sin(nx * 2 + Math.cos(ny * 2));
        const v2 = Math.cos(ny * 3 - Math.sin(nx * 2));
        const v3 = Math.sin((nx + ny) * 2);
        const ridge = 1 - Math.abs((v1 + v2 + v3) / 3);
        const val = Math.pow(clamp(ridge, 0, 1), 4.2);
        const idx = (y * size + x) * 4;
        data[idx] = 255;
        data[idx + 1] = 255;
        data[idx + 2] = 255;
        data[idx + 3] = Math.round(val * 255);
      }
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }

  function createSlateNoiseTile() {
    const size = 96;
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");
    let seed = 86401;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }
    for (let i = 0; i < 900; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const bright = rand() > 0.5;
      const a = 0.015 + rand() * 0.02;
      ctx.fillStyle = bright
        ? "rgba(255,255,255," + a.toFixed(3) + ")"
        : "rgba(0,0,0," + (a * 1.4).toFixed(3) + ")";
      ctx.fillRect(x, y, 1 + rand() * 1.5, 1);
    }
    return c;
  }


  /* ========================================================================
     Strictly Top-Bottom & Left-Right Symmetrical Hourglass Geometry
     Unit coordinate system: center (0, 0), height = -224 .. +224
     ======================================================================== */
  const UNIT = Object.freeze({
    capOuterX: 114,
    capOuterY: 218,
    capInnerY: 192,
    pillarX: 96,
    glassTopY: 190,
    bulbMaxX: 82,
    bulbPeakY: 118,
    waistX: 2.2,
    wallThick: 4.5
  });

  function evalCubic(p0, p1, p2, p3, t) {
    const mt = 1 - t;
    const mt2 = mt * mt;
    const t2 = t * t;
    return {
      x: mt2 * mt * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t2 * t * p3.x,
      y: mt2 * mt * p0.y + 3 * mt2 * t * p1.y + 3 * mt * t2 * p2.y + t2 * t * p3.y
    };
  }

  function buildSymmetricalGeometry(shape) {
    const kind = shape || "classic";
    const upperRight = [];
    let bulbScale = 1.0;

    if (kind === "diamond") {
      // Octahedral crystal facet silhouette (sharp straight planes meeting at shoulder y=-110)
      bulbScale = 1.02;
      const topPt = { x: 42, y: -UNIT.glassTopY };
      const shPt  = { x: 84, y: -110 };
      const wstPt = { x: UNIT.waistX, y: 0 };
      for (let i = 0; i <= 24; i++) {
        const t = i / 24;
        upperRight.push({ x: lerp(topPt.x, shPt.x, t), y: lerp(topPt.y, shPt.y, t) });
      }
      for (let i = 1; i <= 40; i++) {
        const t = i / 40;
        upperRight.push({ x: lerp(shPt.x, wstPt.x, t), y: lerp(shPt.y, wstPt.y, t) });
      }
    } else if (kind === "orb") {
      // Twin spherical glass orbs meeting at the capillary waist
      bulbScale = 1.03;
      const seg1 = [
        { x: 46, y: -UNIT.glassTopY },
        { x: 74, y: -UNIT.glassTopY + 14 },
        { x: 85, y: -134 },
        { x: 85, y: -96 }
      ];
      const seg2 = [
        { x: 85, y: -96 },
        { x: 85, y: -44 },
        { x: 52, y: -6 },
        { x: UNIT.waistX, y: 0 }
      ];
      for (let i = 0; i <= 24; i++) upperRight.push(evalCubic(seg1[0], seg1[1], seg1[2], seg1[3], i / 24));
      for (let i = 1; i <= 40; i++) upperRight.push(evalCubic(seg2[0], seg2[1], seg2[2], seg2[3], i / 40));
    } else if (kind === "slim") {
      // Sleek architectural teardrop silhouette
      bulbScale = 0.74;
      const seg1 = [
        { x: 40, y: -UNIT.glassTopY },
        { x: 55, y: -UNIT.glassTopY + 20 },
        { x: 61, y: -144 },
        { x: 61, y: -120 }
      ];
      const seg2 = [
        { x: 61, y: -120 },
        { x: 61, y: -74 },
        { x: UNIT.waistX + 2.6, y: -24 },
        { x: UNIT.waistX, y: 0 }
      ];
      for (let i = 0; i <= 24; i++) upperRight.push(evalCubic(seg1[0], seg1[1], seg1[2], seg1[3], i / 24));
      for (let i = 1; i <= 40; i++) upperRight.push(evalCubic(seg2[0], seg2[1], seg2[2], seg2[3], i / 40));
    } else {
      // Classic pear / timeless hourglass curve
      bulbScale = 1.0;
      const seg1 = [
        { x: 54, y: -UNIT.glassTopY },
        { x: 75, y: -UNIT.glassTopY + 18 },
        { x: UNIT.bulbMaxX, y: -UNIT.bulbPeakY - 26 },
        { x: UNIT.bulbMaxX, y: -UNIT.bulbPeakY }
      ];
      const seg2 = [
        { x: UNIT.bulbMaxX, y: -UNIT.bulbPeakY },
        { x: UNIT.bulbMaxX, y: -UNIT.bulbPeakY + 46 },
        { x: UNIT.waistX + 2.8, y: -22 },
        { x: UNIT.waistX, y: 0 }
      ];
      for (let i = 0; i <= 24; i++) upperRight.push(evalCubic(seg1[0], seg1[1], seg1[2], seg1[3], i / 24));
      for (let i = 1; i <= 40; i++) upperRight.push(evalCubic(seg2[0], seg2[1], seg2[2], seg2[3], i / 40));
    }

    const outerRight = upperRight.slice();
    for (let i = upperRight.length - 2; i >= 0; i--) {
      outerRight.push({ x: upperRight[i].x, y: -upperRight[i].y });
    }

    const negFillRight = outerRight.map(function (p) {
      const waistFactor = Math.exp(-Math.pow(p.y / 30, 2));
      const inset = lerp(2.0, 0.65, waistFactor);
      return {
        x: Math.max(1.25, p.x - inset),
        y: clamp(p.y, -(UNIT.glassTopY - 1.5), UNIT.glassTopY - 1.5)
      };
    });

    const innerRight = outerRight.map(function (p) {
      const waistFactor = Math.exp(-Math.pow(p.y / 30, 2));
      const inset = lerp(UNIT.wallThick, 1.30, waistFactor);
      return {
        x: Math.max(0.90, p.x - inset),
        y: clamp(p.y, -(UNIT.glassTopY - 3.0), UNIT.glassTopY - 3.0)
      };
    });

    function getInnerHalfW(y) {
      const ay = clamp(Math.abs(y), 0, UNIT.glassTopY - 3.0);
      for (let i = 0; i < upperRight.length - 1; i++) {
        const y0 = -upperRight[i].y;
        const y1 = -upperRight[i + 1].y;
        if (ay <= y0 && ay >= y1) {
          const t = (y0 - ay) / Math.max(0.0001, y0 - y1);
          return lerp(innerRight[i].x, innerRight[i + 1].x, t);
        }
      }
      return 0.90;
    }

    // Deterministic edge-granularity dots along the inner glass wall
    const edgeDots = [];
    let seed = 31337;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }
    for (let y = -184; y <= 184; y += 3) {
      if (Math.abs(y) < 8) continue;
      const hw = getInnerHalfW(y);
      [-1, 1].forEach(function (side) {
        const jitterX = rand() * 2.2;
        const jitterY = (rand() - 0.5) * 2.4;
        edgeDots.push({
          x: side * (hw - 0.6 - jitterX),
          y: y + jitterY,
          r: 0.65 + rand() * 0.62,
          bright: rand() > 0.42,
          a: 0.34 + rand() * 0.30
        });
      });
    }

    // Precompute exact 3D volume-conservation CDF tables (pi * r(y)^2 integration)
    // Upper chamber fills from narrow waist (y=0) upward to -upperRefH
    // Lower chamber fills from wide base (y=lowerBaseY) upward to lowerBaseY - lowerRefH
    const VOL_STEPS = 128;
    const upperRefH = UNIT.glassTopY - 26;
    const lowerBaseY = UNIT.glassTopY - 3;
    const lowerRefH = UNIT.glassTopY - 26;
    const upperCdf = new Float32Array(VOL_STEPS + 1);
    const lowerCdf = new Float32Array(VOL_STEPS + 1);

    let accU = 0;
    let accL = 0;
    let prevRU = getInnerHalfW(0);
    let prevRL = getInnerHalfW(lowerBaseY);
    for (let i = 1; i <= VOL_STEPS; i++) {
      const f = i / VOL_STEPS;
      const rU = getInnerHalfW(-f * upperRefH);
      const rL = getInnerHalfW(lowerBaseY - f * lowerRefH);
      accU += 0.5 * (prevRU * prevRU + rU * rU);
      accL += 0.5 * (prevRL * prevRL + rL * rL);
      upperCdf[i] = accU;
      lowerCdf[i] = accL;
      prevRU = rU;
      prevRL = rL;
    }
    const invU = accU > 0 ? 1 / accU : 1;
    const invL = accL > 0 ? 1 / accL : 1;
    for (let i = 1; i <= VOL_STEPS; i++) {
      upperCdf[i] *= invU;
      lowerCdf[i] *= invL;
    }
    upperCdf[VOL_STEPS] = 1;
    lowerCdf[VOL_STEPS] = 1;

    function invertCdf(cdf, volFrac, maxH) {
      const v = clamp(volFrac, 0, 1);
      if (v <= 0) return 0;
      if (v >= 1) return maxH;
      let lo = 0;
      let hi = VOL_STEPS;
      while (lo + 1 < hi) {
        const mid = (lo + hi) >> 1;
        if (cdf[mid] < v) lo = mid;
        else hi = mid;
      }
      const v0 = cdf[lo];
      const v1 = cdf[hi];
      const t = v1 > v0 ? (v - v0) / (v1 - v0) : 0;
      return ((lo + t) / VOL_STEPS) * maxH;
    }

    function getUpperFillHeight(remainingFrac, maxH) {
      return invertCdf(upperCdf, remainingFrac, maxH !== undefined ? maxH : upperRefH);
    }
    function getLowerFillHeight(progressFrac, maxH) {
      return invertCdf(lowerCdf, progressFrac, maxH !== undefined ? maxH : lowerRefH);
    }

    return {
      shape: kind,
      bulbScale: bulbScale,
      outerRight: outerRight,
      negFillRight: negFillRight,
      innerRight: innerRight,
      getInnerHalfW: getInnerHalfW,
      edgeDots: edgeDots,
      getUpperFillHeight: getUpperFillHeight,
      getLowerFillHeight: getLowerFillHeight
    };
  }

  const GEOMS = Object.freeze({
    classic: buildSymmetricalGeometry("classic"),
    diamond: buildSymmetricalGeometry("diamond"),
    orb:     buildSymmetricalGeometry("orb"),
    slim:    buildSymmetricalGeometry("slim")
  });
  const GEOM = GEOMS.classic;

  /* ========================================================================
     Offscreen Procedural Texture Generators (cached once)
     ======================================================================== */
  function createSandTexture(skin) {
    const size = 96;
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");

    let seed = skin === "nixie" ? 419 : skin === "astrolabe" ? 733 : 211;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }

    const darkCol =
      skin === "nixie"
        ? "rgba(58, 12, 0, "
        : skin === "flow"
          ? "rgba(58, 49, 34, "
          : "rgba(52, 38, 16, ";

    const lightCol =
      skin === "nixie"
        ? "rgba(255, 224, 168, "
        : skin === "flow"
          ? "rgba(255, 248, 232, "
          : "rgba(255, 242, 204, ";

    for (let i = 0; i < 1500; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 0.5 + rand() * 0.85;
      const isBright = rand() > 0.54;
      const a = isBright ? 0.09 + rand() * 0.22 : 0.11 + rand() * 0.25;
      ctx.fillStyle = (isBright ? lightCol : darkCol) + a.toFixed(3) + ")";
      ctx.fillRect(x, y, r, r);
    }

    for (let i = 0; i < 52; i++) {
      const x = rand() * size;
      const y = rand() * size;
      ctx.fillStyle = lightCol + (0.38 + rand() * 0.36).toFixed(3) + ")";
      ctx.fillRect(x, y, 1.1, 1.1);
    }

    return c;
  }

  function createWalnutTexture() {
    const w = 160;
    const h = 48;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");

    const baseG = ctx.createLinearGradient(0, 0, w, 0);
    baseG.addColorStop(0, "#170f0a");
    baseG.addColorStop(0.25, "#261911");
    baseG.addColorStop(0.52, "#2d1e14");
    baseG.addColorStop(0.78, "#21150e");
    baseG.addColorStop(1, "#160e09");
    ctx.fillStyle = baseG;
    ctx.fillRect(0, 0, w, h);

    let seed = 9137;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }

    for (let i = 0; i < 18; i++) {
      const yBase = (i / 18) * h + (rand() - 0.5) * 3.5;
      const amp = 1.2 + rand() * 2.8;
      const freq = 0.025 + rand() * 0.035;
      const phase = rand() * TWO_PI;
      const alpha = 0.28 + rand() * 0.26;

      ctx.strokeStyle = "rgba(14, 9, 6, " + (alpha * 0.45).toFixed(3) + ")";
      ctx.lineWidth = 2.2 + rand() * 1.4;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 6) {
        const y = yBase + Math.sin(x * freq + phase) * amp;
        if (x === 0) ctx.moveTo(x, y + 0.7);
        else ctx.lineTo(x, y + 0.7);
      }
      ctx.stroke();

      ctx.strokeStyle = "rgba(18, 12, 8, " + alpha.toFixed(3) + ")";
      ctx.lineWidth = 0.7 + rand() * 0.7;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 6) {
        const y = yBase + Math.sin(x * freq + phase) * amp;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    ctx.fillStyle = "rgba(9, 6, 4, 0.46)";
    for (let i = 0; i < 190; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const len = 2.5 + rand() * 7.5;
      ctx.fillRect(x, y, len, 0.75);
    }

    return c;
  }

  function createHexMeshTile() {
    const c = document.createElement("canvas");
    const r = 6.0;
    const dx = r * 1.5;
    const dy = r * Math.sqrt(3);
    c.width = Math.round(dx * 2);
    c.height = Math.round(dy);
    const ctx = c.getContext("2d");

    ctx.strokeStyle = "rgba(255, 156, 74, 0.62)";
    ctx.lineWidth = 0.7;

    function hex(cx, cy) {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }

    hex(0, 0);
    hex(dx * 2, 0);
    hex(0, dy);
    hex(dx * 2, dy);
    hex(dx, dy / 2);
    return c;
  }

  function createBrushedMetalPattern() {
    const c = document.createElement("canvas");
    c.width = 96;
    c.height = 32;
    const ctx = c.getContext("2d");
    for (let y = 0; y < 32; y += 1) {
      const n = ((y * 29 + 7) % 13) / 13;
      const a = 0.025 + n * 0.042;
      ctx.fillStyle = y % 2 === 0
        ? "rgba(255, 255, 255, " + a.toFixed(3) + ")"
        : "rgba(0, 0, 0, " + (a * 1.25).toFixed(3) + ")";
      ctx.fillRect(0, y, 96, 1);
    }
    return c;
  }

  function createMatteGrainTile() {
    const size = 96;
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");
    let seed = 48271;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }
    for (let i = 0; i < 1600; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const bright = rand() > 0.5;
      const a = 0.018 + rand() * 0.038;
      ctx.fillStyle = bright
        ? "rgba(255, 255, 255, " + a.toFixed(3) + ")"
        : "rgba(0, 0, 0, " + (a * 1.45).toFixed(3) + ")";
      ctx.fillRect(x, y, 1.0, 1.0);
    }
    return c;
  }

  /* ========================================================================
     Hairline Filigree Gear Drawer (Astrolabe & 0:00 Flip)
     ======================================================================== */
  function drawFiligreeGear(ctx, x, y, teeth, angle, alpha, strokeColor, spokes) {
    if (alpha <= 0.005) return;
    const rPitch = (teeth * GEAR_MODULE) / 2;
    const rRoot = rPitch - GEAR_MODULE * 0.9;
    const rTip = rPitch + GEAR_MODULE * 0.85;
    const rRimIn = rRoot * 0.84;
    const rHub = rRoot * 0.28;
    const step = TWO_PI / teeth;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 0.95;

    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a = i * step;
      const a0 = a - step * 0.5;
      const aRL = a - step * 0.28;
      const aTL = a - step * 0.14;
      const aTR = a + step * 0.14;
      const aRR = a + step * 0.28;

      if (i === 0) ctx.moveTo(Math.cos(a0) * rRoot, Math.sin(a0) * rRoot);
      else ctx.lineTo(Math.cos(a0) * rRoot, Math.sin(a0) * rRoot);

      ctx.lineTo(Math.cos(aRL) * rRoot, Math.sin(aRL) * rRoot);
      ctx.lineTo(Math.cos(aTL) * rTip, Math.sin(aTL) * rTip);
      ctx.lineTo(Math.cos(aTR) * rTip, Math.sin(aTR) * rTip);
      ctx.lineTo(Math.cos(aRR) * rRoot, Math.sin(aRR) * rRoot);
    }
    ctx.closePath();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, rRimIn, 0, TWO_PI);
    ctx.stroke();

    ctx.globalAlpha = alpha * 0.55;
    ctx.beginPath();
    ctx.arc(0, 0, rRimIn - 4.2, 0, TWO_PI);
    ctx.stroke();
    ctx.globalAlpha = alpha;

    ctx.beginPath();
    ctx.arc(0, 0, rHub, 0, TWO_PI);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, Math.max(3, rHub * 0.34), 0, TWO_PI);
    ctx.stroke();

    const spokeCount = spokes || 6;
    for (let s = 0; s < spokeCount; s++) {
      const a = (s * TWO_PI) / spokeCount;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * rHub, Math.sin(a) * rHub);
      ctx.lineTo(Math.cos(a) * rRimIn, Math.sin(a) * rRimIn);
      ctx.stroke();
    }

    ctx.restore();
  }

  /* ========================================================================
     HourglassRenderer Class
     ======================================================================== */

  global.__App86400RendererInternal = Object.freeze({
    SECONDS_PER_DAY: SECONDS_PER_DAY,
    TWO_PI: TWO_PI,
    DEG_TO_RAD: DEG_TO_RAD,
    GEAR_MODULE: GEAR_MODULE,
    MAX_DUST: MAX_DUST,
    MAX_GLINTS: MAX_GLINTS,
    MAX_CREEP: MAX_CREEP,
    MAX_IMPACT: MAX_IMPACT,
    MAX_DISSOLVE: MAX_DISSOLVE,
    clamp: clamp,
    lerp: lerp,
    lerpRgb: lerpRgb,
    rgbStr: rgbStr,
    hslToRgb: hslToRgb,
    getCosmosPalette: getCosmosPalette,
    drawCrossLensFlare: drawCrossLensFlare,
    easeMechanicalFlip: easeMechanicalFlip,
    easeOutQuint: easeOutQuint,
    easeInOutSine: easeInOutSine,
    getMeshedAngle: getMeshedAngle,
    drawInverseSquareBloom: drawInverseSquareBloom,
    FLOW_PALETTES: FLOW_PALETTES,
    getFlowPalette: getFlowPalette,
    BG_SKIN_PALETTES: BG_SKIN_PALETTES,
    getBgPalette: getBgPalette,
    resolveBackgroundId: resolveBackgroundId,
    createCausticsTile: createCausticsTile,
    createSlateNoiseTile: createSlateNoiseTile,
    UNIT: UNIT,
    evalCubic: evalCubic,
    buildSymmetricalGeometry: buildSymmetricalGeometry,
    GEOMS: GEOMS,
    GEOM: GEOM,
    createSandTexture: createSandTexture,
    createWalnutTexture: createWalnutTexture,
    createHexMeshTile: createHexMeshTile,
    createBrushedMetalPattern: createBrushedMetalPattern,
    createMatteGrainTile: createMatteGrainTile,
    drawFiligreeGear: drawFiligreeGear
  });
})(window);


/* === renderer.js === */

/* ==========================================================================
   86400 — HourglassRenderer Core (v13.59 Display & Timer Overlay Support)
   Load order: renderer/renderer-utils.js -> renderer.js -> renderer/renderer-*.js
   ========================================================================== */
(function (global) {
  "use strict";

  const {
    SECONDS_PER_DAY,
    TWO_PI,
    DEG_TO_RAD,
    GEAR_MODULE,
    MAX_DUST,
    MAX_GLINTS,
    MAX_CREEP,
    MAX_IMPACT,
    MAX_DISSOLVE,
    clamp,
    lerp,
    lerpRgb,
    rgbStr,
    hslToRgb,
    getCosmosPalette,
    drawCrossLensFlare,
    easeMechanicalFlip,
    easeOutQuint,
    easeInOutSine,
    getMeshedAngle,
    drawInverseSquareBloom,
    FLOW_PALETTES,
    getFlowPalette,
    BG_SKIN_PALETTES,
    getBgPalette,
    resolveBackgroundId,
    createCausticsTile,
    createSlateNoiseTile,
    UNIT,
    evalCubic,
    buildSymmetricalGeometry,
    GEOMS,
    GEOM,
    createSandTexture,
    createWalnutTexture,
    createHexMeshTile,
    createBrushedMetalPattern,
    createMatteGrainTile,
    drawFiligreeGear
  } = global.__App86400RendererInternal;

  const WEEKDAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
  const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

  class HourglassRenderer {
    constructor(canvas, options) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d", { alpha: false });
      this.opts = Object.assign(
        {
          skin: "flow",
          background: null,
          mode: "clock", // "clock" | "preview" | "ambient"
          scale: 100,
          readoutScale: 100,
          dimmer: 100,
          ecoMode: false,
          bottomOffset: 0,
          oledShift: true,
          showDigitalTime: false,
          showDate: false,
          displayMode: "clock", // "clock" | "timer"
          timerProgress: 0,
          timerRemainingMs: 0,
          timerRunning: false,
          timerCompleted: false,
          hourglassPos: null, // null (center) or { x: 0..1, y: 0..1 }
          readoutPos: null,   // null (bottom-right) or { x: 0..1, y: 0..1 }
          layoutEditMode: false,
          draggingTarget: null, // null | "hourglass" | "readout"
          selectedTarget: null, // null | "hourglass" | "readout"
          cosmosHue: 200,
          glassForm: "classic",
          onFlipGearWind: null,
          onFlipGong: null,
          onFlipLock: null
        },
        options || {}
      );

      this.dpr = 1;
      this.width = 0;
      this.height = 0;
      this.rafId = null;
      this.running = false;
      this.destroyed = false;
      this.lastFrameMs = 0;
      this.elapsedSec = 0;
      this.glintClock = 0;
      this.clockEpochOffset = Date.now() - performance.now();

      this.sandTextures = {};
      this.walnutPattern = null;
      this.hexTile = null;
      this.brushedTile = null;
      this.matteGrainPattern = null;
      this.nixieMeshBuffer = null;
      this.causticsTile = null;
      this.slatePattern = null;

      this.constellation = null;
      this.celestial = null;
      this.bgClock = 0;

      this.aquaCondensation = [];
      this.aquaBubbles = [];
      this.cosmosStars = [];

      this.dust = [];
      this.glints = [];
      this.creepPool = [];
      this.impactPool = [];
      this.dissolvePool = [];
      this.trails = [];
      this.ripples = [];
      this._gradCache = new Map();

      this.lastImpactSecKey = -1;

      this.dissolveSeeded = false;
      this.settleCompression = 0;
      this.lockFlash = 0;

      this.oledOffsetX = 0;
      this.oledOffsetY = 0;
      this.oledTargetX = 0;
      this.oledTargetY = 0;
      this.lastOledBucket = -1;

      this.gearMasterAngle = 0;
      this.testFlip = {
        active: false,
        elapsed: 0,
        windFired: false,
        gongFired: false,
        lockFired: false
      };
      this.realMidnightWindDay = -1;
      this.realMidnightGongDay = -1;
      this.realMidnightLockDay = -1;

      this._boundTick = this._tick.bind(this);
      this._initParticles();
      this.resize();
    }

    _initParticles() {
      this.dust.length = 0;
      for (let i = 0; i < MAX_DUST; i++) {
        this.dust.push({
          x: Math.random(),
          y: Math.random(),
          r: 0.30 + Math.random() * 0.35,
          vx: (Math.random() - 0.5) * 0.0065,
          vy: -0.0028 - Math.random() * 0.0065,
          phase: Math.random() * TWO_PI
        });
      }

      this.glints.length = 0;
      for (let i = 0; i < MAX_GLINTS; i++) {
        this.glints.push({
          nx: (Math.random() * 2 - 1) * 0.78,
          ny: Math.random(),
          upper: i % 2 === 0,
          phase: Math.random() * TWO_PI,
          speed: 1.3 + Math.random() * 2.1
        });
      }

      this._initConstellation3D();
      this._initCelestialDrift();
      this._initLiquidAssets();
      this._initCosmosAssets();
    }

    _initCosmosAssets() {
      let seed = 86407;
      function rand() {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      }
      this.cosmosStars.length = 0;
      for (let i = 0; i < 92; i++) {
        const arm = i % 3;
        const armOffset = arm === 0 ? 0 : arm === 1 ? 2.15 : 4.45;
        const u = rand();
        const spread = (rand() - 0.5) * (0.35 + u * 0.85);
        this.cosmosStars.push({
          upper: true,
          arm: arm,
          u: u,
          theta0: armOffset + u * 3.8 + spread,
          zOff: (rand() - 0.5) * 0.38,
          r: 0.36 + Math.pow(rand(), 1.9) * 1.25,
          phase: rand() * TWO_PI,
          speed: 1.3 + rand() * 2.4,
          tone: rand()
        });
      }
      for (let i = 0; i < 64; i++) {
        this.cosmosStars.push({
          upper: false,
          nx: (rand() * 2 - 1) * 0.94,
          ny: Math.pow(rand(), 0.82),
          r: 0.38 + Math.pow(rand(), 1.8) * 1.15,
          phase: rand() * TWO_PI,
          speed: 1.5 + rand() * 2.8,
          tone: rand()
        });
      }
    }

    _initLiquidAssets() {
      let seed = 5521;
      function rand() {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      }
      this.aquaCondensation.length = 0;
      for (let i = 0; i < 11; i++) {
        const y = -172 + rand() * 124;
        const hw = Math.max(6, this._getGeom().getInnerHalfW(y) - 5);
        const side = i % 2 === 0 ? -1 : 1;
        const x = side * (hw * (0.45 + rand() * 0.45));
        this.aquaCondensation.push({
          x: x,
          y: y,
          r: 0.75 + rand() * 0.85,
          a: 0.36 + rand() * 0.34
        });
      }
      this.aquaBubbles.length = 0;
    }

    _spawnAquaBubbles(count, baseY, peakY) {
      for (let i = 0; i < count; i++) {
        this._evictIfFull(this.aquaBubbles, 16);
        const span = Math.max(12, baseY - peakY);
        const sy = peakY + Math.min(span * 0.85, 10 + Math.random() * span * 0.75);
        const hw = Math.max(4, this._getGeom().getInnerHalfW(sy) - 8);
        this.aquaBubbles.push({
          x: (Math.random() * 2 - 1) * hw * 0.65,
          y: sy,
          vy: -(16 + Math.random() * 22),
          wobblePhase: Math.random() * TWO_PI,
          r: 0.65 + Math.random() * 1.15,
          age: 0,
          life: 1.2 + Math.random() * 1.3
        });
      }
    }

    _initConstellation3D() {
      let seed = 4201;
      function rand() {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      }
      const centers = [
        [0.04, -0.02, 0.08],
        [-0.28, -0.34, 0.24],
        [0.26, 0.30, -0.22],
        [-0.36, 0.22, -0.24],
        [0.36, -0.20, 0.20],
        [-0.16, 0.36, 0.24],
        [0.32, 0.24, 0.26]
      ];
      const MAX_N = 160;
      const nx = new Float32Array(MAX_N);
      const ny = new Float32Array(MAX_N);
      const nz = new Float32Array(MAX_N);
      const nr = new Float32Array(MAX_N);
      const nc = new Uint8Array(MAX_N);

      let idx = 0;
      for (let ci = 0; ci < centers.length && idx < MAX_N; ci++) {
        const c = centers[ci];
        const count = ci < 3 ? 25 : 21;
        for (let k = 0; k < count && idx < MAX_N; k++) {
          const th = rand() * TWO_PI;
          const ph = Math.acos(2 * rand() - 1);
          const rad = 0.04 + Math.pow(rand(), 0.72) * 0.34;
          nx[idx] = c[0] + Math.sin(ph) * Math.cos(th) * rad;
          ny[idx] = c[1] + Math.sin(ph) * Math.sin(th) * rad;
          nz[idx] = c[2] + Math.cos(ph) * rad;
          nr[idx] = k < 1 ? 1.42 : 0.42 + Math.pow(rand(), 2.2) * 0.85;
          nc[idx] = ci;
          idx++;
        }
      }

      const edgeA = [];
      const edgeB = [];
      const MAX_E = 220;
      for (let i = 0; i < idx && edgeA.length < MAX_E; i++) {
        let deg = 0;
        for (let j = i + 1; j < idx && edgeA.length < MAX_E; j++) {
          const dx = nx[i] - nx[j];
          const dy = ny[i] - ny[j];
          const dz = nz[i] - nz[j];
          const d2 = dx * dx + dy * dy + dz * dz;
          if (nc[i] === nc[j] && d2 < 0.036 && deg < 4) {
            edgeA.push(i);
            edgeB.push(j);
            deg++;
          } else if (nc[i] !== nc[j] && d2 < 0.052 && rand() < 0.018) {
            edgeA.push(i);
            edgeB.push(j);
          }
        }
      }

      this.constellation = {
        count: idx,
        centers: centers,
        nx: nx, ny: ny, nz: nz, nr: nr, nc: nc,
        edgeCount: edgeA.length,
        edgeA: new Uint16Array(edgeA),
        edgeB: new Uint16Array(edgeB),
        px: new Float32Array(idx),
        py: new Float32Array(idx),
        pz: new Float32Array(idx),
        pp: new Float32Array(idx),
        angY: 1.05,
        camX: 0,
        camY: 0
      };
    }

    _initCelestialDrift() {
      let seed = 7919;
      function rand() {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      }
      const orbits = [
        { rx: 0.24, ry: 0.24, tilt: 0, alpha: 0.14 },
        { rx: 0.34, ry: 0.28, tilt: -0.22, alpha: 0.12 },
        { rx: 0.44, ry: 0.44, tilt: 0, alpha: 0.10 },
        { rx: 0.52, ry: 0.36, tilt: 0.28, alpha: 0.09 },
        { rx: 0.62, ry: 0.56, tilt: -0.12, alpha: 0.08 }
      ];
      const bodies = [];
      for (let i = 0; i < 14; i++) {
        bodies.push({
          orbitIdx: i % orbits.length,
          angle: rand() * TWO_PI,
          speed: (i % 2 === 0 ? 1 : -1) * (0.008 + rand() * 0.017),
          r: 0.48 + rand() * 0.62
        });
      }
      const stars = [];
      for (let i = 0; i < 24; i++) {
        stars.push({
          x: rand(),
          y: rand(),
          r: 0.35 + rand() * 0.55,
          phase: rand() * TWO_PI,
          speed: 0.6 + rand() * 1.1
        });
      }
      this.celestial = { orbits: orbits, bodies: bodies, stars: stars };
    }

    _getSandPattern(ctx, skin) {
      if (!this.sandTextures[skin]) {
        const tile = createSandTexture(skin);
        this.sandTextures[skin] = ctx.createPattern(tile, "repeat");
      }
      return this.sandTextures[skin];
    }

    _getWalnutPattern(ctx) {
      if (!this.walnutPattern) {
        this.walnutPattern = ctx.createPattern(createWalnutTexture(), "repeat");
      }
      return this.walnutPattern;
    }

    _getBrushedPattern(ctx) {
      if (!this.brushedTile) {
        this.brushedTile = ctx.createPattern(createBrushedMetalPattern(), "repeat");
      }
      return this.brushedTile;
    }

    _getMatteGrainPattern(ctx) {
      if (!this.matteGrainPattern) {
        this.matteGrainPattern = ctx.createPattern(createMatteGrainTile(), "repeat");
      }
      return this.matteGrainPattern;
    }

    _getGeom() {
      const f = this.opts && this.opts.glassForm;
      return (f && GEOMS[f]) ? GEOMS[f] : GEOMS.classic;
    }

    _getCachedGradient(key, factory) {
      if (!this._gradCache) this._gradCache = new Map();
      let g = this._gradCache.get(key);
      if (g !== undefined) return g;
      if (this._gradCache.size >= 256) this._gradCache.clear();
      g = factory();
      this._gradCache.set(key, g);
      return g;
    }

    _evictIfFull(arr, maxLen) {
      if (arr.length >= maxLen) {
        arr[0] = arr[arr.length - 1];
        arr.pop();
      }
    }

    _removeUnordered(arr, idx) {
      const last = arr.length - 1;
      if (idx !== last) arr[idx] = arr[last];
      arr.pop();
    }

    setOptions(partial) {
      if (!partial || this.destroyed) return;
      const prevEco = !!this.opts.ecoMode;
      const needsGradReset = (
        partial.skin !== undefined ||
        partial.background !== undefined ||
        partial.scale !== undefined ||
        partial.glassForm !== undefined ||
        partial.cosmosHue !== undefined
      );
      Object.assign(this.opts, partial);
      if (needsGradReset && this._gradCache) this._gradCache.clear();
      if (!!this.opts.ecoMode !== prevEco) {
        this.resize();
      }
    }

    resize() {
      if (this.destroyed || !this.canvas) return;
      const rect = this.canvas.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width || this.canvas.clientWidth || 300));
      const h = Math.max(1, Math.round(rect.height || this.canvas.clientHeight || 300));
      this.dpr = Math.min(window.devicePixelRatio || 1, (this.opts && this.opts.ecoMode) ? 1.25 : 2);
      this.width = w;
      this.height = h;
      this.canvas.width = Math.round(w * this.dpr);
      this.canvas.height = Math.round(h * this.dpr);
      if (this._gradCache) this._gradCache.clear();
    }

    start() {
      if (this.destroyed || this.running) return;
      this.running = true;
      this.lastFrameMs = performance.now();
      this.rafId = requestAnimationFrame(this._boundTick);
    }

    stop() {
      this.running = false;
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    triggerMidnightTest() {
      if (this.opts.mode === "ambient") return;
      this.testFlip.active = true;
      this.testFlip.elapsed = 0;
      this.testFlip.windFired = false;
      this.testFlip.gongFired = false;
      this.testFlip.lockFired = false;
      this.dissolveSeeded = false;
      this.dissolvePool.length = 0;
      this.settleCompression = 0;
      this.lockFlash = 0;
    }

    addRipple(x, y, maxRadius) {
      if (this.opts.skin === "plain" || this.opts.mode === "ambient") return;
      this._evictIfFull(this.ripples, 15);
      this.ripples.push({
        x: x,
        y: y,
        age: 0,
        life: 1.05,
        maxR: maxRadius || 46
      });
    }

    addTrail(x, y) {
      if (this.opts.skin === "plain" || this.opts.mode === "ambient") return;
      this._evictIfFull(this.trails, 37);
      this.trails.push({
        x: x,
        y: y,
        vx: (Math.random() - 0.5) * 14,
        vy: -8 - Math.random() * 14,
        r: 0.45 + Math.random() * 0.45,
        age: 0,
        life: 0.85 + Math.random() * 0.45
      });
    }

    _spawnLandingParticles(lowerPeakY, lowerBaseY) {
      const creepCount = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < creepCount; i++) {
        this._evictIfFull(this.creepPool, MAX_CREEP);
        const dir = (i % 2 === 0 ? 1 : -1) * (Math.random() > 0.15 ? 1 : -1);
        const slopeRad = (30 + Math.random() * 5) * DEG_TO_RAD;
        const speed = 18 + Math.random() * 16;
        this.creepPool.push({
          x: dir * (1.2 + Math.random() * 3.0),
          y: lowerPeakY + 0.5 + Math.random() * 1.5,
          vx: dir * Math.cos(slopeRad) * speed,
          vy: Math.sin(slopeRad) * speed,
          r: 0.55 + Math.random() * 0.25,
          age: 0,
          life: 0.55 + Math.random() * 0.40,
          maxY: lowerBaseY - 2
        });
      }

      const sparkCount = 2 + Math.floor(Math.random() * 2);
      for (let i = 0; i < sparkCount; i++) {
        this._evictIfFull(this.impactPool, MAX_IMPACT);
        this.impactPool.push({
          kind: "spark",
          x: (Math.random() - 0.5) * 3.0,
          y: lowerPeakY - 0.5,
          vx: (Math.random() - 0.5) * 32,
          vy: -(24 + Math.random() * 18),
          r: 0.55 + Math.random() * 0.20,
          age: 0,
          life: 0.22 + Math.random() * 0.14
        });
      }

      const fineCount = 1 + (Math.random() > 0.5 ? 1 : 0);
      for (let i = 0; i < fineCount; i++) {
        this._evictIfFull(this.impactPool, MAX_IMPACT);
        this.impactPool.push({
          kind: "fine",
          x: (Math.random() - 0.5) * 6.0,
          y: lowerPeakY - 1.5,
          vx: (Math.random() - 0.5) * 4.5,
          vy: -(6 + Math.random() * 6),
          r0: 2.8 + Math.random() * 1.2,
          r1: 8.0 + Math.random() * 2.5,
          age: 0,
          life: 0.45 + Math.random() * 0.20
        });
      }
    }

    _seedDissolveParticles(upperTopY, lowerPeakY, lowerBaseY) {
      this.dissolvePool.length = 0;
      const upperSpan = Math.max(24, -upperTopY);
      const lowerSpan = Math.max(24, lowerBaseY - lowerPeakY);

      for (let i = 0; i < MAX_DISSOLVE; i++) {
        const inUpper = i < Math.round(MAX_DISSOLVE * 0.45);
        let sy;
        if (inUpper) {
          sy = -8 - Math.random() * Math.min(162, upperSpan);
        } else {
          sy = lowerPeakY + Math.random() * Math.min(162, lowerSpan);
        }
        const hw = Math.max(4, this._getGeom().getInnerHalfW(sy) - 5);
        const sx = (Math.random() * 2 - 1) * hw * 0.88;

        const ty = 18 + Math.random() * Math.min(148, Math.max(44, upperSpan + 26));
        const thw = Math.max(6, this._getGeom().getInnerHalfW(ty) - 6);
        const tx = (Math.random() * 2 - 1) * thw * 0.85;

        this.dissolvePool.push({
          x: sx,
          y: sy,
          vx: (Math.random() - 0.5) * 28,
          vy: (Math.random() - 0.5) * 28,
          tx: tx,
          ty: ty,
          r: 0.40 + Math.random() * 0.45,
          phase: Math.random() * TWO_PI,
          bright: Math.random() > 0.45,
          bloom: i % 5 === 0
        });
      }
      this.dissolveSeeded = true;
    }

    _invertDissolvePoolForLock() {
      for (let i = 0; i < this.dissolvePool.length; i++) {
        const p = this.dissolvePool[i];
        p.x = -p.x;
        p.y = -p.y;
        p.vx = -p.vx * 0.45;
        p.vy = -p.vy * 0.45;
        p.tx = -p.tx;
        p.ty = -p.ty;
      }
    }

    _updateDissolveParticles(dt, flip, upperTopY, lowerPeakY, lowerBaseY) {
      if (flip.flipping) {
        if (!this.dissolveSeeded) {
          this._seedDissolveParticles(upperTopY, lowerPeakY, lowerBaseY);
        }
        const progressFlip = clamp(flip.flipDeg / 180, 0, 1);
        const swirlPower = Math.sin(progressFlip * Math.PI);
        const gatherPull = clamp((progressFlip - 0.32) / 0.68, 0, 1);

        for (let i = 0; i < this.dissolvePool.length; i++) {
          const p = this.dissolvePool[i];
          const ang = Math.atan2(p.y, p.x);
          const swirlX = -Math.sin(ang) * 46 * swirlPower;
          const swirlY = Math.cos(ang) * 46 * swirlPower;

          const pull = 2.4 + gatherPull * 5.8;
          const ax = (p.tx - p.x) * pull + swirlX;
          const ay = (p.ty - p.y) * pull + swirlY;

          p.vx = (p.vx + ax * dt) * Math.pow(0.88, dt * 60);
          p.vy = (p.vy + ay * dt) * Math.pow(0.88, dt * 60);
          p.x += p.vx * dt;
          p.y += p.vy * dt;

          p.y = clamp(p.y, -(UNIT.glassTopY - 5), UNIT.glassTopY - 5);
          const hw = Math.max(0.65, this._getGeom().getInnerHalfW(p.y) - 0.6);
          if (Math.abs(p.x) > hw) {
            p.x = Math.sign(p.x) * hw;
            p.vx *= -0.35;
          }
        }
      } else if (flip.recondense > 0 && this.dissolvePool.length > 0) {
        for (let i = 0; i < this.dissolvePool.length; i++) {
          const p = this.dissolvePool[i];
          const pull = 6.5;
          p.vx = (p.vx + (p.tx - p.x) * pull * dt) * Math.pow(0.84, dt * 60);
          p.vy = (p.vy + (p.ty - p.y) * pull * dt) * Math.pow(0.84, dt * 60);
          p.x += p.vx * dt;
          p.y += p.vy * dt;

          p.y = clamp(p.y, -(UNIT.glassTopY - 5), UNIT.glassTopY - 5);
          const hw = Math.max(0.65, this._getGeom().getInnerHalfW(p.y) - 0.6);
          if (Math.abs(p.x) > hw) {
            p.x = Math.sign(p.x) * hw;
          }
        }
      } else if (this.dissolvePool.length > 0) {
        this.dissolvePool.length = 0;
        this.dissolveSeeded = false;
      }
    }

    _updateGranularParticles(dt) {
      for (let i = this.creepPool.length - 1; i >= 0; i--) {
        const p = this.creepPool[i];
        p.age += dt;
        const damp = Math.pow(0.94, dt * 60);
        p.vx *= damp;
        p.vy *= damp;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const hw = this._getGeom().getInnerHalfW(p.y) - 1.5;
        if (Math.abs(p.x) > hw) {
          p.x = Math.sign(p.x) * hw;
          p.vx *= -0.15;
        }
        if (p.age >= p.life || p.y >= p.maxY || (Math.abs(p.vx) + Math.abs(p.vy)) < 1.2) {
          this._removeUnordered(this.creepPool, i);
        }
      }

      for (let i = this.impactPool.length - 1; i >= 0; i--) {
        const p = this.impactPool[i];
        p.age += dt;
        if (p.age >= p.life) {
          this._removeUnordered(this.impactPool, i);
          continue;
        }
        if (p.kind === "spark") {
          p.vy += 140 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
        } else {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
        }
      }
    }

    _updateOledShift(nowMs, dt) {
      if (!this.opts.oledShift || this.opts.mode !== "clock") {
        this.oledOffsetX = 0;
        this.oledOffsetY = 0;
        return;
      }
      const bucket = Math.floor(nowMs / 240000);
      if (bucket !== this.lastOledBucket) {
        this.lastOledBucket = bucket;
        const angle = (bucket * 1.6180339) * TWO_PI;
        const radialMod = 0.65 + 0.35 * Math.sin(bucket * 2.399963);
        this.oledTargetX = Math.cos(angle) * 12 * radialMod;
        this.oledTargetY = Math.sin(angle) * 12 * radialMod;
      }
      const smooth = Math.min(1, dt * 0.22);
      this.oledOffsetX = lerp(this.oledOffsetX, this.oledTargetX, smooth);
      this.oledOffsetY = lerp(this.oledOffsetY, this.oledTargetY, smooth);
    }

    _computeFlipState(nowDate, dt) {
      if (this.opts.mode === "ambient") {
        return { gearAlpha: 0, flipDeg: 0, flipping: false, sandAlpha: 1, dissolveAlpha: 0, recondense: 0, clampOpen: 0 };
      }

      const isPlain = this.opts.skin === "plain";
      const FLIP_DUR = 2.8;
      const SETTLE_DUR = 2.4;
      const RECOND_DUR = 1.25;
      const CLAMP_CLOSE_DUR = 0.24;
      const GONG_PHASE = 0.04;

      if (this.testFlip.active) {
        this.testFlip.elapsed += dt;
        const e = this.testFlip.elapsed;
        const windDur = isPlain ? 0.25 : 1.8;
        const flipEnd = windDur + FLIP_DUR;
        const totalEnd = flipEnd + (isPlain ? 0.9 : SETTLE_DUR);

        if (e < windDur) {
          if (isPlain) {
            return { gearAlpha: 0, flipDeg: 0, flipping: false, sandAlpha: 1, dissolveAlpha: 0, recondense: 0, clampOpen: 0 };
          }
          const p = easeOutQuint(e / windDur);
          this.gearMasterAngle += dt * (0.18 + p * 0.22);
          if (!this.testFlip.windFired && e >= 0.18) {
            this.testFlip.windFired = true;
            if (typeof this.opts.onFlipGearWind === "function") this.opts.onFlipGearWind();
          }
          const clampOpen = easeOutQuint(clamp((e - 0.75) / 0.95, 0, 1));
          return { gearAlpha: p, flipDeg: 0, flipping: false, sandAlpha: 1, dissolveAlpha: 0, recondense: 0, clampOpen: clampOpen };
        }
        if (e < flipEnd) {
          const p = (e - windDur) / FLIP_DUR;
          const flipDeg = easeMechanicalFlip(p) * 180;
          if (!isPlain) {
            this.gearMasterAngle += dt * 0.42;
            if (!this.testFlip.gongFired && p >= GONG_PHASE) {
              this.testFlip.gongFired = true;
              if (typeof this.opts.onFlipGong === "function") this.opts.onFlipGong();
            }
          }

          const dissolveT = clamp(flipDeg / 55, 0, 1);
          const sandAlpha = isPlain ? (1 - easeInOutSine(clamp(flipDeg / 90, 0, 1)) * 0.65) : (1 - easeInOutSine(dissolveT));
          const dissolveAlpha = isPlain ? 0 : easeOutQuint(clamp(flipDeg / 38, 0, 1));
          return {
            gearAlpha: isPlain ? 0 : 1,
            flipDeg: flipDeg,
            flipping: true,
            sandAlpha: sandAlpha,
            dissolveAlpha: dissolveAlpha,
            recondense: 0,
            clampOpen: isPlain ? 0 : 1
          };
        }
        if (!this.testFlip.lockFired) {
          this.testFlip.lockFired = true;
          if (!isPlain) {
            this._invertDissolvePoolForLock();
            this.settleCompression = 1.0;
            this.lockFlash = 1.0;
            if (this.opts.skin === "aqua") {
              this._spawnAquaBubbles(8, UNIT.glassTopY - 6, 40);
            }
          }
          if (typeof this.opts.onFlipLock === "function") this.opts.onFlipLock();
        }
        if (e < totalEnd) {
          const postDur = totalEnd - flipEnd;
          const p = (e - flipEnd) / postDur;
          const recondT = clamp((e - flipEnd) / (isPlain ? 0.55 : RECOND_DUR), 0, 1);
          const clampClose = isPlain ? 0 : (1 - easeOutQuint(clamp((e - flipEnd) / CLAMP_CLOSE_DUR, 0, 1)));
          if (!isPlain) this.gearMasterAngle += dt * 0.14 * (1 - p);
          return {
            gearAlpha: isPlain ? 0 : (1 - easeOutQuint(p)),
            flipDeg: 0,
            flipping: false,
            sandAlpha: easeOutQuint(recondT),
            dissolveAlpha: isPlain ? 0 : (1 - easeInOutSine(recondT)),
            recondense: isPlain ? 0 : (1 - recondT),
            clampOpen: clampClose
          };
        }
        this.testFlip.active = false;
        this.dissolvePool.length = 0;
        this.dissolveSeeded = false;
        return { gearAlpha: 0, flipDeg: 0, flipping: false, sandAlpha: 1, dissolveAlpha: 0, recondense: 0, clampOpen: 0 };
      }

      // In timer mode, skip real-time midnight flip choreography so timer sand never resets at 0:00
      if (this.opts.displayMode === "timer") {
        if (this.opts.skin === "astrolabe") {
          this.gearMasterAngle += dt * (this.opts.timerRunning ? 0.032 : 0.006);
        }
        return { gearAlpha: 0, flipDeg: 0, flipping: false, sandAlpha: 1, dissolveAlpha: 0, recondense: 0, clampOpen: 0 };
      }

      const secOfDay =
        nowDate.getHours() * 3600 +
        nowDate.getMinutes() * 60 +
        nowDate.getSeconds() +
        nowDate.getMilliseconds() / 1000;

      if (secOfDay >= 86390) {
        if (isPlain) {
          return { gearAlpha: 0, flipDeg: 0, flipping: false, sandAlpha: 1, dissolveAlpha: 0, recondense: 0, clampOpen: 0 };
        }
        const p = (secOfDay - 86390) / 10;
        this.gearMasterAngle += dt * (0.12 + p * 0.28);
        if (secOfDay >= 86398.1) {
          const dayKeyWind = nowDate.getFullYear() * 10000 + (nowDate.getMonth() + 1) * 100 + nowDate.getDate();
          if (this.realMidnightWindDay !== dayKeyWind) {
            this.realMidnightWindDay = dayKeyWind;
            if (typeof this.opts.onFlipGearWind === "function") this.opts.onFlipGearWind();
          }
        }
        const clampOpen = easeOutQuint(clamp((secOfDay - 86398.6) / 1.3, 0, 1));
        return { gearAlpha: easeOutQuint(p), flipDeg: 0, flipping: false, sandAlpha: 1, dissolveAlpha: 0, recondense: 0, clampOpen: clampOpen };
      }
      if (secOfDay < FLIP_DUR) {
        const p = secOfDay / FLIP_DUR;
        const flipDeg = easeMechanicalFlip(p) * 180;
        if (!isPlain) {
          this.gearMasterAngle += dt * 0.42;
          if (p >= GONG_PHASE) {
            const dayKeyGong = nowDate.getFullYear() * 10000 + (nowDate.getMonth() + 1) * 100 + nowDate.getDate();
            if (this.realMidnightGongDay !== dayKeyGong) {
              this.realMidnightGongDay = dayKeyGong;
              if (typeof this.opts.onFlipGong === "function") this.opts.onFlipGong();
            }
          }
        }

        const dissolveT = clamp(flipDeg / 55, 0, 1);
        const sandAlpha = isPlain ? (1 - easeInOutSine(clamp(flipDeg / 90, 0, 1)) * 0.65) : (1 - easeInOutSine(dissolveT));
        const dissolveAlpha = isPlain ? 0 : easeOutQuint(clamp(flipDeg / 38, 0, 1));
        return {
          gearAlpha: isPlain ? 0 : 1,
          flipDeg: flipDeg,
          flipping: true,
          sandAlpha: sandAlpha,
          dissolveAlpha: dissolveAlpha,
          recondense: 0,
          clampOpen: isPlain ? 0 : 1
        };
      }
      const realPostDur = isPlain ? 0.9 : SETTLE_DUR;
      if (secOfDay < FLIP_DUR + realPostDur) {
        const dayKey = nowDate.getFullYear() * 10000 + (nowDate.getMonth() + 1) * 100 + nowDate.getDate();
        if (this.realMidnightLockDay !== dayKey) {
          this.realMidnightLockDay = dayKey;
          if (!isPlain) {
            this._invertDissolvePoolForLock();
            this.settleCompression = 1.0;
            this.lockFlash = 1.0;
            if (this.opts.skin === "aqua") {
              this._spawnAquaBubbles(8, UNIT.glassTopY - 6, 40);
            }
          }
          if (typeof this.opts.onFlipLock === "function") this.opts.onFlipLock();
        }
        const p = (secOfDay - FLIP_DUR) / realPostDur;
        const recondT = clamp((secOfDay - FLIP_DUR) / (isPlain ? 0.55 : RECOND_DUR), 0, 1);
        const clampClose = isPlain ? 0 : (1 - easeOutQuint(clamp((secOfDay - FLIP_DUR) / CLAMP_CLOSE_DUR, 0, 1)));
        if (!isPlain) this.gearMasterAngle += dt * 0.12 * (1 - p);
        return {
          gearAlpha: isPlain ? 0 : (1 - easeOutQuint(p)),
          flipDeg: 0,
          flipping: false,
          sandAlpha: easeOutQuint(recondT),
          dissolveAlpha: isPlain ? 0 : (1 - easeInOutSine(recondT)),
          recondense: isPlain ? 0 : (1 - recondT),
          clampOpen: clampClose
        };
      }

      if (this.opts.skin === "astrolabe") {
        this.gearMasterAngle += dt * 0.032;
      }
      return { gearAlpha: 0, flipDeg: 0, flipping: false, sandAlpha: 1, dissolveAlpha: 0, recondense: 0, clampOpen: 0 };
    }

    _tick(nowMs) {
      if (!this.running || this.destroyed) return;
      if (this.opts && this.opts.ecoMode && (nowMs - this.lastFrameMs) < 32) {
        this.rafId = requestAnimationFrame(this._boundTick);
        return;
      }
      const dt = Math.min(0.08, Math.max(0.001, (nowMs - this.lastFrameMs) / 1000));
      this.lastFrameMs = nowMs;
      this.elapsedSec += dt;

      const measuredOffset = Date.now() - nowMs;
      const drift = measuredOffset - this.clockEpochOffset;
      if (Math.abs(drift) > 250) {
        this.clockEpochOffset = measuredOffset;
      } else {
        this.clockEpochOffset += drift * Math.min(1, dt * 0.6);
      }
      const exactEpochMs = nowMs + this.clockEpochOffset;
      const exactDate = new Date(exactEpochMs);
      const smoothSecPhase = (((exactEpochMs % 1000) + 1000) % 1000) / 1000;

      this._render(exactDate, nowMs, dt, smoothSecPhase);
      this.rafId = requestAnimationFrame(this._boundTick);
    }


    _hasReadoutVisible() {
      if (this.opts.mode === "ambient") return false;
      return this.opts.displayMode === "timer" || !!this.opts.showDigitalTime || !!this.opts.showDate;
    }

    getLayoutMetrics() {
      const W = Math.max(1, this.width || 300);
      const H = Math.max(1, this.height || 300);
      const bottomOff = this.opts.bottomOffset || 0;
      const usableH = Math.max(120, H - bottomOff);
      const heightRatio = W > H ? 0.42 : 0.37;
      const baseFit = Math.min(W * 0.42, usableH * heightRatio) / 226;

      const marginX = 16;
      const marginTop = 22;
      const marginBottom = 20;

      // Hourglass scale (50%..135%) with dynamic viewport safety ceiling
      const scalePct = clamp(Number(this.opts.scale) || 100, 50, 135);
      const rawUnitScale = baseFit * (scalePct / 100);
      const maxHgHalfW = Math.max(46, (W - marginX * 2) * 0.48);
      const maxHgHalfH = Math.max(82, (usableH - marginTop - marginBottom) * 0.48);
      const unitScale = Math.max(0.2, Math.min(rawUnitScale, maxHgHalfW / 118, maxHgHalfH / 218));

      // Bounding half-extents for hourglass & readout (with generous padding to prevent overlap)
      const hgHalfW = Math.max(36, Math.round(118 * unitScale));
      const hgHalfH = Math.max(66, Math.round(218 * unitScale));

      // Independent readout scale (70%..180%) anchored to baseFit with dynamic safety ceiling
      const roScalePct = clamp(Number(this.opts.readoutScale) || 100, 70, 180);
      const hasTwoLines = this.opts.displayMode === "timer" || (!!this.opts.showDigitalTime && !!this.opts.showDate);
      const rawMainSize = Math.max(12, Math.round(18 * baseFit * (roScalePct / 100)));
      const maxRoHalfW = Math.max(48, (W - marginX * 2) * 0.46);
      const maxRoHalfH = Math.max(24, (usableH - marginTop - marginBottom) * 0.30);
      const maxMainByW = Math.floor(maxRoHalfW / 2.55);
      const maxMainByH = Math.floor(maxRoHalfH / (hasTwoLines ? 1.45 : 0.95));
      const mainSize = Math.max(11, Math.min(rawMainSize, maxMainByW, maxMainByH));
      const dateSize = Math.max(9, Math.round(mainSize * 0.58));
      const timerSubSize = Math.max(8.5, Math.round(mainSize * 0.53));
      const roHalfW = Math.max(44, Math.round(mainSize * 2.55));
      const roHalfH = hasTwoLines ? Math.max(22, Math.round(mainSize * 1.45)) : Math.max(16, Math.round(mainSize * 0.95));

      // Default hourglass: center
      let hgX = W * 0.5;
      let hgY = usableH * 0.5;
      if (this.opts.mode === "clock" && this.opts.hourglassPos && typeof this.opts.hourglassPos.x === "number") {
        hgX = this.opts.hourglassPos.x * W;
        hgY = this.opts.hourglassPos.y * usableH;
      }
      hgX = clamp(hgX, marginX + hgHalfW, Math.max(marginX + hgHalfW, W - marginX - hgHalfW));
      hgY = clamp(hgY, marginTop + hgHalfH, Math.max(marginTop + hgHalfH, usableH - marginBottom - hgHalfH));

      // Default readout: bottom-right (non-overlapping with center hourglass)
      const defRoX = W - Math.max(22, W * 0.06) - roHalfW;
      const defRoY = usableH - Math.max(24, usableH * 0.055) - roHalfH;
      let roX = defRoX;
      let roY = defRoY;
      if (this.opts.mode === "clock" && this.opts.readoutPos && typeof this.opts.readoutPos.x === "number") {
        roX = this.opts.readoutPos.x * W;
        roY = this.opts.readoutPos.y * usableH;
      }
      roX = clamp(roX, marginX + roHalfW, Math.max(marginX + roHalfW, W - marginX - roHalfW));
      roY = clamp(roY, marginTop + roHalfH, Math.max(marginTop + roHalfH, usableH - marginBottom - roHalfH));

      // Final non-overlap guard even on very small screens or orientation changes
      if (this._hasReadoutVisible()) {
        const resolved = this._separatePair(roX, roY, roHalfW, roHalfH, hgX, hgY, hgHalfW, hgHalfH, W, usableH, marginX, marginTop, marginBottom);
        roX = resolved.x;
        roY = resolved.y;
      }

      return {
        W: W,
        H: H,
        usableH: usableH,
        unitScale: unitScale,
        mainSize: mainSize,
        dateSize: dateSize,
        timerSubSize: timerSubSize,
        hasReadout: this._hasReadoutVisible(),
        hg: { x: hgX, y: hgY, hw: hgHalfW, hh: hgHalfH },
        ro: { x: roX, y: roY, hw: roHalfW, hh: roHalfH },
        margins: { x: marginX, top: marginTop, bottom: marginBottom }
      };
    }

    _separatePair(mx, my, mhw, mhh, ox, oy, ohw, ohh, W, usableH, marginX, marginTop, marginBottom) {
      const gap = 14;
      const minX = marginX + mhw;
      const maxX = Math.max(minX, W - marginX - mhw);
      const minY = marginTop + mhh;
      const maxY = Math.max(minY, usableH - marginBottom - mhh);

      const x = clamp(mx, minX, maxX);
      const y = clamp(my, minY, maxY);

      const dx = x - ox;
      const dy = y - oy;
      const reqX = mhw + ohw + gap;
      const reqY = mhh + ohh + gap;

      if (Math.abs(dx) >= reqX || Math.abs(dy) >= reqY) {
        return { x: x, y: y };
      }

      // Compute 4 non-overlapping candidate positions around the obstacle and pick nearest valid one
      const candidates = [
        { x: ox + reqX, y: y },
        { x: ox - reqX, y: y },
        { x: x, y: oy + reqY },
        { x: x, y: oy - reqY }
      ];

      let best = null;
      let bestDist = Infinity;
      for (let i = 0; i < candidates.length; i++) {
        const cx = clamp(candidates[i].x, minX, maxX);
        const cy = clamp(candidates[i].y, minY, maxY);
        const cdx = Math.abs(cx - ox);
        const cdy = Math.abs(cy - oy);
        if (cdx >= reqX - 1 || cdy >= reqY - 1) {
          const d2 = (cx - x) * (cx - x) + (cy - y) * (cy - y);
          if (d2 < bestDist) {
            bestDist = d2;
            best = { x: cx, y: cy };
          }
        }
      }
      return best || { x: x, y: y };
    }

    resolveDragPosition(target, clientX, clientY) {
      const m = this.getLayoutMetrics();
      const movable = target === "readout" ? m.ro : m.hg;
      const obstacle = target === "readout" ? m.hg : m.ro;
      const checkCollision = m.hasReadout;

      let pos;
      if (checkCollision) {
        pos = this._separatePair(
          clientX, clientY,
          movable.hw, movable.hh,
          obstacle.x, obstacle.y,
          obstacle.hw, obstacle.hh,
          m.W, m.usableH,
          m.margins.x, m.margins.top, m.margins.bottom
        );
      } else {
        const minX = m.margins.x + movable.hw;
        const maxX = Math.max(minX, m.W - m.margins.x - movable.hw);
        const minY = m.margins.top + movable.hh;
        const maxY = Math.max(minY, m.usableH - m.margins.bottom - movable.hh);
        pos = { x: clamp(clientX, minX, maxX), y: clamp(clientY, minY, maxY) };
      }

      return {
        x: pos.x / m.W,
        y: pos.y / m.usableH
      };
    }

    hitTestLayoutTarget(clientX, clientY) {
      const m = this.getLayoutMetrics();
      if (m.hasReadout) {
        if (
          Math.abs(clientX - m.ro.x) <= m.ro.hw + 14 &&
          Math.abs(clientY - m.ro.y) <= m.ro.hh + 14
        ) {
          return "readout";
        }
      }
      if (
        Math.abs(clientX - m.hg.x) <= m.hg.hw + 12 &&
        Math.abs(clientY - m.hg.y) <= m.hg.hh + 12
      ) {
        return "hourglass";
      }
      return null;
    }

    _drawLayoutGuide(ctx, box, isDragging) {
      ctx.save();
      const x = box.x - box.hw;
      const y = box.y - box.hh;
      const w = box.hw * 2;
      const h = box.hh * 2;
      const r = 12;

      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();

      if (isDragging) {
        ctx.fillStyle = "rgba(216, 190, 138, 0.08)";
        ctx.fill();
        ctx.strokeStyle = "rgba(244, 222, 174, 0.88)";
        ctx.lineWidth = 1.25;
        ctx.setLineDash([]);
      } else {
        ctx.strokeStyle = "rgba(216, 190, 138, 0.42)";
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
      }
      ctx.stroke();
      ctx.restore();
    }

    _render(nowDate, nowMs, dt, smoothSecPhase) {
      const ctx = this.ctx;
      const W = this.width;
      const H = this.height;
      const skin = this.opts.skin;
      const isAmbient = this.opts.mode === "ambient";
      const isTimerMode = this.opts.displayMode === "timer";

      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      const secPhase = typeof smoothSecPhase === "number" ? smoothSecPhase : nowDate.getMilliseconds() / 1000;
      const secOfDay =
        nowDate.getHours() * 3600 +
        nowDate.getMinutes() * 60 +
        nowDate.getSeconds() +
        secPhase;
      const clockProgress = clamp(secOfDay / SECONDS_PER_DAY, 0, 1);
      const progress = isTimerMode ? clamp(Number(this.opts.timerProgress) || 0, 0, 1) : clockProgress;
      const hourFloat = secOfDay / 3600;

      const flip = this._computeFlipState(nowDate, dt);
      const bgId = resolveBackgroundId(this.opts.background, skin);

      const secInHour = nowDate.getMinutes() * 60 + nowDate.getSeconds() + secPhase;
      const hourlyPulse = secInHour < 1.8 ? Math.sin((secInHour / 1.8) * Math.PI) * 0.04 : 0;

      // 1. Decoupled Background Layer
      this._drawBackgroundLayer(ctx, W, H, bgId, skin, hourFloat, nowDate, dt, flip, hourlyPulse);

      if (isAmbient) {
        this._drawFlowWaves(ctx, W, H, hourFloat, 0.72);
        this._updateAndDrawDust(ctx, W, H, dt, "rgba(216, 190, 138, 0.24)");
        ctx.restore();
        return;
      }

      // 2. Stage Layout & Uniform Unit Scale (OLED shift applied around user-placed origin)
      this._updateOledShift(nowMs, dt);
      const layout = this.getLayoutMetrics();
      const shiftX = this.opts.layoutEditMode ? 0 : this.oledOffsetX;
      const shiftY = this.opts.layoutEditMode ? 0 : this.oledOffsetY;
      const cx = layout.hg.x + shiftX;
      const cy = layout.hg.y + shiftY;
      const roCx = layout.ro.x + shiftX;
      const roCy = layout.ro.y + shiftY;
      const unitScale = layout.unitScale;

      // 3. Ambient Dust
      if (bgId !== "pure_black" && bgId !== "studio_vignette") {
        const bp = getBgPalette(skin);
        this._updateAndDrawDust(ctx, W, H, dt, rgbStr(bp.primary, 0.22));
      }

      // 4. Astrolabe Drafting Rings & Gear Mechanism
      const astrolabeBaseAlpha = skin === "astrolabe" ? 0.34 : 0;
      const gearAlpha = Math.max(astrolabeBaseAlpha, flip.gearAlpha * 0.8);

      this.glintClock += dt * (flip.flipping || flip.recondense > 0 ? 3.2 : 1.0);

      if (this.settleCompression > 0.001) {
        this.settleCompression = Math.max(0, this.settleCompression - dt * 2.6);
      }
      if (this.lockFlash > 0.001) {
        this.lockFlash = Math.max(0, this.lockFlash - dt * 1.9);
      }

      if (gearAlpha > 0.005) {
        this._drawAstrolabeMechanism(ctx, cx, cy, unitScale, progress, gearAlpha, skin);
      }

      // 5. Hourglass Unit
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(unitScale, unitScale);

      const timerStreamActive = isTimerMode ? (!!this.opts.timerRunning && !this.opts.timerCompleted && progress < 0.999) : true;
      const effectiveSecPhase = timerStreamActive ? secPhase : 0;
      const secKey = timerStreamActive
        ? (nowDate.getHours() * 3600 + nowDate.getMinutes() * 60 + nowDate.getSeconds())
        : -1;
      this._drawHourglassUnit(ctx, skin, progress, effectiveSecPhase, flip, secKey, dt);
      ctx.restore();

      // 6. Optional Subtle Digital Overlay (24H Time / Date / Timer at bottom-right or user-placed pos)
      if (isTimerMode) {
        this._drawTimerReadout(ctx, roCx, roCy, layout, skin);
      } else if (this.opts.showDigitalTime || this.opts.showDate) {
        this._drawClockOverlay(ctx, roCx, roCy, layout, nowDate, skin);
      }

      // 6.5 Layout Edit Mode Guides (ELEGANCE free-placement mode)
      if (this.opts.layoutEditMode) {
        const hgActive = this.opts.draggingTarget === "hourglass" || this.opts.selectedTarget === "hourglass";
        const roActive = this.opts.draggingTarget === "readout" || this.opts.selectedTarget === "readout";
        this._drawLayoutGuide(ctx, layout.hg, hgActive);
        if (layout.hasReadout) {
          this._drawLayoutGuide(ctx, layout.ro, roActive);
        }
      }

      // 7. Pointer Ripples & Trails
      if (skin !== "plain") {
        this._updateAndDrawRipples(ctx, dt, skin);
        this._updateAndDrawTrails(ctx, dt, skin);
      }

      // 8. In-Canvas Warm Night-Tone Pass (below 45% dimmer)
      const dimmerVal = Number(this.opts.dimmer);
      if (!isNaN(dimmerVal) && dimmerVal < 45) {
        const nightT = clamp((45 - dimmerVal) / 35, 0, 1);
        const g = Math.round(255 - nightT * 18);
        const b = Math.round(255 - nightT * 54);
        ctx.save();
        ctx.globalCompositeOperation = "multiply";
        ctx.fillStyle = "rgb(255," + g + "," + b + ")";
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }

      ctx.restore();
    }

    _drawStyledDigits(ctx, label, ghostLabel, cx, yPos, fontSize, skin, alphaMul) {
      const mul = typeof alphaMul === "number" ? alphaMul : 1;
      ctx.save();
      ctx.font = "300 " + fontSize + "px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      if (skin === "nixie") {
        ctx.fillStyle = "rgba(90, 44, 20, " + (0.26 * mul).toFixed(3) + ")";
        ctx.fillText(ghostLabel, cx, yPos);

        ctx.globalCompositeOperation = "lighter";
        drawInverseSquareBloom(ctx, cx, yPos, fontSize * 0.5, fontSize * 1.4, fontSize * 2.8, "255,243,209", "255,110,26", "143,29,0", 0.24 * mul);

        ctx.strokeStyle = "rgba(255, 110, 26, " + (0.45 * mul).toFixed(3) + ")";
        ctx.lineWidth = Math.max(2.2, fontSize * 0.16);
        ctx.strokeText(label, cx, yPos);

        ctx.fillStyle = "rgba(255, 148, 56, " + (0.78 * mul).toFixed(3) + ")";
        ctx.fillText(label, cx, yPos);

        ctx.fillStyle = "rgba(255, 243, 209, " + (0.94 * mul).toFixed(3) + ")";
        ctx.fillText(label, cx, yPos);
      } else if (skin === "astrolabe") {
        ctx.fillStyle = "rgba(222, 196, 142, " + (0.64 * mul).toFixed(3) + ")";
        ctx.fillText(label, cx, yPos);
      } else if (skin === "plain") {
        ctx.fillStyle = "rgba(200, 206, 216, " + (0.44 * mul).toFixed(3) + ")";
        ctx.fillText(label, cx, yPos);
      } else {
        ctx.fillStyle = "rgba(226, 236, 250, " + (0.56 * mul).toFixed(3) + ")";
        ctx.fillText(label, cx, yPos);
      }
      ctx.restore();
    }

    _drawSubLabel(ctx, text, cx, yPos, fontSize, skin, alphaMul) {
      const mul = typeof alphaMul === "number" ? alphaMul : 1;
      ctx.save();
      ctx.font = "300 " + fontSize + "px Montserrat, -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      if (skin === "nixie") {
        ctx.fillStyle = "rgba(255, 196, 128, " + (0.62 * mul).toFixed(3) + ")";
      } else if (skin === "astrolabe") {
        ctx.fillStyle = "rgba(216, 190, 138, " + (0.58 * mul).toFixed(3) + ")";
      } else if (skin === "plain") {
        ctx.fillStyle = "rgba(196, 202, 212, " + (0.42 * mul).toFixed(3) + ")";
      } else {
        ctx.fillStyle = "rgba(218, 228, 244, " + (0.50 * mul).toFixed(3) + ")";
      }
      // Subtle wide tracking via spaced string for crisp Canvas rendering with zero blur overhead
      const tracked = String(text).split("").join(" ");
      ctx.fillText(tracked, cx, yPos);
      ctx.restore();
    }

    _drawClockOverlay(ctx, rx, ry, layout, nowDate, skin) {
      const showTime = !!this.opts.showDigitalTime;
      const showDate = !!this.opts.showDate;
      const mainSize = layout && layout.mainSize ? layout.mainSize : 16;
      const dateSize = layout && layout.dateSize ? layout.dateSize : 10;

      const w = WEEKDAYS[nowDate.getDay()] || "SUN";
      const d = String(nowDate.getDate()).padStart(2, "0");
      const m = MONTHS[nowDate.getMonth()] || "JAN";
      const dateLabel = w + "  " + d + "  " + m;

      if (showTime && showDate) {
        const hh = String(nowDate.getHours()).padStart(2, "0");
        const mm = String(nowDate.getMinutes()).padStart(2, "0");
        const gap = Math.max(15, mainSize * 0.98);
        this._drawStyledDigits(ctx, hh + ":" + mm, "88:88", rx, ry - gap * 0.42, mainSize, skin, 1);
        this._drawSubLabel(ctx, dateLabel, rx, ry + gap * 0.58, dateSize, skin, 1);
      } else if (showTime) {
        const hh = String(nowDate.getHours()).padStart(2, "0");
        const mm = String(nowDate.getMinutes()).padStart(2, "0");
        this._drawStyledDigits(ctx, hh + ":" + mm, "88:88", rx, ry, mainSize, skin, 1);
      } else if (showDate) {
        this._drawSubLabel(ctx, dateLabel, rx, ry, dateSize, skin, 1);
      }
    }

    _drawTimerReadout(ctx, rx, ry, layout, skin) {
      const safeMs = Math.max(0, Number(this.opts.timerRemainingMs) || 0);
      const totalSec = Math.ceil(safeMs / 1000);
      const mins = Math.floor(totalSec / 60);
      const secs = totalSec % 60;
      const label = String(mins).padStart(2, "0") + ":" + String(secs).padStart(2, "0");
      const mainSize = layout && layout.mainSize ? layout.mainSize : 16;
      const subSize = layout && layout.timerSubSize ? layout.timerSubSize : 9.5;
      const running = !!this.opts.timerRunning;
      const completed = !!this.opts.timerCompleted;
      const alphaMul = completed ? 0.92 : (running ? 1.0 : 0.68);
      const gap = Math.max(15, mainSize * 0.96);

      this._drawStyledDigits(ctx, label, "88:88", rx, ry - gap * 0.42, mainSize, skin, alphaMul);

      const subText = completed ? "COMPLETE" : (running ? "TIMER" : "PAUSED");
      this._drawSubLabel(ctx, subText, rx, ry + gap * 0.58, subSize, skin, running ? 0.82 : 0.62);
    }

    _updateAndDrawDust(ctx, W, H, dt, color) {
      ctx.save();
      ctx.fillStyle = color;
      for (let i = 0; i < this.dust.length; i++) {
        const p = this.dust[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.y < -0.02) { p.y = 1.02; p.x = Math.random(); }
        if (p.x < -0.02) p.x = 1.02;
        if (p.x > 1.02) p.x = -0.02;

        const twinkle = 0.4 + 0.6 * Math.sin(this.elapsedSec * 1.05 + p.phase);
        ctx.globalAlpha = twinkle * 0.7;
        ctx.beginPath();
        ctx.arc(p.x * W, p.y * H, p.r, 0, TWO_PI);
        ctx.fill();
      }
      ctx.restore();
    }

    _updateAndDrawRipples(ctx, dt, skin) {
      if (this.ripples.length === 0) return;
      const stroke =
        skin === "nixie"
          ? "255, 168, 86"
          : skin === "astrolabe"
          ? "222, 196, 142"
          : "224, 236, 252";

      ctx.save();
      ctx.lineWidth = 1;
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const r = this.ripples[i];
        r.age += dt;
        if (r.age >= r.life) {
          this._removeUnordered(this.ripples, i);
          continue;
        }
        const p = easeOutQuint(r.age / r.life);
        const radius = 4 + p * r.maxR;
        const alpha = (1 - r.age / r.life) * 0.4;
        ctx.strokeStyle = "rgba(" + stroke + "," + alpha.toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(r.x, r.y, radius, 0, TWO_PI);
        ctx.stroke();
      }
      ctx.restore();
    }

    _updateAndDrawTrails(ctx, dt, skin) {
      if (this.trails.length === 0) return;
      const fill =
        skin === "nixie"
          ? "255, 168, 86"
          : skin === "astrolabe"
          ? "222, 196, 142"
          : "232, 240, 252";

      ctx.save();
      for (let i = this.trails.length - 1; i >= 0; i--) {
        const tr = this.trails[i];
        tr.age += dt;
        if (tr.age >= tr.life) {
          this._removeUnordered(this.trails, i);
          continue;
        }
        tr.x += tr.vx * dt;
        tr.y += tr.vy * dt;
        tr.vx *= 0.96;
        tr.vy *= 0.96;
        const alpha = (1 - tr.age / tr.life) * 0.54;
        ctx.fillStyle = "rgba(" + fill + "," + alpha.toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, tr.r * (1 - (tr.age / tr.life) * 0.45), 0, TWO_PI);
        ctx.fill();
      }
      ctx.restore();
    }

    destroy() {
      this.stop();
      this.destroyed = true;
      this.dust.length = 0;
      this.glints.length = 0;
      this.creepPool.length = 0;
      this.impactPool.length = 0;
      this.dissolvePool.length = 0;
      this.trails.length = 0;
      this.ripples.length = 0;
      const releaseCanvas = function (c) {
        if (c && typeof c.width === "number") { c.width = 0; c.height = 0; }
      };
      if (this.sandTextures) {
        Object.keys(this.sandTextures).forEach((k) => releaseCanvas(this.sandTextures[k]));
      }
      releaseCanvas(this.hexTile);
      releaseCanvas(this.nixieMeshBuffer);
      releaseCanvas(this.causticsTile);
      this.sandTextures = {};
      this.walnutPattern = null;
      this.matteGrainPattern = null;
      this.hexTile = null;
      this.brushedTile = null;
      this.nixieMeshBuffer = null;
      this.causticsTile = null;
      this.slatePattern = null;
      this.constellation = null;
      this.celestial = null;
      this.aquaCondensation.length = 0;
      this.aquaBubbles.length = 0;
      this.cosmosStars.length = 0;
      this.opts.onFlipGearWind = null;
      this.opts.onFlipGong = null;
      this.opts.onFlipLock = null;
      if (this._gradCache) this._gradCache.clear();
      this._gradCache = null;
      this.ctx = null;
      this.canvas = null;
    }
  }

  global.App86400Renderer = Object.freeze({
    HourglassRenderer: HourglassRenderer
  });
})(window);


/* === renderer-backgrounds.js === */

/* ==========================================================================
   86400 — Background Layers (3D Constellation, Caustics, Celestial, Silk, Gallery, Flow) (v13.2 Modular Split)
   Pure structural split — zero behavioral changes.
   ========================================================================== */
(function (global) {
  "use strict";

  const {
    SECONDS_PER_DAY,
    TWO_PI,
    DEG_TO_RAD,
    GEAR_MODULE,
    MAX_DUST,
    MAX_GLINTS,
    MAX_CREEP,
    MAX_IMPACT,
    MAX_DISSOLVE,
    clamp,
    lerp,
    lerpRgb,
    rgbStr,
    hslToRgb,
    getCosmosPalette,
    drawCrossLensFlare,
    easeMechanicalFlip,
    easeOutQuint,
    easeInOutSine,
    getMeshedAngle,
    drawInverseSquareBloom,
    FLOW_PALETTES,
    getFlowPalette,
    BG_SKIN_PALETTES,
    getBgPalette,
    resolveBackgroundId,
    createCausticsTile,
    createSlateNoiseTile,
    UNIT,
    evalCubic,
    buildSymmetricalGeometry,
    GEOMS,
    GEOM,
    createSandTexture,
    createWalnutTexture,
    createHexMeshTile,
    createBrushedMetalPattern,
    createMatteGrainTile,
    drawFiligreeGear
  } = global.__App86400RendererInternal;

  const HourglassRenderer = global.App86400Renderer.HourglassRenderer;

  Object.assign(HourglassRenderer.prototype, {
    _drawBackgroundLayer(ctx, W, H, bgId, skin, hourFloat, nowDate, dt, flip, hourlyPulse) {
      let bp = getBgPalette(skin);
      if (skin === "cosmos") {
        const cp = getCosmosPalette(this.opts.cosmosHue);
        bp = { base: "#01030a", primary: cp.main, accent: cp.bright };
      }
      const speedMult = flip && flip.flipping ? 2.0 : 1.0;
      this.bgClock += dt * speedMult;

      // 1) PURE BLACK (Free)
      if (bgId === "pure_black") {
        ctx.fillStyle = "#000000";
        ctx.fillRect(0, 0, W, H);
        if (skin === "nixie") {
          const flicker = 0.94 + Math.sin(this.elapsedSec * 17.3) * 0.03 + Math.sin(this.elapsedSec * 6.1) * 0.025;
          const halo = ctx.createRadialGradient(W / 2, H / 2, 12, W / 2, H / 2, Math.max(W, H) * 0.42);
          halo.addColorStop(0, "rgba(255, 110, 26, " + (0.09 * flicker).toFixed(3) + ")");
          halo.addColorStop(0.42, "rgba(143, 29, 0, " + (0.04 * flicker).toFixed(3) + ")");
          halo.addColorStop(1, "rgba(0, 0, 0, 0)");
          ctx.fillStyle = halo;
          ctx.fillRect(0, 0, W, H);
        }
        return;
      }

      // 2) STUDIO VIGNETTE (Free — Architectural Slate Harmony with Subtle Skin Tint)
      if (bgId === "studio_vignette") {
        ctx.fillStyle = "#080a0e";
        ctx.fillRect(0, 0, W, H);
        if (!this.slatePattern) {
          this.slatePattern = ctx.createPattern(createSlateNoiseTile(), "repeat");
        }
        if (this.slatePattern) {
          ctx.save();
          ctx.globalAlpha = 0.55;
          ctx.fillStyle = this.slatePattern;
          ctx.fillRect(0, 0, W, H);
          ctx.restore();
        }
        const tint = lerpRgb([30, 34, 42], bp.primary, 0.14);
        const vgKey = "bg_sv|" + W + "|" + H + "|" + tint[0] + "," + tint[1] + "," + tint[2];
        const vg = this._getCachedGradient(vgKey, function () {
          const g = ctx.createRadialGradient(W * 0.5, H * 0.46, 10, W * 0.5, H * 0.5, Math.max(W, H) * 0.58);
          g.addColorStop(0.00, rgbStr(tint, 0.46));
          g.addColorStop(0.55, rgbStr(tint, 0.14));
          g.addColorStop(1.00, "rgba(0, 0, 0, 0.96)");
          return g;
        });
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, W, H);

        // Subtle architectural plinth horizon below hourglass
        const floorY = H * 0.83;
        const fgKey = "bg_svf|" + W + "|" + H + "|" + tint[0] + "," + tint[1] + "," + tint[2];
        const fg = this._getCachedGradient(fgKey, function () {
          const g = ctx.createRadialGradient(W * 0.5, floorY, 4, W * 0.5, floorY, Math.min(W, H) * 0.40);
          g.addColorStop(0, rgbStr(tint, 0.14));
          g.addColorStop(1, "rgba(0, 0, 0, 0)");
          return g;
        });
        ctx.fillStyle = fg;
        ctx.fillRect(0, floorY - 48, W, 96);
        return;
      }

      // 3) TIME FLOW (Paid - Existing Time-of-Day Wave)
      if (bgId === "time_flow") {
        const pal = getFlowPalette(hourFloat);
        const grad = ctx.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, rgbStr(pal.bgTop));
        grad.addColorStop(1, rgbStr(pal.bgBot));
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);

        const spot = ctx.createRadialGradient(W / 2, H / 2, 12, W / 2, H / 2, Math.max(W, H) * 0.44);
        spot.addColorStop(0, rgbStr(pal.waveA, 0.08 + hourlyPulse));
        spot.addColorStop(0.6, rgbStr(pal.waveB, 0.022));
        spot.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = spot;
        ctx.fillRect(0, 0, W, H);

        this._drawFlowWaves(ctx, W, H, hourFloat, 1.0 + hourlyPulse * 4);
        return;
      }

      // Base dark canvas for remaining Paid dynamic backgrounds
      ctx.fillStyle = bp.base;
      ctx.fillRect(0, 0, W, H);

      // 4) CONSTELLATION 3D (Paid Flagship - 3D Network Starfield)
      if (bgId === "constellation_3d") {
        this._drawConstellation3D(ctx, W, H, bp, nowDate, dt, flip, hourlyPulse);
        return;
      }

      // 5) CAUSTICS (Paid - Water Light Mesh)
      if (bgId === "caustics") {
        this._drawCausticsBg(ctx, W, H, bp, hourlyPulse);
        return;
      }

      // 6) CELESTIAL DRIFT (Paid - Fine Orbital Rings & Stars)
      if (bgId === "celestial_drift") {
        this._drawCelestialDriftBg(ctx, W, H, bp, dt, hourlyPulse);
        return;
      }

      // 7) SILK VEIL (Paid - 14s Breathing Light Curtain)
      if (bgId === "silk_veil") {
        this._drawSilkVeilBg(ctx, W, H, bp, hourlyPulse);
        return;
      }

      // 8) GALLERY SPOT (Paid - Slate Texture & Indirect Spotlights)
      if (bgId === "gallery_spot") {
        this._drawGallerySpotBg(ctx, W, H, bp, hourlyPulse);
        return;
      }
    },

    _drawConstellation3D(ctx, W, H, bp, nowDate, dt, flip, hourlyPulse) {
      const st = this.constellation;
      if (!st) return;

      const rotSpeed = flip && flip.flipping ? 0.22 : 0.045;
      st.angY += dt * rotSpeed;

      // Active cluster shifts quietly every minute (0..6)
      const activeCluster = (nowDate.getHours() * 60 + nowDate.getMinutes()) % st.centers.length;
      const ca = Math.cos(st.angY);
      const sa = Math.sin(st.angY);

      const tc = st.centers[activeCluster];
      const trx = tc[0] * ca - tc[2] * sa;
      const targetCamX = clamp(-trx * W * 0.12, -W * 0.06, W * 0.06);
      const targetCamY = clamp(-tc[1] * H * 0.10, -H * 0.06, H * 0.06);
      const camLerp = Math.min(1, dt * 0.6);
      st.camX += (targetCamX - st.camX) * camLerp;
      st.camY += (targetCamY - st.camY) * camLerp;

      const sc = Math.min(W, H) * 0.78;
      const cx = W * 0.5 + st.camX;
      const cy = H * 0.5 + st.camY;

      // Zero-GC 3D perspective projection into preallocated Float32Arrays
      const N = st.count;
      const nx = st.nx, ny = st.ny, nz = st.nz;
      const px = st.px, py = st.py, pz = st.pz, pp = st.pp;
      for (let i = 0; i < N; i++) {
        const rx = nx[i] * ca - nz[i] * sa;
        const rz = nx[i] * sa + nz[i] * ca;
        const p = 1.75 / (2.25 - rz);
        px[i] = cx + rx * sc * p;
        py[i] = cy + ny[i] * sc * p;
        pz[i] = rz;
        pp[i] = p;
      }

      // Soft radial aura on active cluster
      const acRz = tc[0] * sa + tc[2] * ca;
      const acP = 1.75 / (2.25 - acRz);
      const acX = cx + trx * sc * acP;
      const acY = cy + tc[1] * sc * acP;
      const auraR = Math.min(W, H) * 0.36;
      const auraG = ctx.createRadialGradient(acX, acY, 4, acX, acY, auraR);
      auraG.addColorStop(0, rgbStr(bp.accent, 0.11 + hourlyPulse));
      auraG.addColorStop(0.5, rgbStr(bp.primary, 0.04));
      auraG.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = auraG;
      ctx.fillRect(0, 0, W, H);

      // 2-Pass Batched Edge Drawing (Inactive pass -> Active pass)
      const E = st.edgeCount;
      const eA = st.edgeA, eB = st.edgeB, nc = st.nc;

      ctx.save();
      ctx.lineWidth = 0.5;
      ctx.strokeStyle = rgbStr(bp.primary, 0.075 + hourlyPulse * 0.5);
      ctx.beginPath();
      for (let i = 0; i < E; i++) {
        const a = eA[i], b = eB[i];
        if (nc[a] === activeCluster && nc[b] === activeCluster) continue;
        ctx.moveTo(px[a], py[a]);
        ctx.lineTo(px[b], py[b]);
      }
      ctx.stroke();

      ctx.lineWidth = 0.75;
      ctx.strokeStyle = rgbStr(bp.accent, 0.20 + hourlyPulse);
      ctx.beginPath();
      for (let i = 0; i < E; i++) {
        const a = eA[i], b = eB[i];
        if (!(nc[a] === activeCluster && nc[b] === activeCluster)) continue;
        ctx.moveTo(px[a], py[a]);
        ctx.lineTo(px[b], py[b]);
      }
      ctx.stroke();

      // 3-Bucket Depth Node Drawing (zero sorting)
      const buckets = [
        { min: -2.0, max: -0.15, alpha: 0.25 },
        { min: -0.15, max: 0.18, alpha: 0.48 },
        { min: 0.18, max: 2.0,   alpha: 0.78 }
      ];
      const nr = st.nr;
      const safeR2 = Math.pow(Math.min(W, H) * 0.30, 2);

      for (let b = 0; b < 3; b++) {
        const bk = buckets[b];
        for (let i = 0; i < N; i++) {
          const z = pz[i];
          if (z < bk.min || z >= bk.max) continue;
          const isAct = nc[i] === activeCluster;
          const dxC = px[i] - W * 0.5;
          const dyC = py[i] - H * 0.5;
          const centerDim = (dxC * dxC + dyC * dyC) < safeR2 ? 0.62 : 1.0;

          ctx.fillStyle = isAct ? rgbStr(bp.accent) : rgbStr(bp.primary);
          ctx.globalAlpha = clamp((bk.alpha + (isAct ? 0.18 : 0) + hourlyPulse) * centerDim, 0, 0.92);
          ctx.beginPath();
          ctx.arc(px[i], py[i], clamp(nr[i] * pp[i] * (isAct ? 1.05 : 0.85), 0.35, 1.55), 0, TWO_PI);
          ctx.fill();
        }
      }
      ctx.restore();
    },

    _drawCausticsBg(ctx, W, H, bp, hourlyPulse) {
      if (!this.causticsTile) this.causticsTile = createCausticsTile();
      const t = this.bgClock;
      const baseAlpha = 0.085 + hourlyPulse;

      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      // Layer 1
      ctx.save();
      ctx.globalAlpha = baseAlpha;
      ctx.translate(W * 0.5 + Math.sin(t * 0.14) * 36, H * 0.5 + Math.cos(t * 0.11) * 28);
      ctx.rotate(t * 0.015);
      const scale1 = Math.max(W, H) * 1.45;
      ctx.drawImage(this.causticsTile, -scale1 * 0.5, -scale1 * 0.5, scale1, scale1);
      ctx.restore();

      // Layer 2 (counter-drifting)
      ctx.save();
      ctx.globalAlpha = baseAlpha * 0.72;
      ctx.translate(W * 0.5 - Math.cos(t * 0.12) * 32, H * 0.5 + Math.sin(t * 0.15) * 24);
      ctx.rotate(-t * 0.012 + 0.8);
      const scale2 = Math.max(W, H) * 1.3;
      ctx.drawImage(this.causticsTile, -scale2 * 0.5, -scale2 * 0.5, scale2, scale2);
      ctx.restore();

      // Tint wash
      ctx.globalCompositeOperation = "source-atop";
      ctx.fillStyle = rgbStr(bp.primary, 0.55);
      ctx.fillRect(0, 0, W, H);
      ctx.restore();

      // Edge vignette fade to pure black
      const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.15, W / 2, H / 2, Math.max(W, H) * 0.56);
      vg.addColorStop(0, "rgba(0,0,0,0)");
      vg.addColorStop(1, "rgba(0,0,0,0.92)");
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);
    },

    _drawCelestialDriftBg(ctx, W, H, bp, dt, hourlyPulse) {
      const cel = this.celestial;
      if (!cel) return;
      const cx = W * 0.5;
      const cy = H * 0.5;
      const minDim = Math.min(W, H);

      ctx.save();
      // Twinkling micro-stars
      for (let i = 0; i < cel.stars.length; i++) {
        const s = cel.stars[i];
        const tw = Math.pow(Math.max(0, Math.sin(this.elapsedSec * s.speed + s.phase)), 6);
        if (tw < 0.04) continue;
        ctx.fillStyle = rgbStr(bp.accent, clamp(tw * 0.55 + hourlyPulse, 0, 0.85));
        ctx.beginPath();
        ctx.arc(s.x * W, s.y * H, s.r, 0, TWO_PI);
        ctx.fill();
      }

      // 5 hairline orbital rings
      ctx.lineWidth = 0.55;
      for (let i = 0; i < cel.orbits.length; i++) {
        const o = cel.orbits[i];
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(o.tilt + this.bgClock * 0.004 * (i % 2 === 0 ? 1 : -1));
        ctx.strokeStyle = rgbStr(bp.primary, o.alpha + hourlyPulse * 0.6);
        ctx.beginPath();
        ctx.ellipse(0, 0, minDim * o.rx, minDim * o.ry, 0, 0, TWO_PI);
        ctx.stroke();
        ctx.restore();
      }

      // 14 orbiting micro-bodies
      for (let i = 0; i < cel.bodies.length; i++) {
        const b = cel.bodies[i];
        b.angle += b.speed * dt;
        const o = cel.orbits[b.orbitIdx];
        const rot = o.tilt + this.bgClock * 0.004 * (b.orbitIdx % 2 === 0 ? 1 : -1);
        const lx = Math.cos(b.angle) * minDim * o.rx;
        const ly = Math.sin(b.angle) * minDim * o.ry;
        const bx = cx + lx * Math.cos(rot) - ly * Math.sin(rot);
        const by = cy + lx * Math.sin(rot) + ly * Math.cos(rot);

        ctx.fillStyle = rgbStr(bp.accent, 0.62 + hourlyPulse);
        ctx.beginPath();
        ctx.arc(bx, by, b.r, 0, TWO_PI);
        ctx.fill();
      }
      ctx.restore();
    },

    _drawSilkVeilBg(ctx, W, H, bp, hourlyPulse) {
      const breath = Math.sin((this.bgClock * TWO_PI) / 14.0);
      const t = this.bgClock * 0.24;

      ctx.save();
      ctx.translate(W * 0.5, H * 0.5);
      ctx.rotate(-24 * DEG_TO_RAD);

      const span = Math.max(W, H) * 1.4;
      for (let i = 0; i < 3; i++) {
        const yOff = (i - 1) * 78 + breath * (14 + i * 6);
        const amp = 28 + i * 14 + breath * 10;
        const width = 120 + i * 44;
        const alpha = (0.045 + i * 0.018 + (breath + 1) * 0.015 + hourlyPulse);

        const g = ctx.createLinearGradient(-span * 0.5, yOff - width * 0.5, span * 0.5, yOff + width * 0.5);
        g.addColorStop(0, "rgba(0,0,0,0)");
        g.addColorStop(0.3, rgbStr(i === 1 ? bp.accent : bp.primary, alpha));
        g.addColorStop(0.7, rgbStr(bp.primary, alpha * 0.8));
        g.addColorStop(1, "rgba(0,0,0,0)");

        ctx.strokeStyle = g;
        ctx.lineWidth = width;
        ctx.beginPath();
        const step = Math.max(24, Math.round(span / 24));
        for (let x = -span * 0.5; x <= span * 0.5; x += step) {
          const y = yOff + Math.sin(x * 0.0042 + t + i * 1.7) * amp;
          if (x === -span * 0.5) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();
    },

    _drawGallerySpotBg(ctx, W, H, bp, hourlyPulse) {
      if (!this.slatePattern) {
        this.slatePattern = ctx.createPattern(createSlateNoiseTile(), "repeat");
      }
      ctx.fillStyle = "#06070a";
      ctx.fillRect(0, 0, W, H);
      if (this.slatePattern) {
        ctx.fillStyle = this.slatePattern;
        ctx.fillRect(0, 0, W, H);
      }

      const sway = Math.sin((this.bgClock * TWO_PI) / 22.0);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      // Left-top indirect spot
      const x1 = W * (0.28 + sway * 0.05);
      const g1 = ctx.createRadialGradient(x1, H * 0.12, 10, x1, H * 0.36, Math.max(W, H) * 0.62);
      g1.addColorStop(0, rgbStr(bp.accent, 0.095 + hourlyPulse));
      g1.addColorStop(0.5, rgbStr(bp.primary, 0.032));
      g1.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, W, H);

      // Right-top subtle fill spot
      const x2 = W * (0.74 - sway * 0.04);
      const g2 = ctx.createRadialGradient(x2, H * 0.18, 10, x2, H * 0.44, Math.max(W, H) * 0.52);
      g2.addColorStop(0, rgbStr(bp.primary, 0.065 + hourlyPulse * 0.6));
      g2.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, W, H);

      // Architectural grounding reflection band below hourglass
      const floorY = H * 0.83;
      const fg = ctx.createRadialGradient(W * 0.5, floorY, 4, W * 0.5, floorY, Math.min(W, H) * 0.42);
      fg.addColorStop(0, rgbStr(bp.accent, 0.055));
      fg.addColorStop(0.45, rgbStr(bp.primary, 0.038));
      fg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = fg;
      ctx.fillRect(0, floorY - 48, W, 96);

      ctx.restore();
    },

    _drawFlowWaves(ctx, W, H, hourFloat, alphaMult) {
      const pal = getFlowPalette(hourFloat);
      const t = this.elapsedSec * 0.36;
      const ribbons = [
        { yRatio: 0.46, amp: 38, freq: 0.0038, speed: 0.9,  width: 54, col: pal.waveA, alpha: 0.06 },
        { yRatio: 0.54, amp: 30, freq: 0.0052, speed: -0.65, width: 30, col: pal.waveB, alpha: 0.05 },
        { yRatio: 0.49, amp: 20, freq: 0.0032, speed: 0.5,  width: 1.15, col: pal.waveA, alpha: 0.24 },
        { yRatio: 0.53, amp: 24, freq: 0.0046, speed: -0.4, width: 0.85, col: pal.waveB, alpha: 0.20 },
        { yRatio: 0.51, amp: 14, freq: 0.0064, speed: 0.75, width: 0.65, col: [240, 246, 255], alpha: 0.13 }
      ];

      ctx.save();
      for (let i = 0; i < ribbons.length; i++) {
        const rb = ribbons[i];
        const yBase = H * rb.yRatio;
        ctx.beginPath();
        const step = Math.max(12, Math.round(W / 48));
        for (let x = 0; x <= W + step; x += step) {
          const y =
            yBase +
            Math.sin(x * rb.freq + t * rb.speed + i * 1.35) * rb.amp +
            Math.cos(x * rb.freq * 1.65 - t * 0.55) * (rb.amp * 0.34);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        const g = ctx.createLinearGradient(0, 0, W, 0);
        g.addColorStop(0, rgbStr(rb.col, 0));
        g.addColorStop(0.22, rgbStr(rb.col, rb.alpha * alphaMult));
        g.addColorStop(0.78, rgbStr(rb.col, rb.alpha * alphaMult));
        g.addColorStop(1, rgbStr(rb.col, 0));
        ctx.strokeStyle = g;
        ctx.lineWidth = rb.width;
        ctx.stroke();
      }
      ctx.restore();
    }
  });
})(window);


/* === renderer-mechanisms.js === */

/* ==========================================================================
   86400 — Hourglass Unit, Astrolabe Gears, Nixie Tubes, Cosmos Armillary Rings & Floor Bounce (v13.2 Modular Split)
   Pure structural split — zero behavioral changes.
   ========================================================================== */
(function (global) {
  "use strict";

  const {
    SECONDS_PER_DAY,
    TWO_PI,
    DEG_TO_RAD,
    GEAR_MODULE,
    MAX_DUST,
    MAX_GLINTS,
    MAX_CREEP,
    MAX_IMPACT,
    MAX_DISSOLVE,
    clamp,
    lerp,
    lerpRgb,
    rgbStr,
    hslToRgb,
    getCosmosPalette,
    drawCrossLensFlare,
    easeMechanicalFlip,
    easeOutQuint,
    easeInOutSine,
    getMeshedAngle,
    drawInverseSquareBloom,
    FLOW_PALETTES,
    getFlowPalette,
    BG_SKIN_PALETTES,
    getBgPalette,
    resolveBackgroundId,
    createCausticsTile,
    createSlateNoiseTile,
    UNIT,
    evalCubic,
    buildSymmetricalGeometry,
    GEOMS,
    GEOM,
    createSandTexture,
    createWalnutTexture,
    createHexMeshTile,
    createBrushedMetalPattern,
    createMatteGrainTile,
    drawFiligreeGear
  } = global.__App86400RendererInternal;

  const HourglassRenderer = global.App86400Renderer.HourglassRenderer;

  Object.assign(HourglassRenderer.prototype, {
    _drawAstrolabeMechanism(ctx, cx, cy, unitScale, progress, alpha, skin) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(unitScale, unitScale);

      const goldLine = skin === "nixie"
        ? "rgba(255, 138, 56, 0.56)"
        : "rgba(222, 196, 142, 0.64)";
      const goldSoft = skin === "nixie"
        ? "rgba(232, 108, 32, 0.24)"
        : "rgba(216, 190, 138, 0.26)";

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = goldSoft;
      ctx.lineWidth = 0.85;

      const outerR = 238;
      const innerR = 214;
      ctx.beginPath();
      ctx.arc(0, 0, outerR, 0, TWO_PI);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, innerR, 0, TWO_PI);
      ctx.stroke();

      ctx.globalAlpha = alpha * 0.42;
      ctx.beginPath();
      ctx.arc(0, 0, 168, 0, TWO_PI);
      ctx.stroke();
      ctx.globalAlpha = alpha;

      ctx.beginPath();
      ctx.moveTo(-262, 0);
      ctx.lineTo(-outerR, 0);
      ctx.moveTo(outerR, 0);
      ctx.lineTo(262, 0);
      ctx.moveTo(0, -258);
      ctx.lineTo(0, -outerR);
      ctx.moveTo(0, outerR);
      ctx.lineTo(0, 258);
      ctx.stroke();

      for (let i = 0; i < 72; i++) {
        const a = (i * TWO_PI) / 72 - Math.PI / 2;
        const isHour = i % 3 === 0;
        const isCardinal = i % 18 === 0;
        const r1 = innerR + 3;
        const r2 = isCardinal ? outerR - 1 : isHour ? outerR - 4 : innerR + 10;
        ctx.strokeStyle = isHour ? goldLine : goldSoft;
        ctx.lineWidth = isCardinal ? 1.2 : isHour ? 0.95 : 0.55;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
        ctx.stroke();
      }

      ctx.strokeStyle = skin === "nixie" ? "rgba(255, 206, 138, 0.88)" : "rgba(246, 232, 198, 0.86)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, outerR + 6, -Math.PI / 2, -Math.PI / 2 + progress * TWO_PI);
      ctx.stroke();
      ctx.restore();

      const rL = (72 * GEAR_MODULE) / 2;
      const rM = (54 * GEAR_MODULE) / 2;
      const rSA = (36 * GEAR_MODULE) / 2;
      const rSB = (27 * GEAR_MODULE) / 2;

      const posL = { x: 42, y: -16 };
      const thetaL = this.gearMasterAngle;

      const phiLM = 198 * DEG_TO_RAD;
      const posM = {
        x: posL.x + Math.cos(phiLM) * (rL + rM),
        y: posL.y + Math.sin(phiLM) * (rL + rM)
      };
      const thetaM = getMeshedAngle(thetaL, 72, 54, phiLM);

      const phiLSA = 116 * DEG_TO_RAD;
      const posSA = {
        x: posL.x + Math.cos(phiLSA) * (rL + rSA),
        y: posL.y + Math.sin(phiLSA) * (rL + rSA)
      };
      const thetaSA = getMeshedAngle(thetaL, 72, 36, phiLSA);

      const phiMSB = 94 * DEG_TO_RAD;
      const posSB = {
        x: posM.x + Math.cos(phiMSB) * (rM + rSB),
        y: posM.y + Math.sin(phiMSB) * (rM + rSB)
      };
      const thetaSB = getMeshedAngle(thetaM, 54, 27, phiMSB);

      drawFiligreeGear(ctx, posSB.x, posSB.y, 27, thetaSB, alpha * 0.44, goldSoft, 3);
      drawFiligreeGear(ctx, posSA.x, posSA.y, 36, thetaSA, alpha * 0.54, goldSoft, 4);
      drawFiligreeGear(ctx, posM.x, posM.y, 54, thetaM, alpha * 0.66, goldLine, 5);
      drawFiligreeGear(ctx, posL.x, posL.y, 72, thetaL, alpha * 0.82, goldLine, 6);

      ctx.restore();
    },

    _traceGlassPath(ctx, pts) {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(-pts[i].x, pts[i].y);
      ctx.closePath();
    },

    _traceSideCurve(ctx, pts, sign) {
      ctx.beginPath();
      ctx.moveTo(sign * pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(sign * pts[i].x, pts[i].y);
      }
    },

    _drawNixieTubeBack(ctx, upperTopY, lowerPeakY, flicker) {
      const tubeW = 108;
      const tubeH = 192;

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(-tubeW, -tubeH, tubeW * 2, tubeH * 2, 26);
      ctx.clip();

      const bg = ctx.createLinearGradient(-tubeW, 0, tubeW, 0);
      bg.addColorStop(0, "rgba(34, 16, 8, 0.58)");
      bg.addColorStop(0.16, "rgba(7, 4, 3, 0.90)");
      bg.addColorStop(0.5, "rgba(11, 5, 3, 0.80)");
      bg.addColorStop(0.84, "rgba(7, 4, 3, 0.90)");
      bg.addColorStop(1, "rgba(34, 16, 8, 0.58)");
      ctx.fillStyle = bg;
      ctx.fillRect(-tubeW, -tubeH, tubeW * 2, tubeH * 2);

      [-1, 1].forEach(function (hSign) {
        const rx = hSign * 92;
        const rodG = ctx.createLinearGradient(rx - 2.2, 0, rx + 2.2, 0);
        rodG.addColorStop(0, "#0e0c0d");
        rodG.addColorStop(0.42, "#4f4038");
        rodG.addColorStop(0.75, "#231c1a");
        rodG.addColorStop(1, "#0b090a");
        ctx.fillStyle = rodG;
        ctx.fillRect(rx - 2, -tubeH + 6, 4, (tubeH - 6) * 2);

        // Luminous orange rim-light along inner edge of support rod facing the tube center
        const innerEdgeX = rx - hSign * 2.1;
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = "rgba(255, 146, 44, " + (0.52 * flicker).toFixed(3) + ")";
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(innerEdgeX, -tubeH + 18);
        ctx.lineTo(innerEdgeX, tubeH - 18);
        ctx.stroke();
        ctx.restore();

        [-152, -74, 74, 152].forEach(function (by) {
          ctx.fillStyle = "#292322";
          ctx.strokeStyle = "rgba(255, 160, 80, 0.20)";
          ctx.lineWidth = 0.75;
          ctx.beginPath();
          ctx.roundRect(rx - 4.8, by - 3.8, 9.6, 7.6, 2);
          ctx.fill();
          ctx.stroke();
        });
      });

      [-1, 1].forEach(function (vSign) {
        const my = vSign * 176;
        ctx.strokeStyle = "rgba(220, 198, 174, 0.24)";
        ctx.fillStyle = "rgba(255, 228, 200, 0.045)";
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.roundRect(-98, my - 3.5, 196, 7, 3);
        ctx.fill();
        ctx.stroke();

        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const mv = ctx.createRadialGradient(0, vSign * 172, 2, 0, vSign * 172, 54);
        mv.addColorStop(0, "rgba(110, 130, 255, " + (0.065 * flicker).toFixed(3) + ")");
        mv.addColorStop(1, "rgba(110, 130, 255, 0)");
        ctx.fillStyle = mv;
        ctx.fillRect(-60, vSign < 0 ? -192 : 118, 120, 74);
        ctx.restore();
      });

      // Unlit Cathode Wire Stack Silhouettes
      ctx.save();
      ctx.strokeStyle = "rgba(92, 46, 22, 0.24)";
      ctx.lineWidth = 1.05;
      for (let d = -1; d <= 1; d++) {
        const ox = d * 3.5;
        ctx.beginPath();
        ctx.moveTo(-42 + ox, -148);
        ctx.lineTo(42 + ox, -148);
        ctx.moveTo(-42 + ox, 148);
        ctx.lineTo(42 + ox, 148);
        ctx.moveTo(-26 + ox, -110);
        ctx.lineTo(26 + ox, -110);
        ctx.moveTo(-26 + ox, 110);
        ctx.lineTo(26 + ox, 110);
        ctx.stroke();
      }
      ctx.restore();

      // Lit-Only Hexagonal Anode Mesh
      if (!this.hexTile) this.hexTile = createHexMeshTile();
      if (!this.nixieMeshBuffer) {
        this.nixieMeshBuffer = document.createElement("canvas");
        this.nixieMeshBuffer.width = 220;
        this.nixieMeshBuffer.height = 390;
      }
      const mb = this.nixieMeshBuffer;
      const mctx = mb.getContext("2d");
      mctx.clearRect(0, 0, mb.width, mb.height);
      mctx.globalCompositeOperation = "source-over";
      const pat = mctx.createPattern(this.hexTile, "repeat");
      mctx.fillStyle = pat;
      mctx.fillRect(0, 0, mb.width, mb.height);

      mctx.globalCompositeOperation = "destination-in";
      const cxM = mb.width / 2;
      const cyM = mb.height / 2;
      const maskG = mctx.createRadialGradient(cxM, cyM, 8, cxM, cyM, 148);
      maskG.addColorStop(0, "rgba(255, 255, 255, " + (0.78 * flicker).toFixed(3) + ")");
      maskG.addColorStop(0.45, "rgba(255, 255, 255, " + (0.34 * flicker).toFixed(3) + ")");
      maskG.addColorStop(0.82, "rgba(255, 255, 255, 0.05)");
      maskG.addColorStop(1, "rgba(255, 255, 255, 0)");
      mctx.fillStyle = maskG;
      mctx.fillRect(0, 0, mb.width, mb.height);

      ctx.drawImage(mb, -110, -195, 220, 390);

      // Luminous inner-tube neon discharge glow illuminating cathode mesh & glass walls
      drawInverseSquareBloom(
        ctx, 0, lowerPeakY + 18,
        18, 68, 146,
        "255, 246, 220", "255, 132, 34", "178, 42, 0",
        0.64 * flicker
      );
      drawInverseSquareBloom(
        ctx, 0, upperTopY + 22,
        14, 56, 124,
        "255, 246, 220", "255, 132, 34", "178, 42, 0",
        0.50 * flicker
      );
      // Warm glowing plasma aura around capillary waist
      drawInverseSquareBloom(
        ctx, 0, 0,
        6, 26, 72,
        "255, 246, 220", "255, 138, 36", "164, 34, 0",
        0.38 * flicker
      );

      ctx.restore();
    },

    _drawNixieTubeFront(ctx) {
      const tubeW = 108;
      const tubeH = 192;
      const grain = this._getMatteGrainPattern(ctx);

      ctx.save();
      // 1. Subtle studio soft-box reflection bands (restrained so hard edges lead)
      const lg = ctx.createLinearGradient(-tubeW + 5, 0, -tubeW + 22, 0);
      lg.addColorStop(0, "rgba(255, 244, 226, 0.02)");
      lg.addColorStop(0.22, "rgba(255, 246, 232, 0.24)");
      lg.addColorStop(0.48, "rgba(255, 214, 174, 0.06)");
      lg.addColorStop(1, "rgba(255, 200, 150, 0)");
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.roundRect(-tubeW + 6, -tubeH + 18, 16, (tubeH - 18) * 2, 6);
      ctx.fill();

      const rg = ctx.createLinearGradient(tubeW - 14, 0, tubeW - 4, 0);
      rg.addColorStop(0, "rgba(255, 190, 125, 0)");
      rg.addColorStop(0.72, "rgba(255, 182, 112, 0.14)");
      rg.addColorStop(1, "rgba(255, 228, 192, 0.04)");
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.roundRect(tubeW - 14, -tubeH + 22, 10, (tubeH - 22) * 2, 4);
      ctx.fill();

      // 2. Hard borosilicate glass DOUBLE-EDGE: dark inner refraction wall + razor 1.2px specular edge
      // Inner refraction dark shadow (glass wall thickness)
      ctx.strokeStyle = "rgba(0, 0, 0, 0.72)";
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.roundRect(-tubeW + 2.8, -tubeH + 2.8, (tubeW - 2.8) * 2, (tubeH - 2.8) * 2, 23.5);
      ctx.stroke();

      // Razor vertical specular edge highlights along left & right walls
      const leftEdgeG = ctx.createLinearGradient(0, -tubeH + 22, 0, tubeH - 22);
      leftEdgeG.addColorStop(0.00, "rgba(255, 240, 216, 0.14)");
      leftEdgeG.addColorStop(0.18, "rgba(255, 250, 240, 0.62)");
      leftEdgeG.addColorStop(0.50, "rgba(255, 236, 206, 0.44)");
      leftEdgeG.addColorStop(0.82, "rgba(255, 250, 240, 0.58)");
      leftEdgeG.addColorStop(1.00, "rgba(255, 214, 162, 0.16)");
      ctx.strokeStyle = leftEdgeG;
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.moveTo(-tubeW + 0.7, -tubeH + 26);
      ctx.lineTo(-tubeW + 0.7, tubeH - 26);
      ctx.stroke();

      // Secondary crisp inner-wall refraction line (left)
      ctx.strokeStyle = "rgba(255, 212, 158, 0.30)";
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(-tubeW + 4.8, -tubeH + 28);
      ctx.lineTo(-tubeW + 4.8, tubeH - 28);
      ctx.stroke();

      // Razor vertical specular edge highlight (right wall)
      const rightEdgeG = ctx.createLinearGradient(0, -tubeH + 22, 0, tubeH - 22);
      rightEdgeG.addColorStop(0.00, "rgba(255, 214, 166, 0.10)");
      rightEdgeG.addColorStop(0.22, "rgba(255, 238, 212, 0.46)");
      rightEdgeG.addColorStop(0.50, "rgba(255, 196, 134, 0.34)");
      rightEdgeG.addColorStop(0.80, "rgba(255, 238, 212, 0.44)");
      rightEdgeG.addColorStop(1.00, "rgba(255, 186, 120, 0.12)");
      ctx.strokeStyle = rightEdgeG;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(tubeW - 0.7, -tubeH + 26);
      ctx.lineTo(tubeW - 0.7, tubeH - 26);
      ctx.stroke();

      // Outer glass tube contour
      ctx.strokeStyle = "rgba(255, 194, 132, 0.44)";
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.roundRect(-tubeW, -tubeH, tubeW * 2, tubeH * 2, 26);
      ctx.stroke();

      // 3. Subtle analog film grain over tube glass (removes digital vector smoothness)
      if (grain) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(-tubeW, -tubeH, tubeW * 2, tubeH * 2, 26);
        ctx.clip();
        ctx.globalAlpha = 0.36;
        ctx.fillStyle = grain;
        ctx.fillRect(-tubeW, -tubeH, tubeW * 2, tubeH * 2);
        ctx.restore();
      }
      ctx.restore();
    }

    /* ======================================================================
       Main Hourglass Unit Renderer
       ====================================================================== */,

    _drawHourglassUnit(ctx, skin, progress, secPhase, flip, secKey, dt) {
      const remaining = 1 - progress;
      const upperMaxH = UNIT.glassTopY - 26;
      const lowerMaxH = UNIT.glassTopY - 26;

      // Exact 3D volume-conserving fill heights per glass form (upper + lower == 100% volume)
      const gCur = this._getGeom();
      const settleDip = Math.sin(this.settleCompression * Math.PI) * 2.2;
      const rawUpperH = gCur && typeof gCur.getUpperFillHeight === "function"
        ? gCur.getUpperFillHeight(remaining, upperMaxH)
        : Math.pow(remaining, 0.62) * upperMaxH;
      const upperFillH = Math.max(0, rawUpperH - settleDip);
      const upperTopY = -upperFillH;
      const lowerFillH = gCur && typeof gCur.getLowerFillHeight === "function"
        ? gCur.getLowerFillHeight(progress, lowerMaxH)
        : Math.pow(progress, 0.62) * lowerMaxH;
      const lowerBaseY = UNIT.glassTopY - 3;
      const rawLowerPeakY = lowerBaseY - lowerFillH;

      // Still apex (zero crater wobble, zero splash/creep noise on landing)
      const canDrop = !flip.flipping && flip.sandAlpha > 0.85 && remaining > 0.0001;
      const lowerPeakY = rawLowerPeakY;

      // Update granular particles & dissolve particles
      if (skin !== "plain") {
        this._updateGranularParticles(dt);
        this._updateDissolveParticles(dt, flip, upperTopY, rawLowerPeakY, lowerBaseY);
      }

      const nixieFlicker =
        skin === "nixie"
          ? 0.94 + Math.sin(this.elapsedSec * 19.2) * 0.03 + Math.sin(this.elapsedSec * 7.1) * 0.025
          : 1;

      // 1. NIXIE Fixed Outer Vacuum Tube Back Layer
      if (skin === "nixie") {
        this._drawNixieTubeBack(ctx, upperTopY, lowerPeakY, nixieFlicker);
      }

      // 1B. COSMOS Armillary Sphere Rings — BACK HALF (passes behind the glass in 3D space)
      if (skin === "cosmos") {
        this._drawCosmosArmillaryRings(ctx, flip, "back");
      }

      // ---- Plan B Pivot Group: Inner Crystal Glass + Sand / Liquid Only ----
      ctx.save();
      if (flip.flipDeg !== 0) {
        ctx.rotate(flip.flipDeg * DEG_TO_RAD);
      }

      // 2. Optical Glass Back Fresnel & Wall Thickness Band
      if (skin !== "plain") {
        ctx.save();
        this._traceGlassPath(ctx, this._getGeom().outerRight);
        ctx.clip();

        const bgG = ctx.createLinearGradient(-UNIT.bulbMaxX, 0, UNIT.bulbMaxX, 0);
        if (skin === "nixie") {
          bgG.addColorStop(0, "rgba(255, 134, 46, 0.18)");
          bgG.addColorStop(0.14, "rgba(255, 120, 36, 0.01)");
          bgG.addColorStop(0.86, "rgba(255, 120, 36, 0.01)");
          bgG.addColorStop(1, "rgba(255, 134, 46, 0.16)");
        } else if (skin === "astrolabe") {
          bgG.addColorStop(0, "rgba(236, 214, 168, 0.16)");
          bgG.addColorStop(0.14, "rgba(216, 190, 138, 0.00)");
          bgG.addColorStop(0.86, "rgba(216, 190, 138, 0.00)");
          bgG.addColorStop(1, "rgba(236, 214, 168, 0.14)");
        } else if (skin === "aqua") {
          bgG.addColorStop(0, "rgba(186, 236, 255, 0.22)");
          bgG.addColorStop(0.14, "rgba(140, 210, 240, 0.01)");
          bgG.addColorStop(0.86, "rgba(140, 210, 240, 0.01)");
          bgG.addColorStop(1, "rgba(186, 236, 255, 0.20)");
        } else if (skin === "mercury") {
          bgG.addColorStop(0, "rgba(230, 238, 250, 0.20)");
          bgG.addColorStop(0.14, "rgba(190, 200, 218, 0.00)");
          bgG.addColorStop(0.86, "rgba(190, 200, 218, 0.00)");
          bgG.addColorStop(1, "rgba(230, 238, 250, 0.18)");
        } else if (skin === "cosmos") {
          const cp = getCosmosPalette(this.opts.cosmosHue);
          bgG.addColorStop(0, rgbStr(cp.main, 0.24));
          bgG.addColorStop(0.16, rgbStr(cp.outer, 0.09));
          bgG.addColorStop(0.84, rgbStr(cp.outer, 0.09));
          bgG.addColorStop(1, rgbStr(cp.main, 0.22));
        } else {
          bgG.addColorStop(0, "rgba(224, 238, 255, 0.18)");
          bgG.addColorStop(0.14, "rgba(210, 228, 248, 0.00)");
          bgG.addColorStop(0.86, "rgba(210, 228, 248, 0.00)");
          bgG.addColorStop(1, "rgba(224, 238, 255, 0.16)");
        }
        ctx.fillStyle = bgG;
        ctx.fillRect(-100, -196, 200, 392);

        // Subtle optical cavity veil so background astrolabe lines recede softly behind glass
        ctx.fillStyle = skin === "cosmos" ? "rgba(2, 8, 24, 0.28)" : "rgba(4, 7, 14, 0.14)";
        ctx.fillRect(-100, -196, 200, 392);

        ctx.fillStyle =
          skin === "nixie"
            ? "rgba(255, 150, 72, 0.11)"
            : skin === "astrolabe"
              ? "rgba(244, 226, 186, 0.09)"
              : "rgba(238, 246, 255, 0.11)";
        this._traceGlassPath(ctx, this._getGeom().outerRight);
        ctx.moveTo(this._getGeom().innerRight[0].x, this._getGeom().innerRight[0].y);
        for (let i = 1; i < this._getGeom().innerRight.length; i++) ctx.lineTo(this._getGeom().innerRight[i].x, this._getGeom().innerRight[i].y);
        for (let i = this._getGeom().innerRight.length - 1; i >= 0; i--) ctx.lineTo(-this._getGeom().innerRight[i].x, this._getGeom().innerRight[i].y);
        ctx.closePath();
        ctx.fill("evenodd");
        ctx.restore();
      }

      // 3. Sand & Granular Particles Clipped Strictly to Inner Glass Cavity
      ctx.save();
      this._traceGlassPath(ctx, this._getGeom().innerRight);
      ctx.clip();

      if (skin === "mercury") {
        this._drawMercuryVolumes(ctx, remaining, upperFillH, upperTopY, lowerFillH, lowerBaseY, lowerPeakY, secPhase, flip, canDrop);
      } else if (skin === "aqua") {
        this._drawAquaVolumes(ctx, remaining, upperFillH, upperTopY, lowerFillH, lowerBaseY, lowerPeakY, secPhase, flip, canDrop, dt);
      } else if (skin === "cosmos") {
        this._drawCosmosVolumes(ctx, remaining, upperFillH, upperTopY, lowerFillH, lowerBaseY, lowerPeakY, secPhase, flip, canDrop);
      } else {
        this._drawSandVolumes(
          ctx,
          skin,
          remaining,
          upperFillH,
          upperTopY,
          lowerFillH,
          lowerBaseY,
          lowerPeakY,
          secPhase,
          flip,
          canDrop,
          nixieFlicker
        );
      }

      // Contact AO at top & bottom glass-to-cap junctions
      if (skin !== "plain") {
        const aoTop = ctx.createLinearGradient(0, -UNIT.glassTopY, 0, -UNIT.glassTopY + 18);
        aoTop.addColorStop(0, "rgba(0, 0, 0, 0.72)");
        aoTop.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = aoTop;
        ctx.fillRect(-95, -UNIT.glassTopY, 190, 20);

        const aoBot = ctx.createLinearGradient(0, UNIT.glassTopY, 0, UNIT.glassTopY - 18);
        aoBot.addColorStop(0, "rgba(0, 0, 0, 0.72)");
        aoBot.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = aoBot;
        ctx.fillRect(-95, UNIT.glassTopY - 20, 190, 20);
      }

      ctx.restore(); // End inner glass clip

      // 4. Optical Crystal Glass Front: Edge Sandwich + Strip Reflections + Pinpoint Caustics
      this._drawGlassFront(ctx, skin, nixieFlicker, secPhase, !canDrop, lowerPeakY);

      ctx.restore(); // End Plan B Pivot Group (Inner Glass)

      // 5. NIXIE Fixed Outer Vacuum Tube Front Reflections
      if (skin === "nixie") {
        this._drawNixieTubeFront(ctx);
      }

      // 5B. COSMOS Armillary Sphere Rings — FRONT HALF (wraps cleanly in front of the glass)
      if (skin === "cosmos") {
        this._drawCosmosArmillaryRings(ctx, flip, "front");
      }

      // 6. Skin-Specific Fixed Asymmetric Architectural Frame (Base Pedestal + Crown + Retracting Clamps)
      this._drawSkinFrame(ctx, skin, nixieFlicker, flip.clampOpen || 0);

      // 7. Grounding Floor Bounce Reflection (Darkroom tabletop presence for all non-PLAIN skins)
      if (skin !== "plain") {
        this._drawFloorBounce(ctx, skin, nixieFlicker, secPhase, canDrop);
      }
    }

    /* ======================================================================
       COSMOS Armillary Sphere Gimbal Rings (Ultra-fine Celestial Brass Accents)
       ====================================================================== */,

    _drawCosmosArmillaryRings(ctx, flip, layer) {
      const cp = getCosmosPalette(this.opts.cosmosHue);
      const t = this.elapsedSec;
      const isBack = layer === "back";
      const flipBoost = flip && flip.flipping ? 0.55 : 0;
      const scaleNorm = clamp((this.opts.scale || 100) / 100, 0.65, 1.15);
      const widthNorm = clamp((this.width || 420) / 420, 0.72, 1.0);
      const compactAtten = clamp(widthNorm * (0.74 + 0.26 * scaleNorm), 0.68, 1.0);

      // Larger majestic diameters sweeping well outside the hourglass frame (capOuterX = 114)
      // Luminance hierarchy tuned so supporting rings frame the 3D galaxy without visual crowding
      const rings = [
        {
          rx: 168,
          ry: 54,
          innerRx: 161,
          innerRy: 51.4,
          tilt: -0.64 + Math.sin(t * 0.22) * 0.045 + flipBoost * 0.22,
          nodeAngle: t * (0.26 + flipBoost),
          nodeCol: "#fff6de",
          nodeR: 2.0,
          goldA: (isBack ? 0.18 : 0.38) * compactAtten,
          tintA: (isBack ? 0.12 : 0.26) * compactAtten,
          lwOuter: isBack ? 0.90 : 1.22,
          lwInner: isBack ? 0.50 : 0.72
        },
        {
          rx: 150,
          ry: 42,
          innerRx: 144,
          innerRy: 40.0,
          tilt: 0.54 + Math.cos(t * 0.18) * 0.04 - flipBoost * 0.22,
          nodeAngle: -t * (0.20 + flipBoost) + 1.9,
          nodeCol: rgbStr(cp.bright, 0.92),
          nodeR: 1.6,
          goldA: (isBack ? 0.13 : 0.28) * compactAtten,
          tintA: (isBack ? 0.10 : 0.22) * compactAtten,
          lwOuter: isBack ? 0.76 : 1.02,
          lwInner: isBack ? 0.44 : 0.62
        }
      ];

      // Back half = top/rear arc (PI..2PI); Front half = bottom/near arc (0..PI)
      const startAng = isBack ? Math.PI : 0;
      const endAng = isBack ? TWO_PI : Math.PI;

      ctx.save();
      for (let i = 0; i < rings.length; i++) {
        const rg = rings[i];
        ctx.save();
        ctx.rotate(rg.tilt);

        // Outer antique-gold double-ring arc
        ctx.strokeStyle = "rgba(236, 208, 152, " + rg.goldA.toFixed(3) + ")";
        ctx.lineWidth = rg.lwOuter;
        ctx.beginPath();
        ctx.ellipse(0, 0, rg.rx, rg.ry, 0, startAng, endAng);
        ctx.stroke();

        // Inner parallel cosmic-tinted filigree ring arc
        ctx.strokeStyle = rgbStr(cp.bright, rg.tintA);
        ctx.lineWidth = rg.lwInner;
        ctx.beginPath();
        ctx.ellipse(0, 0, rg.innerRx, rg.innerRy, 0, startAng, endAng);
        ctx.stroke();

        // Subtle degree ticks along outer armillary arc (front pass only for clarity)
        if (!isBack && i === 0) {
          ctx.strokeStyle = "rgba(246, 226, 182, 0.36)";
          ctx.lineWidth = 0.65;
          for (let k = 1; k < 12; k++) {
            const a = (k / 12) * Math.PI;
            const ca = Math.cos(a);
            const sa = Math.sin(a);
            ctx.beginPath();
            ctx.moveTo(ca * rg.innerRx, sa * rg.innerRy);
            ctx.lineTo(ca * rg.rx, sa * rg.ry);
            ctx.stroke();
          }
        }

        // Orbiting celestial node rendered in the correct depth half (back vs front)
        const normA = ((rg.nodeAngle % TWO_PI) + TWO_PI) % TWO_PI;
        const nodeIsBack = normA >= Math.PI;
        if (nodeIsBack === isBack) {
          const nx = Math.cos(normA) * rg.rx;
          const ny = Math.sin(normA) * rg.ry;
          if (!isBack) {
            drawInverseSquareBloom(ctx, nx, ny, 1.4, 4.0, 9.5, "255,255,255", cp.brightCsv, cp.outerCsv, 0.62);
          }
          ctx.fillStyle = rg.nodeCol;
          ctx.globalAlpha = isBack ? 0.55 : 0.96;
          ctx.beginPath();
          ctx.arc(nx, ny, rg.nodeR * (isBack ? 0.82 : 1.0), 0, TWO_PI);
          ctx.fill();
        }

        ctx.restore();
      }
      ctx.restore();
    }

    /* ======================================================================
       Grounding Floor Bounce Reflection (Tabletop presence below pedestal)
       ====================================================================== */,

    _drawFloorBounce(ctx, skin, nixieFlicker, secPhase, canDrop) {
      const floorY = skin === "nixie" ? UNIT.capInnerY + 42 : UNIT.capInnerY + 34;

      // 1) Deep Tabletop Contact Shadow (grounds the heavy pedestal onto the darkroom surface)
      const shadowBaseY = skin === "nixie" ? UNIT.capInnerY + 39.5 : UNIT.capInnerY + 29.5;
      const shadowW = skin === "cosmos" ? 132 : skin === "astrolabe" ? 130 : skin === "mercury" ? 130 : 126;
      ctx.save();
      ctx.translate(0, shadowBaseY);
      ctx.scale(1, 0.085);
      const csG = ctx.createRadialGradient(0, 0, shadowW * 0.25, 0, 0, shadowW * 1.12);
      csG.addColorStop(0.00, "rgba(0, 0, 0, 0.94)");
      csG.addColorStop(0.68, "rgba(0, 0, 0, 0.72)");
      csG.addColorStop(1.00, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = csG;
      ctx.beginPath();
      ctx.arc(0, 0, shadowW * 1.12, 0, TWO_PI);
      ctx.fill();
      ctx.restore();

      // Razor 1.5px pitch-black contact seam directly beneath pedestal foot
      ctx.save();
      ctx.strokeStyle = "rgba(0, 0, 0, 0.96)";
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-shadowW * 0.94, shadowBaseY - 0.5);
      ctx.lineTo(shadowW * 0.94, shadowBaseY - 0.5);
      ctx.stroke();
      ctx.restore();

      // 2) Additive Environmental Floor Bounce Reflection
      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      let cInner, cOuter, alpha, rx, ry;
      if (skin === "nixie") {
        cInner = "255, 134, 34";
        cOuter = "168, 38, 0";
        alpha = 0.14 * nixieFlicker;
        rx = 124;
        ry = 16;
      } else if (skin === "aqua") {
        const inImpact = canDrop && secPhase >= 0.80;
        const impQ = inImpact ? (secPhase - 0.80) / 0.20 : 0;
        const pulse = inImpact ? Math.sin(impQ * Math.PI) * 0.055 : 0;
        cInner = "172, 236, 255";
        cOuter = "64, 158, 206";
        alpha = 0.105 + Math.sin(this.elapsedSec * 1.8) * 0.02 + pulse;
        rx = 128;
        ry = 17;
      } else if (skin === "mercury") {
        cInner = "236, 244, 255";
        cOuter = "116, 134, 162";
        alpha = 0.095;
        rx = 118;
        ry = 13;
      } else if (skin === "astrolabe") {
        cInner = "236, 206, 146";
        cOuter = "142, 102, 42";
        alpha = 0.095;
        rx = 122;
        ry = 14;
      } else if (skin === "cosmos") {
        const cp = getCosmosPalette(this.opts.cosmosHue);
        cInner = cp.mainCsv;
        cOuter = cp.outerCsv;
        alpha = 0.17 + Math.sin(this.elapsedSec * 1.6) * 0.025;
        rx = 134;
        ry = 18;
      } else {
        // FLOW
        cInner = "204, 222, 246";
        cOuter = "182, 158, 114";
        alpha = 0.085;
        rx = 120;
        ry = 14;
      }

      ctx.save();
      ctx.translate(0, floorY);
      ctx.scale(1, ry / rx);
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, rx);
      g.addColorStop(0.00, "rgba(" + cInner + "," + alpha.toFixed(3) + ")");
      g.addColorStop(0.45, "rgba(" + cOuter + "," + (alpha * 0.42).toFixed(3) + ")");
      g.addColorStop(1.00, "rgba(" + cOuter + ",0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, TWO_PI);
      ctx.fill();
      ctx.restore();

      // Extra subtle caustic light ripples spilling onto tabletop for AQUA
      if (skin === "aqua") {
        const shift = Math.sin(this.elapsedSec * 1.45) * 8;
        ctx.strokeStyle = "rgba(204, 246, 255, " + (alpha * 0.65).toFixed(3) + ")";
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(-64 + shift, floorY + 2);
        ctx.quadraticCurveTo(0, floorY - 4, 64 + shift, floorY + 2);
        ctx.stroke();

        ctx.strokeStyle = "rgba(156, 226, 252, " + (alpha * 0.42).toFixed(3) + ")";
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.moveTo(-44 - shift * 0.7, floorY + 6);
        ctx.quadraticCurveTo(0, floorY + 1, 44 - shift * 0.7, floorY + 6);
        ctx.stroke();
      }

      // Crisp tabletop contact reflection line right under pedestal foot
      ctx.strokeStyle = "rgba(" + cInner + "," + (alpha * 0.75).toFixed(3) + ")";
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-78, floorY - 5);
      ctx.lineTo(78, floorY - 5);
      ctx.stroke();

      ctx.restore();
    }


    /* ======================================================================
       MERCURY (Liquid Chrome) Renderer — Convex Meniscus + Studio Reflection
       ====================================================================== */
  });
})(window);


/* === renderer-contents.js === */

/* ==========================================================================
   86400 — Sand, Mercury & Aqua Volume Renderers (v13.2 Modular Split)
   Pure structural split — zero behavioral changes.
   ========================================================================== */
(function (global) {
  "use strict";

  const {
    SECONDS_PER_DAY,
    TWO_PI,
    DEG_TO_RAD,
    GEAR_MODULE,
    MAX_DUST,
    MAX_GLINTS,
    MAX_CREEP,
    MAX_IMPACT,
    MAX_DISSOLVE,
    clamp,
    lerp,
    lerpRgb,
    rgbStr,
    hslToRgb,
    getCosmosPalette,
    drawCrossLensFlare,
    easeMechanicalFlip,
    easeOutQuint,
    easeInOutSine,
    getMeshedAngle,
    drawInverseSquareBloom,
    FLOW_PALETTES,
    getFlowPalette,
    BG_SKIN_PALETTES,
    getBgPalette,
    resolveBackgroundId,
    createCausticsTile,
    createSlateNoiseTile,
    UNIT,
    evalCubic,
    buildSymmetricalGeometry,
    GEOMS,
    GEOM,
    createSandTexture,
    createWalnutTexture,
    createHexMeshTile,
    createBrushedMetalPattern,
    createMatteGrainTile,
    drawFiligreeGear
  } = global.__App86400RendererInternal;

  const HourglassRenderer = global.App86400Renderer.HourglassRenderer;

  Object.assign(HourglassRenderer.prototype, {
    _drawChromeSphere(ctx, x, y, r, alpha) {
      if (r <= 0.2 || alpha <= 0.01) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      const g = ctx.createRadialGradient(x - r * 0.34, y - r * 0.36, r * 0.06, x, y, r);
      g.addColorStop(0.00, "#ffffff");
      g.addColorStop(0.24, "#dbe3f0");
      g.addColorStop(0.54, "#5c6778");
      g.addColorStop(0.80, "#10141c");
      g.addColorStop(0.94, "#748296");
      g.addColorStop(1.00, "#0b0e14");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TWO_PI);
      ctx.fill();

      // Tiny crisp specular pinpoint
      ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
      ctx.beginPath();
      ctx.arc(x - r * 0.32, y - r * 0.34, Math.max(0.35, r * 0.20), 0, TWO_PI);
      ctx.fill();
      ctx.restore();
    },

    _drawMercuryVolumes(ctx, remaining, upperFillH, upperTopY, lowerFillH, lowerBaseY, lowerPeakY, secPhase, flip, canDrop) {
      const volAlpha = clamp(flip.sandAlpha, 0, 1);

      // 7-stop studio liquid chrome horizontal reflection
      const chromeG = ctx.createLinearGradient(-82, 0, 82, 0);
      chromeG.addColorStop(0.00, "#07090d");
      chromeG.addColorStop(0.16, "#465163");
      chromeG.addColorStop(0.30, "#c8d2e2");
      chromeG.addColorStop(0.37, "#ffffff");
      chromeG.addColorStop(0.46, "#6c788a");
      chromeG.addColorStop(0.68, "#0e121a");
      chromeG.addColorStop(0.86, "#5d697c");
      chromeG.addColorStop(1.00, "#090c11");

      // Keep lower mercury surface calm and steady (zero vertical bounce)
      const wobbleAmp = 0;

      if (volAlpha > 0.005) {
        ctx.save();
        ctx.globalAlpha = volAlpha;

        // ---- Upper Mercury Pool (Strongly Convex Meniscus) ----
        if (upperFillH > 2.0) {
          const halfW = this._getGeom().getInnerHalfW(upperTopY) + 5;
          const domeH = Math.min(11, 5 + upperFillH * 0.06);
          const edgeDrop = 4.5;

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(-halfW, upperTopY + edgeDrop);
          ctx.bezierCurveTo(-halfW * 0.72, upperTopY - domeH, halfW * 0.72, upperTopY - domeH, halfW, upperTopY + edgeDrop);
          ctx.lineTo(halfW, -14);
          ctx.quadraticCurveTo(3.2, -3.2, 1.05, -0.4);
          ctx.quadraticCurveTo(0, 1.4, -1.05, -0.4);
          ctx.quadraticCurveTo(-3.2, -3.2, -halfW, -14);
          ctx.closePath();

          ctx.fillStyle = chromeG;
          ctx.fill();

          // Non-wetting dark shadow along inner glass boundary
          ctx.strokeStyle = "rgba(0, 0, 0, 0.76)";
          ctx.lineWidth = 1.4;
          ctx.stroke();

          // Overhead skylight specular arc on convex crest (high-contrast platinum)
          ctx.beginPath();
          ctx.moveTo(-halfW * 0.72, upperTopY - domeH * 0.25);
          ctx.quadraticCurveTo(-halfW * 0.12, upperTopY - domeH * 0.88, halfW * 0.56, upperTopY - domeH * 0.30);
          ctx.strokeStyle = "rgba(255, 255, 255, 0.94)";
          ctx.lineWidth = 1.45;
          ctx.stroke();
          // Pinpoint incandescent skylight reflection on convex apex
          drawInverseSquareBloom(ctx, -halfW * 0.14, upperTopY - domeH * 0.62, 1.4, 4.2, 10, "255,255,255", "220,234,252", "130,152,184", 0.55);
          ctx.restore();
        }

        // ---- Lower Mercury Pool (Convex Meniscus + Damped Wobble) ----
        if (lowerFillH > 1.5) {
          const surfY = lowerPeakY;
          const halfW = this._getGeom().getInnerHalfW(surfY) + 5;
          const domeH = Math.min(8.5, 4.0 + lowerFillH * 0.035) + wobbleAmp;
          const edgeDrop = 5.0;

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(-halfW, surfY + edgeDrop);
          ctx.bezierCurveTo(-halfW * 0.72, surfY - domeH, halfW * 0.72, surfY - domeH, halfW, surfY + edgeDrop);
          ctx.lineTo(94, lowerBaseY + 8);
          ctx.lineTo(-94, lowerBaseY + 8);
          ctx.closePath();

          ctx.fillStyle = chromeG;
          ctx.fill();

          // Deep studio underside shadow to emphasize metallic density
          ctx.clip();
          const botShade = ctx.createLinearGradient(0, surfY - domeH, 0, lowerBaseY);
          botShade.addColorStop(0.0, "rgba(255, 255, 255, 0.16)");
          botShade.addColorStop(0.28, "rgba(0, 0, 0, 0)");
          botShade.addColorStop(1.0, "rgba(0, 0, 0, 0.52)");
          ctx.fillStyle = botShade;
          ctx.fillRect(-95, surfY - domeH - 4, 190, lowerBaseY - surfY + domeH + 16);
          ctx.restore();

          // Convex crest crisp white-silver studio reflection + non-wetting dark rim
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(-halfW, surfY + edgeDrop);
          ctx.bezierCurveTo(-halfW * 0.72, surfY - domeH, halfW * 0.72, surfY - domeH, halfW, surfY + edgeDrop);
          ctx.strokeStyle = "rgba(0, 0, 0, 0.84)";
          ctx.lineWidth = 1.65;
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(-halfW * 0.76, surfY - domeH * 0.18);
          ctx.bezierCurveTo(-halfW * 0.42, surfY - domeH * 0.88, halfW * 0.34, surfY - domeH * 0.88, halfW * 0.68, surfY - domeH * 0.24);
          ctx.strokeStyle = "rgba(255, 255, 255, 0.96)";
          ctx.lineWidth = 1.55;
          ctx.stroke();
          drawInverseSquareBloom(ctx, -halfW * 0.16, surfY - domeH * 0.64, 1.5, 4.8, 12, "255,255,255", "226,238,252", "130,152,184", 0.62);

          ctx.beginPath();
          ctx.moveTo(-halfW * 0.52, surfY - domeH * 0.36);
          ctx.quadraticCurveTo(0, surfY - domeH * 0.64, halfW * 0.44, surfY - domeH * 0.38);
          ctx.strokeStyle = "rgba(180, 196, 218, 0.34)";
          ctx.lineWidth = 3.2;
          ctx.stroke();

          // Distorted vertical silver reflection ribbon hugging mercury bulb curvature
          ctx.beginPath();
          ctx.moveTo(-halfW * 0.44, surfY + 4);
          ctx.quadraticCurveTo(-halfW * 0.54, (surfY + lowerBaseY) * 0.5, -halfW * 0.36, lowerBaseY - 4);
          ctx.strokeStyle = "rgba(248, 252, 255, 0.54)";
          ctx.lineWidth = 1.65;
          ctx.stroke();
          ctx.restore();
        }

        ctx.restore();
      }

      // ---- 0:00 Zero-Gravity Mercury Pearl Split & Re-coalescence ----
      if (flip.dissolveAlpha > 0.005 && this.dissolvePool.length > 0) {
        const step = Math.max(1, Math.floor(this.dissolvePool.length / 22));
        for (let i = 0; i < this.dissolvePool.length; i += step) {
          const p = this.dissolvePool[i];
          const pearlR = 0.95 + (i % 5) * 0.48;
          this._drawChromeSphere(ctx, p.x, p.y, pearlR, flip.dissolveAlpha * 0.96);
        }
      }

      // ---- 1Hz Heavy Mercury Drop & Platinum Contact Flash ----
      if (canDrop) {
        const targetY = lowerPeakY - Math.min(10, 4.5 + lowerFillH * 0.04);
        if (secPhase < 0.21) {
          // 1. Weighted liquid-metal swelling hold at waist (distinct heavy droplet build-up)
          const p = secPhase / 0.21;
          const r = lerp(0.68, 1.78, easeOutQuint(p));
          const gy = 1.1 + r * 1.05;
          this._drawChromeSphere(ctx, 0, gy, r, 0.99);
        } else if (secPhase < 0.26) {
          // 2. Crisp heavy pinch-off
          const p = (secPhase - 0.21) / 0.05;
          const gy = lerp(3.0, 6.2, p);
          if (p < 0.7) {
            ctx.strokeStyle = "rgba(218, 228, 242, " + ((1 - p) * 0.68).toFixed(3) + ")";
            ctx.lineWidth = Math.max(0.22, (1 - p) * 0.65);
            ctx.beginPath();
            ctx.moveTo(0, 0.9);
            ctx.lineTo(0, gy - 1.2);
            ctx.stroke();
          }
          this._drawChromeSphere(ctx, 0, gy, 1.28, 1.0);
        } else if (secPhase < 0.83) {
          // 3. Smooth C1-Continuous Heavy Spherical Fall (carries pinch-off velocity)
          const p = (secPhase - 0.26) / 0.57;
          const dist = Math.max(2, targetY - 6.2);
          const vCarry = Math.min(dist * 0.42, 34);
          const fallY = 6.2 + vCarry * p + (dist - vCarry) * p * p;
          const tg = ctx.createLinearGradient(0, fallY - 4.5, 0, fallY);
          tg.addColorStop(0, "rgba(220, 232, 248, 0)");
          tg.addColorStop(1, "rgba(244, 248, 255, 0.30)");
          ctx.strokeStyle = tg;
          ctx.lineWidth = 0.72;
          ctx.beginPath();
          ctx.moveTo(0, Math.max(1, fallY - 4.5));
          ctx.lineTo(0, fallY);
          ctx.stroke();

          this._drawChromeSphere(ctx, 0, fallY, 1.22, 1.0);
        } else {
          // 4. Dense liquid-metal coalescence: low, tight rebound + crisp platinum flash
          const q = (secPhase - 0.83) / 0.17;
          // Quick rise, heavy gravity pull-back
          const arc = Math.pow(4 * q * (1 - q), 1.25);
          const fade = Math.sin(q * Math.PI);

          if (fade > 0.01) {
            // Tight, high-contrast platinum contact glint
            drawInverseSquareBloom(
              ctx, 0, targetY,
              0.95, 2.4, 5.0,
              "255,255,255", "226,238,252", "130,152,184",
              fade * 0.78
            );

            // Low, heavy 1px chrome bead rebound (~2.8px peak, pulled right back by surface tension)
            const hopY = targetY - arc * 2.8;
            ctx.save();
            ctx.fillStyle = "rgba(250, 252, 255, " + (fade * 0.96).toFixed(3) + ")";
            ctx.beginPath();
            ctx.arc(0, hopY, 0.90, 0, TWO_PI);
            ctx.fill();

            // 2 tight micro-beads hugging close to impact point (~2.4px spread)
            const spread = easeOutQuint(q) * 2.4;
            const sideHopY = targetY - arc * 1.5;
            ctx.fillStyle = "rgba(216, 228, 244, " + (fade * 0.75).toFixed(3) + ")";
            ctx.beginPath();
            ctx.arc(-spread, sideHopY, 0.50, 0, TWO_PI);
            ctx.arc(spread, sideHopY, 0.50, 0, TWO_PI);
            ctx.fill();
            ctx.restore();
          }
        }
      }
    }

    /* ======================================================================
       AQUA (Luminous Water) Renderer — Concave Meniscus + Translucent Caustics
       ====================================================================== */,

    _drawAquaVolumes(ctx, remaining, upperFillH, upperTopY, lowerFillH, lowerBaseY, lowerPeakY, secPhase, flip, canDrop, dt) {
      const volAlpha = clamp(flip.sandAlpha, 0, 1);

      // Update rising micro-bubbles
      for (let i = this.aquaBubbles.length - 1; i >= 0; i--) {
        const b = this.aquaBubbles[i];
        b.age += dt;
        b.y += b.vy * dt;
        b.x += Math.sin(this.elapsedSec * 4.5 + b.wobblePhase) * 6 * dt;
        if (b.age >= b.life || b.y <= lowerPeakY + 2) {
          this.aquaBubbles.splice(i, 1);
        }
      }

      // Impact ripple progress (0.80..1.00s — 0.20s graceful liquid aftermath)
      const inImpact = canDrop && secPhase >= 0.80;
      const impQ = inImpact ? (secPhase - 0.80) / 0.20 : 0;
      const causticBreath = inImpact ? Math.sin(impQ * Math.PI) : 0;

      // Upper empty-wall micro condensation droplets (lens: dark top, crisp bright bottom pinpoint)
      if (volAlpha > 0.25) {
        ctx.save();
        for (let i = 0; i < this.aquaCondensation.length; i++) {
          const d = this.aquaCondensation[i];
          if (d.y >= upperTopY - 4) continue; // Only on exposed dry upper glass
          ctx.fillStyle = "rgba(180, 232, 255, " + (d.a * 0.22 * volAlpha).toFixed(3) + ")";
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r, 0, TWO_PI);
          ctx.fill();

          ctx.fillStyle = "rgba(232, 250, 255, " + (d.a * 0.85 * volAlpha).toFixed(3) + ")";
          ctx.beginPath();
          ctx.arc(d.x, d.y + d.r * 0.45, Math.max(0.32, d.r * 0.38), 0, TWO_PI);
          ctx.fill();
        }
        ctx.restore();
      }

      if (volAlpha > 0.005) {
        ctx.save();
        ctx.globalAlpha = volAlpha;

        // ---- Upper Translucent Water Pool (Concave Meniscus) ----
        if (upperFillH > 2.0) {
          const halfW = this._getGeom().getInnerHalfW(upperTopY) + 5;
          const climb = 6.5; // Hydrophilic wall climb

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(-halfW, upperTopY - climb);
          ctx.bezierCurveTo(-halfW * 0.74, upperTopY + 1.5, halfW * 0.74, upperTopY + 1.5, halfW, upperTopY - climb);
          ctx.lineTo(halfW, -14);
          ctx.quadraticCurveTo(3.2, -3.2, 1.05, -0.4);
          ctx.quadraticCurveTo(0, 1.2, -1.05, -0.4);
          ctx.quadraticCurveTo(-3.2, -3.2, -halfW, -14);
          ctx.closePath();

          const wg = ctx.createLinearGradient(0, upperTopY - climb, 0, 0);
          wg.addColorStop(0.0, "rgba(142, 212, 240, 0.14)");
          wg.addColorStop(0.55, "rgba(62, 146, 184, 0.20)");
          wg.addColorStop(1.0, "rgba(168, 234, 255, 0.28)");
          ctx.fillStyle = wg;
          ctx.fill();
          ctx.restore();

          // Double-band concave meniscus optics (ice-white rim + dark refraction band + cyan inner)
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(-halfW, upperTopY - climb);
          ctx.bezierCurveTo(-halfW * 0.74, upperTopY + 1.5, halfW * 0.74, upperTopY + 1.5, halfW, upperTopY - climb);
          ctx.strokeStyle = "rgba(224, 248, 255, 0.80)";
          ctx.lineWidth = 0.95;
          ctx.stroke();

          ctx.translate(0, 1.8);
          ctx.strokeStyle = "rgba(0, 10, 18, 0.52)";
          ctx.lineWidth = 1.2;
          ctx.stroke();

          ctx.translate(0, 1.4);
          ctx.strokeStyle = "rgba(130, 206, 236, 0.32)";
          ctx.lineWidth = 0.8;
          ctx.stroke();
          ctx.restore();
        }

        // ---- Lower Translucent Water Pool (Concave Meniscus + Capillary Wave + Breathing Caustics) ----
        if (lowerFillH > 1.5) {
          const surfY = lowerPeakY;
          const halfW = this._getGeom().getInnerHalfW(surfY) + 5;
          const climb = 7.0;
          const waveY = inImpact ? Math.sin(impQ * Math.PI * 3.5) * (1 - impQ) * 1.8 : 0;

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(-halfW, surfY - climb);
          ctx.bezierCurveTo(-halfW * 0.74, surfY + 1.2 + waveY, halfW * 0.74, surfY + 1.2 + waveY, halfW, surfY - climb);
          ctx.lineTo(94, lowerBaseY + 8);
          ctx.lineTo(-94, lowerBaseY + 8);
          ctx.closePath();

          const wg2 = ctx.createLinearGradient(0, surfY - climb, 0, lowerBaseY);
          wg2.addColorStop(0.0, "rgba(148, 218, 246, 0.12)");
          wg2.addColorStop(0.5, "rgba(44, 118, 156, 0.22)");
          wg2.addColorStop(1.0, "rgba(18, 62, 92, 0.34)");
          ctx.fillStyle = wg2;
          ctx.fill();

          // Breathing Bottom Caustics (beautiful lie: glows softly on every 1Hz droplet impact)
          ctx.clip();
          ctx.globalCompositeOperation = "lighter";
          const cAlpha = 0.16 + causticBreath * 0.16 + Math.sin(this.elapsedSec * 1.8) * 0.03;
          const cg = ctx.createRadialGradient(0, lowerBaseY - 4, 2, 0, lowerBaseY - 4, 58);
          cg.addColorStop(0.0, "rgba(210, 246, 255, " + cAlpha.toFixed(3) + ")");
          cg.addColorStop(0.55, "rgba(104, 196, 232, " + (cAlpha * 0.45).toFixed(3) + ")");
          cg.addColorStop(1.0, "rgba(104, 196, 232, 0)");
          ctx.fillStyle = cg;
          ctx.fillRect(-85, lowerBaseY - 46, 170, 52);

          // Rear glass contour refraction visible through translucent deep blue water
          ctx.strokeStyle = "rgba(186, 240, 255, 0.18)";
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(-halfW * 0.84, surfY + 4);
          ctx.quadraticCurveTo(-halfW * 0.66, (surfY + lowerBaseY) * 0.52, -halfW * 0.72, lowerBaseY - 6);
          ctx.moveTo(halfW * 0.84, surfY + 4);
          ctx.quadraticCurveTo(halfW * 0.66, (surfY + lowerBaseY) * 0.52, halfW * 0.72, lowerBaseY - 6);
          ctx.stroke();

          // Fine caustic light ribbons near base
          ctx.strokeStyle = "rgba(216, 248, 255, " + (cAlpha * 0.85).toFixed(3) + ")";
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          const cShift = Math.sin(this.elapsedSec * 1.4) * 5;
          ctx.moveTo(-42 + cShift, lowerBaseY - 8);
          ctx.quadraticCurveTo(0, lowerBaseY - 16 - causticBreath * 3, 42 + cShift, lowerBaseY - 8);
          ctx.stroke();
          ctx.restore();

          // Lower concave meniscus double optical band
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(-halfW, surfY - climb);
          ctx.bezierCurveTo(-halfW * 0.74, surfY + 1.2 + waveY, halfW * 0.74, surfY + 1.2 + waveY, halfW, surfY - climb);
          ctx.strokeStyle = "rgba(228, 250, 255, " + (0.82 + causticBreath * 0.14).toFixed(3) + ")";
          ctx.lineWidth = 1.0;
          ctx.stroke();

          ctx.translate(0, 1.8);
          ctx.strokeStyle = "rgba(0, 10, 18, 0.52)";
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.restore();
        }

        // Rising champagne micro-bubbles
        if (this.aquaBubbles.length > 0) {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          for (let i = 0; i < this.aquaBubbles.length; i++) {
            const b = this.aquaBubbles[i];
            const fade = (1 - b.age / b.life) * volAlpha;
            ctx.strokeStyle = "rgba(216, 246, 255, " + (fade * 0.65).toFixed(3) + ")";
            ctx.lineWidth = 0.6;
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.r, 0, TWO_PI);
            ctx.stroke();
          }
          ctx.restore();
        }

        ctx.restore();
      }

      // ---- 0:00 Translucent Droplet & Bubble Swirl ----
      if (flip.dissolveAlpha > 0.005 && this.dissolvePool.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < this.dissolvePool.length; i++) {
          const p = this.dissolvePool[i];
          const r = 0.6 + (i % 4) * 0.55;
          ctx.strokeStyle = "rgba(216, 246, 255, " + (flip.dissolveAlpha * 0.72).toFixed(3) + ")";
          ctx.lineWidth = 0.65;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, TWO_PI);
          ctx.stroke();

          if (i % 3 === 0) {
            ctx.fillStyle = "rgba(255, 255, 255, " + (flip.dissolveAlpha * 0.85).toFixed(3) + ")";
            ctx.beginPath();
            ctx.arc(p.x, p.y + r * 0.35, 0.45, 0, TWO_PI);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      // ---- 1Hz Necking Prism Droplet & Capillary Ripple ----
      if (canDrop) {
        const targetY = lowerPeakY + 1.0;
        if (secPhase < 0.18) {
          // 1. Elongating translucent droplet + fine necking thread
          const p = secPhase / 0.18;
          const gy = 1.2 + p * 3.8;
          ctx.save();
          ctx.strokeStyle = "rgba(196, 238, 255, 0.62)";
          ctx.lineWidth = 0.55;
          ctx.beginPath();
          ctx.moveTo(0, 0.4);
          ctx.lineTo(0, gy);
          ctx.stroke();

          ctx.fillStyle = "rgba(186, 236, 255, 0.32)";
          ctx.strokeStyle = "rgba(230, 250, 255, 0.86)";
          ctx.lineWidth = 0.65;
          ctx.beginPath();
          ctx.ellipse(0, gy + 1.2, 0.9 + p * 0.55, 1.3 + p * 0.85, 0, 0, TWO_PI);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else if (secPhase < 0.80) {
          // 2. Smooth C1-Continuous Prism Droplet Fall
          const p = (secPhase - 0.18) / 0.62;
          const dist = Math.max(2, targetY - 5.4);
          const vCarry = Math.min(dist * 0.35, 22);
          const fallY = 5.4 + vCarry * p + (dist - vCarry) * p * p;
          const osc = Math.sin(p * Math.PI * 5) * Math.exp(-p * 3) * 0.22;
          const rx = 1.55 * (1 - osc);
          const ry = 2.05 * (1 + osc);

          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          const tg = ctx.createLinearGradient(0, fallY - 12, 0, fallY);
          tg.addColorStop(0, "rgba(180, 236, 255, 0)");
          tg.addColorStop(1, "rgba(226, 248, 255, 0.48)");
          ctx.strokeStyle = tg;
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          ctx.moveTo(0, Math.max(0, fallY - 12));
          ctx.lineTo(0, fallY - ry);
          ctx.stroke();

          ctx.fillStyle = "rgba(164, 228, 252, 0.24)";
          ctx.strokeStyle = "rgba(226, 248, 255, 0.88)";
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.ellipse(0, fallY, rx, ry, 0, 0, TWO_PI);
          ctx.fill();
          ctx.stroke();

          // Prism focal pinpoint at bottom of drop
          drawInverseSquareBloom(ctx, 0, fallY + ry * 0.45, 0.9, 2.4, 5.2, "255,255,255", "180,238,255", "96,178,214", 0.72);
          ctx.restore();
        } else {
          // 3. Light, graceful water splash: 0.20s overlay ripple + airy 7.2px droplet rebound
          const rRing = 2.4 + easeOutQuint(impQ) * 18.0;
          const rAlpha = (1 - impQ) * 0.56;
          const arc = 4 * impQ * (1 - impQ);
          const fade = Math.sin(impQ * Math.PI);

          ctx.save();
          // Overlay-blended 2-ring surface ripple melting naturally into the water
          ctx.globalCompositeOperation = "overlay";
          ctx.strokeStyle = "rgba(232, 252, 255, " + rAlpha.toFixed(3) + ")";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.ellipse(0, targetY, rRing, rRing * 0.22, 0, 0, TWO_PI);
          ctx.stroke();

          if (impQ > 0.14) {
            const rInner = 1.2 + easeOutQuint((impQ - 0.14) / 0.86) * 11.5;
            ctx.strokeStyle = "rgba(200, 244, 255, " + (rAlpha * 0.68).toFixed(3) + ")";
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.ellipse(0, targetY, rInner, rInner * 0.22, 0, 0, TWO_PI);
            ctx.stroke();
          }
          ctx.restore();

          // Airy upward 1px water bead + wider delicate mist motes
          if (fade > 0.01) {
            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            drawInverseSquareBloom(ctx, 0, targetY, 0.85, 2.4, 5.2, "255,255,255", "174,234,255", "96,178,214", fade * 0.52);

            const hopY = targetY - arc * 7.2;
            ctx.fillStyle = "rgba(236, 253, 255, " + (fade * 0.92).toFixed(3) + ")";
            ctx.beginPath();
            ctx.arc(0, hopY, 0.82, 0, TWO_PI);
            ctx.fill();

            const spread = easeOutQuint(impQ) * 6.5;
            const sideHopY = targetY - arc * 4.4;
            ctx.fillStyle = "rgba(186, 238, 255, " + (fade * 0.65).toFixed(3) + ")";
            ctx.beginPath();
            ctx.arc(-spread, sideHopY, 0.50, 0, TWO_PI);
            ctx.arc(spread, sideHopY, 0.50, 0, TWO_PI);
            ctx.fill();
            ctx.restore();
          }
        }
      }
    }

    /* ======================================================================
       COSMOS (3D Swirling Galaxy & Nebula Flagship) — Multi-Tone Hue Harmony
       - Upper: 3-arm asymmetric 3D perspective nebula swirling into the waist
         (zero flat S-lines; deep violet outer glow -> vivid main -> pure white core)
       - Lower: Soft-edged luminous stardust cloud with sparkling particles
       - 1Hz: Shooting star meteor + crisp 4-point cross lens flare on impact
       ====================================================================== */,

    _drawSandVolumes(
      ctx,
      skin,
      remaining,
      upperFillH,
      upperTopY,
      lowerFillH,
      lowerBaseY,
      lowerPeakY,
      secPhase,
      flip,
      canDrop,
      nixieFlicker
    ) {
      let sandFill, sandHighlight, grainCore, nozzleColor;
      if (skin === "plain") {
        sandFill = "#8f8b82";
        sandHighlight = "#b4afa4";
        grainCore = "#d2cdc2";
        nozzleColor = "#9e9990";
      } else if (skin === "nixie") {
        const g = ctx.createLinearGradient(-76, 0, 76, 0);
        g.addColorStop(0, "rgba(132, 30, 0, " + nixieFlicker.toFixed(3) + ")");
        g.addColorStop(0.24, "rgba(242, 102, 16, " + nixieFlicker.toFixed(3) + ")");
        g.addColorStop(0.48, "rgba(255, 206, 108, " + nixieFlicker.toFixed(3) + ")");
        g.addColorStop(0.54, "rgba(255, 232, 164, " + nixieFlicker.toFixed(3) + ")");
        g.addColorStop(0.76, "rgba(232, 84, 12, " + nixieFlicker.toFixed(3) + ")");
        g.addColorStop(1, "rgba(108, 22, 0, " + nixieFlicker.toFixed(3) + ")");
        sandFill = g;
        sandHighlight = "#fff8e2";
        grainCore = "#ffffff";
        nozzleColor = "#ffc46e";
      } else if (skin === "astrolabe") {
        const g = ctx.createLinearGradient(-76, 0, 76, 0);
        g.addColorStop(0, "#5e4822");
        g.addColorStop(0.30, "#c8a96e");
        g.addColorStop(0.50, "#eed7a6");
        g.addColorStop(0.76, "#967740");
        g.addColorStop(1, "#443316");
        sandFill = g;
        sandHighlight = "#faf0d8";
        grainCore = "#fff7e2";
        nozzleColor = "#e4ca94";
      } else {
        const g = ctx.createLinearGradient(-76, 0, 76, 0);
        g.addColorStop(0, "#706046");
        g.addColorStop(0.32, "#d8c6a2");
        g.addColorStop(0.52, "#f3e7cc");
        g.addColorStop(0.78, "#9e8a66");
        g.addColorStop(1, "#52442e");
        sandFill = g;
        sandHighlight = "#fff8e8";
        grainCore = "#ffffff";
        nozzleColor = "#eadbc0";
      }

      const sandPattern = skin !== "plain" ? this._getSandPattern(ctx, skin) : null;
      const sandAlpha = clamp(flip.sandAlpha, 0, 1);

      // ---- Sand Volumes (dissolves cleanly to 0 during 0:00 flip, recondenses after lock) ----
      if (sandAlpha > 0.005) {
        ctx.save();
        ctx.globalAlpha = sandAlpha;

        // ---- Upper Sand Body (Tapered curved droplet tip at waist y=0 — zero flat cut!) ----
        if (upperFillH > 1.5) {
          const halfW = this._getGeom().getInnerHalfW(upperTopY) + 6;
          const dip = Math.min(16, upperFillH * 0.3);
          // Needle-tip orifice half-width is ~0.90 at y=0; taper cleanly into a fine capillary tip
          const waistTipY = canDrop && secPhase < 0.14
            ? 0.9 + (secPhase / 0.14) * 1.6
            : canDrop && secPhase < 0.20
              ? lerp(2.5, 0.8, (secPhase - 0.14) / 0.06)
              : 0.8;

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(-halfW, upperTopY);
          ctx.quadraticCurveTo(0, upperTopY + dip, halfW, upperTopY);
          // Follow outside the inner glass cavity down to y = -14, then taper cleanly into needle-tip waist
          ctx.lineTo(halfW, -14);
          ctx.quadraticCurveTo(3.2, -3.2, 1.05, -0.4);
          ctx.quadraticCurveTo(0, waistTipY + 1.2, -1.05, -0.4);
          ctx.quadraticCurveTo(-3.2, -3.2, -halfW, -14);
          ctx.closePath();

          ctx.fillStyle = sandFill;
          ctx.fill();

          if (sandPattern) {
            ctx.clip();
            ctx.fillStyle = sandPattern;
            ctx.globalAlpha = sandAlpha * (skin === "nixie" ? 0.56 : 0.74);
            ctx.fillRect(-95, upperTopY - 4, 190, upperFillH + 14);
            ctx.globalAlpha = sandAlpha;

            const funnelShade = ctx.createLinearGradient(0, upperTopY, 0, upperTopY + dip + 18);
            funnelShade.addColorStop(0, "rgba(0, 0, 0, 0.44)");
            funnelShade.addColorStop(0.52, "rgba(0, 0, 0, 0.14)");
            funnelShade.addColorStop(1, "rgba(0, 0, 0, 0)");
            ctx.fillStyle = funnelShade;
            ctx.fillRect(-halfW, upperTopY, halfW * 2, dip + 20);
          }
          ctx.restore();

          // Upper surface rim highlight
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(-halfW, upperTopY);
          ctx.quadraticCurveTo(0, upperTopY + dip, halfW, upperTopY);
          if (skin === "nixie") {
            ctx.globalCompositeOperation = "lighter";
            ctx.strokeStyle = "rgba(210, 56, 0, " + (0.42 * nixieFlicker * sandAlpha).toFixed(3) + ")";
            ctx.lineWidth = 4.6;
            ctx.stroke();
            ctx.strokeStyle = "rgba(255, 134, 34, " + (0.72 * nixieFlicker * sandAlpha).toFixed(3) + ")";
            ctx.lineWidth = 1.9;
            ctx.stroke();
            ctx.strokeStyle = "rgba(255, 248, 224, " + (0.96 * nixieFlicker * sandAlpha).toFixed(3) + ")";
            ctx.lineWidth = 0.85;
            ctx.stroke();
          } else {
            ctx.strokeStyle = sandHighlight;
            ctx.globalAlpha = sandAlpha * (skin === "plain" ? 0.30 : (skin === "flow" ? 0.78 : 0.66));
            ctx.lineWidth = skin === "flow" ? 1.2 : 1.05;
            ctx.stroke();
          }
          ctx.restore();
        }

        // ---- Lower Sand Mound (Angle of Repose + Stratification + Impact Crater) ----
        if (lowerFillH > 1.0) {
          const moundEdgeY = Math.min(lowerBaseY, lowerPeakY + Math.min(42, lowerFillH * 0.48));

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(-92, moundEdgeY + 6);
          ctx.quadraticCurveTo(-26, moundEdgeY - 5, 0, lowerPeakY);
          ctx.quadraticCurveTo(26, moundEdgeY - 5, 92, moundEdgeY + 6);
          ctx.lineTo(92, lowerBaseY + 8);
          ctx.lineTo(-92, lowerBaseY + 8);
          ctx.closePath();

          ctx.fillStyle = sandFill;
          ctx.fill();

          if (sandPattern) {
            ctx.clip();
            ctx.fillStyle = sandPattern;
            ctx.globalAlpha = sandAlpha * (skin === "nixie" ? 0.58 : 0.74);
            ctx.fillRect(-95, lowerPeakY - 4, 190, lowerBaseY - lowerPeakY + 16);
            ctx.globalAlpha = sandAlpha;

            // Stratification Bands
            for (let s = 1; s <= 3; s++) {
              const offset = s * Math.max(14, (lowerBaseY - lowerPeakY) * 0.28);
              const sy = lowerPeakY + offset;
              if (sy >= lowerBaseY - 4) break;
              ctx.strokeStyle = s % 2 === 1 ? "rgba(0, 0, 0, 0.065)" : "rgba(255, 246, 224, 0.055)";
              ctx.lineWidth = 4.2;
              ctx.beginPath();
              ctx.moveTo(-92, sy + 24);
              ctx.quadraticCurveTo(-24, sy + 6, 0, sy);
              ctx.quadraticCurveTo(24, sy + 6, 92, sy + 24);
              ctx.stroke();
            }

            // Conical 3D asymmetric slope lighting (warm-lit left face, deep shaded right face)
            const slopeShadow = ctx.createLinearGradient(-52, lowerPeakY, 68, lowerBaseY);
            slopeShadow.addColorStop(0, "rgba(255, 252, 240, 0.26)");
            slopeShadow.addColorStop(0.44, "rgba(0, 0, 0, 0)");
            slopeShadow.addColorStop(1, "rgba(0, 0, 0, 0.56)");
            ctx.fillStyle = slopeShadow;
            ctx.fillRect(-95, lowerPeakY - 4, 190, lowerBaseY - lowerPeakY + 16);
          }
          ctx.restore();

          // Mound crest highlight + ultra-subtle contact bounce
          const impactBoost = canDrop && secPhase >= 0.86 ? Math.sin(((secPhase - 0.86) / 0.14) * Math.PI) * 0.35 : 0;

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(-84, moundEdgeY);
          ctx.quadraticCurveTo(-24, moundEdgeY - 5, 0, lowerPeakY);
          ctx.quadraticCurveTo(24, moundEdgeY - 5, 84, moundEdgeY);

          if (skin === "nixie") {
            ctx.globalCompositeOperation = "lighter";
            ctx.strokeStyle = "rgba(218, 60, 0, " + ((0.46 + impactBoost * 0.18) * nixieFlicker * sandAlpha).toFixed(3) + ")";
            ctx.lineWidth = 5.2;
            ctx.stroke();
            ctx.strokeStyle = "rgba(255, 138, 36, " + ((0.76 + impactBoost * 0.18) * nixieFlicker * sandAlpha).toFixed(3) + ")";
            ctx.lineWidth = 2.1;
            ctx.stroke();
            ctx.strokeStyle = "rgba(255, 249, 228, " + ((0.98) * nixieFlicker * sandAlpha).toFixed(3) + ")";
            ctx.lineWidth = 0.90;
            ctx.stroke();
          } else {
            ctx.strokeStyle = sandHighlight;
            ctx.globalAlpha = sandAlpha * (skin === "plain" ? 0.26 : (skin === "flow" ? 0.72 : 0.60) + impactBoost * 0.24);
            ctx.lineWidth = skin === "flow" ? 1.2 : 1.05;
            ctx.stroke();
          }
          ctx.restore();
        }

        // ---- Inner-Wall Edge Granularity ----
        if (skin !== "plain") {
          ctx.save();
          const dots = this._getGeom().edgeDots;
          for (let i = 0; i < dots.length; i++) {
            const d = dots[i];
            const inUpper = d.y < -8 && d.y > upperTopY + 3;
            const inLower = d.y > lowerPeakY + 14 && d.y < lowerBaseY - 2;
            if (!inUpper && !inLower) continue;
            ctx.fillStyle = d.bright ? sandHighlight : "rgba(24, 16, 8, 0.72)";
            ctx.globalAlpha = sandAlpha * d.a * (d.bright ? 0.52 : 0.55);
            ctx.fillRect(d.x, d.y, d.r, d.r);
          }
          ctx.restore();
        }

        // ---- Tier 3: Micro-Facet Crystal Glints ----
        if (skin !== "plain") {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          for (let i = 0; i < this.glints.length; i++) {
            const g = this.glints[i];
            const twinkle = Math.pow(Math.max(0, Math.sin(this.glintClock * g.speed + g.phase)), 6);
            if (twinkle < 0.08) continue;

            let gy, maxHalfW;
            if (g.upper) {
              if (upperFillH < 12) continue;
              gy = upperTopY + 10 + g.ny * (upperFillH - 14);
              maxHalfW = this._getGeom().getInnerHalfW(gy) - 4;
            } else {
              if (lowerFillH < 12) continue;
              gy = lowerPeakY + 12 + g.ny * (lowerBaseY - lowerPeakY - 14);
              maxHalfW = this._getGeom().getInnerHalfW(gy) - 4;
            }
            if (maxHalfW < 4) continue;
            const gx = g.nx * maxHalfW;

            ctx.fillStyle = skin === "nixie" ? "#ffe6b8" : "#fff8e6";
            ctx.globalAlpha = sandAlpha * twinkle * (skin === "nixie" ? 0.68 : 0.46);
            ctx.beginPath();
            ctx.arc(gx, gy, 0.40 + twinkle * 0.35, 0, TWO_PI);
            ctx.fill();
          }
          ctx.restore();
        }

        ctx.restore(); // End sandAlpha group
      }

      // ---- 0:00 Luminous Dissolve & Recondensation Particles ----
      if (skin !== "plain" && flip.dissolveAlpha > 0.005 && this.dissolvePool.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < this.dissolvePool.length; i++) {
          const p = this.dissolvePool[i];
          const tw = 0.55 + 0.45 * Math.sin(this.elapsedSec * 5.2 + p.phase);
          const alpha = flip.dissolveAlpha * tw * (p.bright ? 0.92 : 0.62);

          if (p.bloom) {
            if (skin === "nixie") {
              drawInverseSquareBloom(ctx, p.x, p.y, 0.95, 2.8, 6.5, "255,243,209", "255,110,26", "143,29,0", alpha * 0.78 * nixieFlicker);
            } else {
              drawInverseSquareBloom(ctx, p.x, p.y, 0.80, 2.2, 5.0, "255,252,240", "232,206,154", "168,142,96", alpha * 0.66);
            }
          }

          ctx.fillStyle = p.bright ? grainCore : sandHighlight;
          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, TWO_PI);
          ctx.fill();
        }
        ctx.restore();
      }

      // Subtle luminous pulse at waist on 180->0 lock
      if (skin !== "plain" && this.lockFlash > 0.01) {
        const lf = easeOutQuint(this.lockFlash);
        if (skin === "nixie") {
          drawInverseSquareBloom(ctx, 0, 0, 5, 22, 56, "255,243,209", "255,110,26", "143,29,0", lf * 0.55 * nixieFlicker);
        } else {
          drawInverseSquareBloom(ctx, 0, 0, 4, 18, 48, "255,252,240", "232,206,154", "174,148,96", lf * 0.42);
        }
      }

      // ---- Tier 1 (Surface Creep) & Tier 2 (Impact Sparks / Fines) ----
      if (skin !== "plain" && sandAlpha > 0.2) {
        if (this.creepPool.length > 0) {
          ctx.save();
          for (let i = 0; i < this.creepPool.length; i++) {
            const p = this.creepPool[i];
            const fade = (1 - p.age / p.life) * sandAlpha;
            ctx.fillStyle = sandHighlight;
            ctx.globalAlpha = fade * (skin === "nixie" ? 0.82 : 0.66);
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, TWO_PI);
            ctx.fill();
          }
          ctx.restore();
        }

        if (this.impactPool.length > 0) {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          for (let i = 0; i < this.impactPool.length; i++) {
            const p = this.impactPool[i];
            const t = p.age / p.life;
            if (p.kind === "spark") {
              ctx.fillStyle = grainCore;
              ctx.globalAlpha = (1 - t) * sandAlpha * (skin === "nixie" ? 0.84 : 0.68);
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.r, 0, TWO_PI);
              ctx.fill();
            } else {
              const rad = lerp(p.r0, p.r1, easeOutQuint(t));
              const alpha = Math.sin(t * Math.PI) * sandAlpha * (skin === "nixie" ? 0.13 : 0.09);
              const fg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
              const col = skin === "nixie" ? "255, 160, 82" : "242, 228, 198";
              fg.addColorStop(0, "rgba(" + col + "," + alpha.toFixed(3) + ")");
              fg.addColorStop(1, "rgba(" + col + ",0)");
              ctx.fillStyle = fg;
              ctx.beginPath();
              ctx.arc(p.x, p.y, rad, 0, TWO_PI);
              ctx.fill();
            }
          }
          ctx.restore();
        }
      }

      // ---- 1Hz Orifice Release & Gravity Fall (1-Dot Core + Delicate Light Effect) ----
      if (canDrop) {
        if (secPhase < 0.14) {
          // 1. Pendular Hold (0.00-0.14s): subtle 1-dot spark emerging at waist tip
          const p = secPhase / 0.14;
          const gy = 1.2 + p * 1.9;

          if (skin === "nixie") {
            drawInverseSquareBloom(ctx, 0, gy, 1.4, 4.2, 10, "255,243,209", "255,110,26", "143,29,0", (0.45 + p * 0.45) * nixieFlicker);
          } else if (skin !== "plain") {
            drawInverseSquareBloom(ctx, 0, gy, 1.2, 3.2, 7, "255,252,242", "232,208,160", "180,150,96", 0.40 + p * 0.35);
          }

          ctx.fillStyle = grainCore;
          ctx.globalAlpha = 0.55 + p * 0.45;
          ctx.beginPath();
          ctx.arc(0, gy, 0.7, 0, TWO_PI);
          ctx.fill();
          ctx.globalAlpha = 1;
        } else if (secPhase < 0.20) {
          // 2. Pinch-Off (0.14-0.20s): ultra-fine filament snaps cleanly into 1-dot drop
          const p = (secPhase - 0.14) / 0.06;
          const gy = lerp(3.1, 6.8, p);
          const tipY = lerp(2.2, 0.8, p);

          if (p < 0.85) {
            ctx.strokeStyle = nozzleColor;
            ctx.globalAlpha = (1 - p) * 0.62;
            ctx.lineWidth = Math.max(0.15, (1 - p) * 0.55);
            ctx.beginPath();
            ctx.moveTo(0, tipY);
            ctx.lineTo(0, gy - 0.8);
            ctx.stroke();
            ctx.globalAlpha = 1;
          }

          if (skin === "nixie") {
            drawInverseSquareBloom(ctx, 0, gy, 1.5, 4.8, 11, "255,243,209", "255,110,26", "143,29,0", 0.88 * nixieFlicker);
          } else if (skin !== "plain") {
            drawInverseSquareBloom(ctx, 0, gy, 1.3, 3.6, 8, "255,252,242", "236,212,164", "174,148,96", 0.60);
          }

          ctx.fillStyle = grainCore;
          ctx.beginPath();
          ctx.arc(0, gy, 0.72, 0, TWO_PI);
          ctx.fill();
        } else if (secPhase < 0.86) {
          // 3. Smooth C1-Continuous Gravity Fall (carries pinch-off exit velocity seamlessly)
          const p = (secPhase - 0.20) / 0.66;
          const dist = Math.max(2, lowerPeakY - 6.8);
          const vCarry = Math.min(dist * 0.45, 36);
          const fallY = 6.8 + vCarry * p + (dist - vCarry) * p * p;

          ctx.save();
          if (skin !== "plain") {
            ctx.globalCompositeOperation = "lighter";
            const tailLen = 14 + p * 28;
            const tg = ctx.createLinearGradient(0, fallY - tailLen, 0, fallY);
            if (skin === "nixie") {
              tg.addColorStop(0, "rgba(255, 110, 26, 0)");
              tg.addColorStop(0.55, "rgba(255, 110, 26, 0.48)");
              tg.addColorStop(1, "rgba(255, 243, 209, 0.92)");
            } else {
              tg.addColorStop(0, "rgba(255, 243, 212, 0)");
              tg.addColorStop(0.65, "rgba(244, 224, 182, 0.36)");
              tg.addColorStop(1, "rgba(255, 252, 242, 0.78)");
            }
            ctx.strokeStyle = tg;
            ctx.lineWidth = skin === "nixie" ? 0.85 : 0.65;
            ctx.beginPath();
            ctx.moveTo(0, Math.max(0, fallY - tailLen));
            ctx.lineTo(0, fallY);
            ctx.stroke();

            if (skin === "nixie") {
              drawInverseSquareBloom(ctx, 0, fallY, 1.6, 5.2, 13, "255,243,209", "255,110,26", "143,29,0", 0.88 * nixieFlicker);
            } else {
              drawInverseSquareBloom(ctx, 0, fallY, 1.3, 3.8, 9, "255,252,242", "238,214,166", "168,142,96", 0.58);
            }
          }
          // Crisp 1-dot high-luminance sand grain core
          ctx.fillStyle = grainCore;
          ctx.beginPath();
          ctx.arc(0, fallY, 0.75, 0, TWO_PI);
          ctx.fill();
          ctx.restore();
        } else {
          // 4. Quiet Pinpoint Contact Flash (0.86-1.00s): brief spark at apex, zero ripple/wobble
          const q = (secPhase - 0.86) / 0.14;
          const flash = Math.sin(q * Math.PI);
          if (skin !== "plain" && flash > 0.01) {
            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            if (skin === "nixie") {
              drawInverseSquareBloom(ctx, 0, lowerPeakY, 1.2, 3.2, 6.2, "255,243,209", "255,110,26", "143,29,0", flash * 0.88 * nixieFlicker);
            } else {
              drawInverseSquareBloom(ctx, 0, lowerPeakY, 1.15, 2.8, 5.2, "255,253,245", "242,220,174", "180,154,104", flash * 0.76);
            }

            // Razor-sharp 1.2px incandescent contact point
            ctx.fillStyle = grainCore;
            ctx.globalAlpha = flash * 0.95;
            ctx.beginPath();
            ctx.arc(0, lowerPeakY, 1.15 * (0.65 + 0.35 * flash), 0, TWO_PI);
            ctx.fill();
            ctx.restore();
          }
        }
      }
    }
  });
})(window);


/* === renderer-cosmos.js === */

/* ==========================================================================
   86400 — COSMOS Flagship Galaxy & Shooting Star Renderer (v13.2 Modular Split)
   Pure structural split — zero behavioral changes.
   ========================================================================== */
(function (global) {
  "use strict";

  const {
    SECONDS_PER_DAY,
    TWO_PI,
    DEG_TO_RAD,
    GEAR_MODULE,
    MAX_DUST,
    MAX_GLINTS,
    MAX_CREEP,
    MAX_IMPACT,
    MAX_DISSOLVE,
    clamp,
    lerp,
    lerpRgb,
    rgbStr,
    hslToRgb,
    getCosmosPalette,
    drawCrossLensFlare,
    easeMechanicalFlip,
    easeOutQuint,
    easeInOutSine,
    getMeshedAngle,
    drawInverseSquareBloom,
    FLOW_PALETTES,
    getFlowPalette,
    BG_SKIN_PALETTES,
    getBgPalette,
    resolveBackgroundId,
    createCausticsTile,
    createSlateNoiseTile,
    UNIT,
    evalCubic,
    buildSymmetricalGeometry,
    GEOMS,
    GEOM,
    createSandTexture,
    createWalnutTexture,
    createHexMeshTile,
    createBrushedMetalPattern,
    createMatteGrainTile,
    drawFiligreeGear
  } = global.__App86400RendererInternal;

  const HourglassRenderer = global.App86400Renderer.HourglassRenderer;

  Object.assign(HourglassRenderer.prototype, {
    _drawCosmosVolumes(ctx, remaining, upperFillH, upperTopY, lowerFillH, lowerBaseY, lowerPeakY, secPhase, flip, canDrop) {
      const volAlpha = clamp(flip.sandAlpha, 0, 1);
      const t = this.elapsedSec;
      const cp = getCosmosPalette(this.opts.cosmosHue);

      if (volAlpha > 0.005) {
        ctx.save();
        ctx.globalAlpha = volAlpha;

        // ---- 1) Upper Chamber: 3D Perspective Swirling Galaxy & Multi-Tone Nebula ----
        if (upperFillH > 3.0) {
          const galCy = Math.max(-124, upperTopY * 0.76);
          const galR = clamp(upperFillH * 0.48, 22, 70);

          ctx.save();
          ctx.globalCompositeOperation = "lighter";

          // Layer A: Outer Violet/Secondary Nebula Cloud (asymmetric multi-lobe gas)
          const nebOuter = ctx.createRadialGradient(8, galCy - 6, 4, 0, galCy, galR * 1.38);
          nebOuter.addColorStop(0.00, rgbStr(cp.main, 0.30));
          nebOuter.addColorStop(0.38, rgbStr(cp.outer, 0.26));
          nebOuter.addColorStop(0.72, rgbStr(cp.deep, 0.16));
          nebOuter.addColorStop(1.00, rgbStr(cp.dark, 0));
          ctx.fillStyle = nebOuter;
          ctx.beginPath();
          ctx.arc(0, galCy, galR * 1.38, 0, TWO_PI);
          ctx.fill();

          // Layer B: Secondary offset nebula cloud for organic Pinterest depth
          const nebSide = ctx.createRadialGradient(-galR * 0.26, galCy + galR * 0.16, 2, -galR * 0.22, galCy + galR * 0.12, galR * 0.92);
          nebSide.addColorStop(0.00, rgbStr(cp.bright, 0.24));
          nebSide.addColorStop(0.45, rgbStr(cp.outer, 0.18));
          nebSide.addColorStop(1.00, rgbStr(cp.outer, 0));
          ctx.fillStyle = nebSide;
          ctx.beginPath();
          ctx.arc(-galR * 0.22, galCy + galR * 0.12, galR * 0.92, 0, TWO_PI);
          ctx.fill();

          // Layer C: 3 Asymmetric Tapered Spiral Light Ribbons (thick & misty outside -> razor-thin white at waist)
          const spin = t * 0.22;
          const armOffsets = [0.0, 2.15, 4.45];
          for (let a = 0; a < 3; a++) {
            const segs = 22;
            const prevPts = [];
            for (let s = 0; s <= segs; s++) {
              const u = s / segs; // 0 = outer cloud, 1 = pulled into waist
              const r3 = (1 - u) * galR * (a === 0 ? 1.02 : a === 1 ? 0.88 : 0.76);
              const ang = armOffsets[a] + spin * (1.0 + u * 0.65) + u * 3.1;
              const x3 = Math.cos(ang) * r3;
              const z3 = Math.sin(ang) * r3 * 0.68;
              const y3 = lerp(galCy + Math.sin(ang) * r3 * 0.22, -2, Math.pow(u, 2.25));
              const persp = 1.65 / (2.15 - (z3 / Math.max(24, galR)) * 0.55);
              prevPts.push({ x: x3 * persp, y: y3, u: u, persp: persp });
            }
            for (let s = 0; s < segs; s++) {
              const p0 = prevPts[s];
              const p1 = prevPts[s + 1];
              const u = (p0.u + p1.u) * 0.5;
              // Outer = thick soft violet/main gas; Inner = sharp bright white-cyan filament
              const outerW = lerp(11.0, 1.1, Math.pow(u, 0.72));
              const outerA = (0.09 + Math.sin(u * Math.PI) * 0.12) * volAlpha;
              ctx.strokeStyle = u < 0.45 ? rgbStr(cp.outer, outerA) : rgbStr(cp.main, outerA * 1.15);
              ctx.lineWidth = outerW;
              ctx.lineCap = "round";
              ctx.beginPath();
              ctx.moveTo(p0.x, p0.y);
              ctx.lineTo(p1.x, p1.y);
              ctx.stroke();

              if (u > 0.28) {
                const coreW = lerp(2.2, 0.55, u);
                const coreA = lerp(0.14, 0.62, u) * volAlpha;
                ctx.strokeStyle = u > 0.72 ? "rgba(255,255,255," + coreA.toFixed(3) + ")" : rgbStr(cp.bright, coreA);
                ctx.lineWidth = coreW;
                ctx.beginPath();
                ctx.moveTo(p0.x, p0.y);
                ctx.lineTo(p1.x, p1.y);
                ctx.stroke();
              }
            }
          }

          // Layer D: 3D Constellation-Style Orbiting & Inward-Drifting Stars (92 stars)
          for (let i = 0; i < this.cosmosStars.length; i++) {
            const st = this.cosmosStars[i];
            if (!st.upper) continue;
            // Gentle inward drift cycling continuously toward the waist
            const uFlow = (st.u - t * 0.032 + 100) % 1; // 1 = outer -> 0 = waist
            const r3 = uFlow * galR * 1.05;
            const ang = st.theta0 + spin * (1.55 - uFlow * 0.75) + (1 - uFlow) * 2.2;
            const x3 = Math.cos(ang) * r3;
            const z3 = Math.sin(ang) * r3 * 0.72 + st.zOff * galR * 0.4;
            const y3 = lerp(-3, galCy + Math.sin(ang * 0.8) * r3 * 0.26, Math.pow(uFlow, 0.56));
            const depthNorm = z3 / Math.max(24, galR);
            const persp = 1.65 / (2.15 - depthNorm * 0.55);
            const sx = x3 * persp;
            const sy = y3;

            const tw = 0.42 + 0.58 * Math.sin(t * st.speed + st.phase);
            const depthAlpha = clamp(0.32 + (depthNorm + 0.8) * 0.44, 0.18, 1.0);
            const a = volAlpha * tw * depthAlpha;

            ctx.fillStyle = st.tone < 0.38
              ? "#ffffff"
              : st.tone < 0.72
                ? rgbStr(cp.bright)
                : st.tone < 0.90
                  ? rgbStr(cp.outer)
                  : rgbStr(cp.spark);
            ctx.globalAlpha = a;
            ctx.beginPath();
            ctx.arc(sx, sy, clamp(st.r * persp * 0.85, 0.35, 1.85), 0, TWO_PI);
            ctx.fill();
          }

          // Galactic core & waist vortex bloom (pure white + subtle spark tint)
          drawInverseSquareBloom(ctx, 0, galCy, 3.0, 12, 34, "255,255,255", cp.brightCsv, cp.outerCsv, 0.68);
          drawInverseSquareBloom(ctx, 0, -2, 2.2, 8.5, 22, "255,255,255", cp.mainCsv, cp.outerCsv, 0.74);

          ctx.restore();
        }

        // ---- 2) Lower Chamber: Soft-Edged Luminous Stardust Cloud (No Hard Cone Outline) ----
        if (lowerFillH > 1.5) {
          const moundEdgeY = Math.min(lowerBaseY, lowerPeakY + Math.min(46, lowerFillH * 0.52));

          // Soft atmospheric nebula glow behind/around the stardust mound (dissolves hard edges)
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          const mistG = ctx.createRadialGradient(0, lowerPeakY + 18, 4, 0, lowerPeakY + 34, Math.max(58, lowerBaseY - lowerPeakY + 32));
          mistG.addColorStop(0.00, rgbStr(cp.bright, 0.38));
          mistG.addColorStop(0.35, rgbStr(cp.main, 0.24));
          mistG.addColorStop(0.68, rgbStr(cp.outer, 0.18));
          mistG.addColorStop(1.00, rgbStr(cp.dark, 0));
          ctx.fillStyle = mistG;
          ctx.fillRect(-94, lowerPeakY - 22, 188, lowerBaseY - lowerPeakY + 36);
          ctx.restore();

          // Soft-feathered stardust volume (translucent edge melting into cosmos)
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(-92, moundEdgeY + 8);
          ctx.quadraticCurveTo(-26, moundEdgeY - 4, 0, lowerPeakY);
          ctx.quadraticCurveTo(26, moundEdgeY - 4, 92, moundEdgeY + 8);
          ctx.lineTo(92, lowerBaseY + 8);
          ctx.lineTo(-92, lowerBaseY + 8);
          ctx.closePath();

          const moundG = ctx.createLinearGradient(0, lowerPeakY - 4, 0, lowerBaseY);
          moundG.addColorStop(0.00, rgbStr(cp.bright, 0.62));
          moundG.addColorStop(0.22, rgbStr(cp.main, 0.54));
          moundG.addColorStop(0.58, rgbStr(cp.deep, 0.68));
          moundG.addColorStop(0.84, rgbStr(cp.outer, 0.58));
          moundG.addColorStop(1.00, rgbStr(cp.dark, 0.84));
          ctx.fillStyle = moundG;
          ctx.fill();

          // Soft feathered glowing ridge (multi-pass wide glow, zero crisp hard stroke)
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          ctx.beginPath();
          ctx.moveTo(-88, moundEdgeY + 4);
          ctx.quadraticCurveTo(-26, moundEdgeY - 4, 0, lowerPeakY);
          ctx.quadraticCurveTo(26, moundEdgeY - 4, 88, moundEdgeY + 4);
          ctx.strokeStyle = rgbStr(cp.outer, 0.28 * volAlpha);
          ctx.lineWidth = 11.0;
          ctx.stroke();
          ctx.strokeStyle = rgbStr(cp.main, 0.34 * volAlpha);
          ctx.lineWidth = 5.2;
          ctx.stroke();
          ctx.strokeStyle = rgbStr(cp.bright, 0.42 * volAlpha);
          ctx.lineWidth = 1.8;
          ctx.stroke();
          ctx.restore();

          // Clipped internal stardust cluster (64 twinkling micro-stars + soft core bloom)
          ctx.clip();
          ctx.globalCompositeOperation = "lighter";
          drawInverseSquareBloom(ctx, 0, lowerPeakY + 10, 7, 30, 72, "255,255,255", cp.mainCsv, cp.outerCsv, 0.58);

          for (let i = 0; i < this.cosmosStars.length; i++) {
            const st = this.cosmosStars[i];
            if (st.upper) continue;
            const gy = lowerPeakY + 2 + st.ny * Math.max(10, lowerBaseY - lowerPeakY - 4);
            const hw = Math.max(4, this._getGeom().getInnerHalfW(gy) - 3);
            const gx = st.nx * hw;
            const tw = Math.pow(Math.max(0, Math.sin(t * st.speed + st.phase)), 2.4);
            if (tw < 0.06) continue;
            ctx.fillStyle = st.tone < 0.45
              ? "#ffffff"
              : st.tone < 0.78
                ? rgbStr(cp.bright)
                : st.tone < 0.92
                  ? rgbStr(cp.outer)
                  : rgbStr(cp.spark);
            ctx.globalAlpha = volAlpha * tw * 0.94;
            ctx.beginPath();
            ctx.arc(gx, gy, st.r, 0, TWO_PI);
            ctx.fill();
          }
          ctx.restore();

          // Subtle ambient stardust motes floating just above the luminous mound crest
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          for (let i = 0; i < 14; i++) {
            const st = this.cosmosStars[72 + (i % 36)];
            if (!st) continue;
            const fx = (st.nx || 0) * 46;
            const fy = lowerPeakY + Math.abs(fx) * 0.36 - 2 - (Math.sin(t * 1.2 + i) * 3 + 3);
            const tw = 0.3 + 0.7 * Math.pow(Math.max(0, Math.sin(t * 2.2 + i * 1.7)), 3);
            ctx.fillStyle = i % 3 === 0 ? "#ffffff" : rgbStr(cp.bright);
            ctx.globalAlpha = volAlpha * tw * 0.72;
            ctx.beginPath();
            ctx.arc(fx, fy, 0.55 + (i % 2) * 0.35, 0, TWO_PI);
            ctx.fill();
          }
          ctx.restore();
        }

        ctx.restore();
      }

      // ---- 3) 0:00 Multi-Tone Cosmic Vortex Dissolve & Recondensation ----
      if (flip.dissolveAlpha > 0.005 && this.dissolvePool.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < this.dissolvePool.length; i++) {
          const p = this.dissolvePool[i];
          const tw = 0.55 + 0.45 * Math.sin(t * 6.0 + p.phase);
          const a = flip.dissolveAlpha * tw;
          if (p.bloom) {
            drawInverseSquareBloom(ctx, p.x, p.y, 1.1, 3.6, 8.5, "255,255,255", cp.mainCsv, cp.outerCsv, a * 0.88);
          }
          ctx.fillStyle = p.bright ? "#ffffff" : (i % 3 === 0 ? rgbStr(cp.outer) : rgbStr(cp.bright));
          ctx.globalAlpha = a * 0.94;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 1.2, 0, TWO_PI);
          ctx.fill();
        }
        ctx.restore();
      }

      // ---- 4) 1Hz Shooting Star Meteor & Dramatic Cross Lens Flare on Impact ----
      if (canDrop) {
        const scaleNorm = clamp((this.opts.scale || 100) / 100, 0.65, 1.15);
        const widthNorm = clamp((this.width || 420) / 420, 0.72, 1.0);
        const flareScale = clamp(widthNorm * (0.72 + 0.28 * scaleNorm), 0.68, 1.0);

        // Gentle idle twinkle star at apex (restrained so galaxy remains hero)
        const idleTw = (0.19 + 0.11 * Math.sin(t * 3.1)) * flareScale;
        drawCrossLensFlare(ctx, 0, lowerPeakY, 5.8 * flareScale, "255,255,255", cp.brightCsv, idleTw * volAlpha);

        if (secPhase < 0.15) {
          const p = secPhase / 0.15;
          const gy = 1.1 + p * 2.2;
          drawInverseSquareBloom(ctx, 0, gy, 1.5, 4.6, 12, "255,255,255", cp.mainCsv, cp.outerCsv, 0.58 + p * 0.42);
        } else if (secPhase < 0.80) {
          const p = (secPhase - 0.15) / 0.65;
          const dist = Math.max(2, lowerPeakY - 3.4);
          const vCarry = Math.min(dist * 0.32, 20);
          const fallY = 3.4 + vCarry * p + (dist - vCarry) * p * p;
          const tailLen = 20 + p * 38;

          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          const tg = ctx.createLinearGradient(0, fallY - tailLen, 0, fallY);
          tg.addColorStop(0.00, rgbStr(cp.outer, 0));
          tg.addColorStop(0.45, rgbStr(cp.main, 0.56));
          tg.addColorStop(0.85, rgbStr(cp.bright, 0.82));
          tg.addColorStop(1.00, "rgba(255, 255, 255, 0.98)");
          ctx.strokeStyle = tg;
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(0, Math.max(0, fallY - tailLen));
          ctx.lineTo(0, fallY);
          ctx.stroke();

          drawInverseSquareBloom(ctx, 0, fallY, 1.7, 5.5, 14, "255,255,255", cp.mainCsv, cp.outerCsv, 0.96);
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(0, fallY, 0.9, 0, TWO_PI);
          ctx.fill();
          ctx.restore();
        } else {
          // Dramatic 4-point cross lens flare blooming at landing apex (pure white + spark tint)
          const q = (secPhase - 0.80) / 0.20;
          const flash = Math.sin(q * Math.PI);
          if (flash > 0.01) {
            drawInverseSquareBloom(ctx, 0, lowerPeakY, 1.6 * flareScale, 4.8 * flareScale, 13.5 * flareScale, "255,255,255", cp.sparkCsv, cp.outerCsv, flash * 0.90);
            drawCrossLensFlare(ctx, 0, lowerPeakY, (8.5 + flash * 13.5) * flareScale, "255,255,255", cp.brightCsv, flash * 0.88);
          }
        }
      }
    }
  });
})(window);


/* === renderer-glass.js === */

/* ==========================================================================
   86400 — Glass Front Reflections (CLASSIC / DIAMOND / ORB / SLIM) (v13.2 Modular Split)
   Pure structural split — zero behavioral changes.
   ========================================================================== */
(function (global) {
  "use strict";

  const {
    SECONDS_PER_DAY,
    TWO_PI,
    DEG_TO_RAD,
    GEAR_MODULE,
    MAX_DUST,
    MAX_GLINTS,
    MAX_CREEP,
    MAX_IMPACT,
    MAX_DISSOLVE,
    clamp,
    lerp,
    lerpRgb,
    rgbStr,
    hslToRgb,
    getCosmosPalette,
    drawCrossLensFlare,
    easeMechanicalFlip,
    easeOutQuint,
    easeInOutSine,
    getMeshedAngle,
    drawInverseSquareBloom,
    FLOW_PALETTES,
    getFlowPalette,
    BG_SKIN_PALETTES,
    getBgPalette,
    resolveBackgroundId,
    createCausticsTile,
    createSlateNoiseTile,
    UNIT,
    evalCubic,
    buildSymmetricalGeometry,
    GEOMS,
    GEOM,
    createSandTexture,
    createWalnutTexture,
    createHexMeshTile,
    createBrushedMetalPattern,
    createMatteGrainTile,
    drawFiligreeGear
  } = global.__App86400RendererInternal;

  const HourglassRenderer = global.App86400Renderer.HourglassRenderer;

  Object.assign(HourglassRenderer.prototype, {
    _drawGlassFront(ctx, skin, nixieFlicker, secPhase, hideBounce, lowerPeakY) {
      ctx.save();

      if (skin === "plain") {
        ctx.strokeStyle = "rgba(210, 214, 222, 0.36)";
        ctx.lineWidth = 1.2;
        this._traceGlassPath(ctx, this._getGeom().outerRight);
        ctx.stroke();
        ctx.restore();
        return;
      }

      // 1. Dark Negative-Fill Band (feathered at needle waist to avoid black crush)
      const negG = this._getCachedGradient("g_neg", function () {
        const g = ctx.createLinearGradient(0, -UNIT.glassTopY, 0, UNIT.glassTopY);
        g.addColorStop(0.00, "rgba(0, 0, 0, 0.58)");
        g.addColorStop(0.42, "rgba(0, 0, 0, 0.54)");
        g.addColorStop(0.50, "rgba(0, 0, 0, 0.18)");
        g.addColorStop(0.58, "rgba(0, 0, 0, 0.54)");
        g.addColorStop(1.00, "rgba(0, 0, 0, 0.58)");
        return g;
      });
      ctx.strokeStyle = negG;
      ctx.lineWidth = 2.2;
      this._traceSideCurve(ctx, this._getGeom().negFillRight, -1);
      ctx.stroke();
      this._traceSideCurve(ctx, this._getGeom().negFillRight, 1);
      ctx.stroke();

      // 2. Variable-Intensity Hard Outer Rim (Crisp Borosilicate Edge)
      const rimRGB =
        skin === "nixie"
          ? "255, 214, 154"
          : skin === "astrolabe"
            ? "246, 226, 184"
            : skin === "aqua"
              ? "218, 248, 255"
              : "244, 250, 255";

      const leftRimG = this._getCachedGradient("g_lrim|" + rimRGB, function () {
        const g = ctx.createLinearGradient(0, -UNIT.glassTopY, 0, UNIT.glassTopY);
        g.addColorStop(0, "rgba(" + rimRGB + ", 0.22)");
        g.addColorStop(0.20, "rgba(" + rimRGB + ", 0.92)");
        g.addColorStop(0.45, "rgba(" + rimRGB + ", 0.42)");
        g.addColorStop(0.50, "rgba(" + rimRGB + ", 0.78)");
        g.addColorStop(0.55, "rgba(" + rimRGB + ", 0.42)");
        g.addColorStop(0.80, "rgba(" + rimRGB + ", 0.92)");
        g.addColorStop(1, "rgba(" + rimRGB + ", 0.22)");
        return g;
      });

      const rightRimG = this._getCachedGradient("g_rrim|" + rimRGB, function () {
        const g = ctx.createLinearGradient(0, -UNIT.glassTopY, 0, UNIT.glassTopY);
        g.addColorStop(0, "rgba(" + rimRGB + ", 0.14)");
        g.addColorStop(0.20, "rgba(" + rimRGB + ", 0.64)");
        g.addColorStop(0.46, "rgba(" + rimRGB + ", 0.28)");
        g.addColorStop(0.50, "rgba(" + rimRGB + ", 0.56)");
        g.addColorStop(0.54, "rgba(" + rimRGB + ", 0.28)");
        g.addColorStop(0.80, "rgba(" + rimRGB + ", 0.64)");
        g.addColorStop(1, "rgba(" + rimRGB + ", 0.14)");
        return g;
      });

      ctx.lineWidth = 1.40;
      ctx.strokeStyle = leftRimG;
      this._traceSideCurve(ctx, this._getGeom().outerRight, -1);
      ctx.stroke();

      ctx.lineWidth = 1.15;
      ctx.strokeStyle = rightRimG;
      this._traceSideCurve(ctx, this._getGeom().outerRight, 1);
      ctx.stroke();

      // 3. Double-Edge Inner Refraction Hairline (Glass Wall Thickness Cue)
      ctx.strokeStyle =
        skin === "nixie"
          ? "rgba(255, 174, 88, 0.36)"
          : skin === "astrolabe"
            ? "rgba(250, 234, 198, 0.28)"
            : skin === "aqua"
              ? "rgba(196, 244, 255, 0.42)"
              : "rgba(255, 255, 255, 0.30)";
      ctx.lineWidth = 0.85;
      this._traceSideCurve(ctx, this._getGeom().innerRight, -1);
      ctx.stroke();
      ctx.globalAlpha = 0.72;
      this._traceSideCurve(ctx, this._getGeom().innerRight, 1);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // 4. Shape-Optimized Studio Glass Reflections (DIAMOND planar facets / ORB spherical dome / CLASSIC & SLIM strips)
      const gCur = this._getGeom();
      const sx = gCur.bulbScale || 1.0;

      const self = this;
      if (gCur.shape === "diamond") {
        // === DIAMOND: Planar Crystal Facet Reflections, Inner Bevel & Subtle Prism Dispersion ===
        [-1, 1].forEach(function (vSign) {
          ctx.save();
          // Left upper/lower planar facet catching soft studio key-light
          ctx.beginPath();
          ctx.moveTo(-42, vSign * UNIT.glassTopY);
          ctx.lineTo(-16, vSign * UNIT.glassTopY);
          ctx.lineTo(-30, vSign * 110);
          ctx.lineTo(-82, vSign * 110);
          ctx.closePath();
          const facetLG = self._getCachedGradient("gd_fl|" + vSign + "|" + rimRGB, function () {
            const g = ctx.createLinearGradient(-82, vSign * 110, -16, vSign * UNIT.glassTopY);
            g.addColorStop(0.00, "rgba(" + rimRGB + ", 0.34)");
            g.addColorStop(0.55, "rgba(" + rimRGB + ", 0.11)");
            g.addColorStop(1.00, "rgba(" + rimRGB + ", 0.02)");
            return g;
          });
          ctx.fillStyle = facetLG;
          ctx.fill();

          // Lower-half left diagonal prism facet leading down to the waist
          ctx.beginPath();
          ctx.moveTo(-82, vSign * 110);
          ctx.lineTo(-30, vSign * 110);
          ctx.lineTo(-1.2, 0);
          ctx.lineTo(-2.2, 0);
          ctx.closePath();
          const facetDG = self._getCachedGradient("gd_fd|" + vSign + "|" + rimRGB, function () {
            const g = ctx.createLinearGradient(-82, vSign * 110, -2, 0);
            g.addColorStop(0.00, "rgba(" + rimRGB + ", 0.26)");
            g.addColorStop(0.65, "rgba(" + rimRGB + ", 0.07)");
            g.addColorStop(1.00, "rgba(" + rimRGB + ", 0.00)");
            return g;
          });
          ctx.fillStyle = facetDG;
          ctx.fill();

          // Subtle opposite right-shoulder counter-facet reflection
          ctx.beginPath();
          ctx.moveTo(42, vSign * UNIT.glassTopY);
          ctx.lineTo(16, vSign * UNIT.glassTopY);
          ctx.lineTo(30, vSign * 110);
          ctx.lineTo(82, vSign * 110);
          ctx.closePath();
          const facetRG = self._getCachedGradient("gd_fr|" + vSign + "|" + rimRGB, function () {
            const g = ctx.createLinearGradient(82, vSign * 110, 16, vSign * UNIT.glassTopY);
            g.addColorStop(0.00, "rgba(" + rimRGB + ", 0.16)");
            g.addColorStop(1.00, "rgba(" + rimRGB + ", 0.00)");
            return g;
          });
          ctx.fillStyle = facetRG;
          ctx.fill();

          // Crisp crystal facet ridge hairlines + subtle optical prism dispersion
          ctx.globalCompositeOperation = "lighter";

          // Micro chromatic dispersion split along primary left crystal ridge (0.7px cyan/amber offset)
          ctx.strokeStyle = "rgba(148, 224, 255, 0.22)";
          ctx.lineWidth = 0.65;
          ctx.beginPath();
          ctx.moveTo(-16.7, vSign * UNIT.glassTopY);
          ctx.lineTo(-30.7, vSign * 110);
          ctx.lineTo(-1.7, 0);
          ctx.stroke();

          ctx.strokeStyle = "rgba(255, 214, 152, 0.18)";
          ctx.lineWidth = 0.65;
          ctx.beginPath();
          ctx.moveTo(-15.3, vSign * UNIT.glassTopY);
          ctx.lineTo(-29.3, vSign * 110);
          ctx.lineTo(-0.5, 0);
          ctx.stroke();

          ctx.strokeStyle = "rgba(" + rimRGB + ", 0.38)";
          ctx.lineWidth = 0.92;
          ctx.beginPath();
          ctx.moveTo(-16, vSign * UNIT.glassTopY);
          ctx.lineTo(-30, vSign * 110);
          ctx.lineTo(-1.1, 0);
          ctx.stroke();

          ctx.strokeStyle = "rgba(" + rimRGB + ", 0.20)";
          ctx.lineWidth = 0.72;
          ctx.beginPath();
          ctx.moveTo(16, vSign * UNIT.glassTopY);
          ctx.lineTo(30, vSign * 110);
          ctx.lineTo(1.1, 0);
          ctx.stroke();

          // Double equatorial cut bevel (outer ridge + subtle inner thickness echo)
          ctx.strokeStyle = "rgba(" + rimRGB + ", 0.32)";
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.moveTo(-82, vSign * 110);
          ctx.lineTo(82, vSign * 110);
          ctx.stroke();

          ctx.strokeStyle = "rgba(" + rimRGB + ", 0.13)";
          ctx.lineWidth = 0.60;
          ctx.beginPath();
          ctx.moveTo(-76, vSign * 107.5);
          ctx.lineTo(76, vSign * 107.5);
          ctx.stroke();

          // Tiny prism vertex glint at left crystal corner (-30, +/-110)
          drawInverseSquareBloom(ctx, -30, vSign * 110, 1.1, 3.2, 7.5, "255,255,255", rimRGB, rimRGB, 0.46);
          ctx.restore();
        });
      } else if (gCur.shape === "orb") {
        // === ORB: Thick Blown-Glass Dome Curvature, Inner Wall Refraction & Counter-Caustic ===
        [-1, 1].forEach(function (vSign) {
          ctx.save();
          // Curved spherical soft-box window reflection hugging upper-left globe curvature
          ctx.beginPath();
          ctx.moveTo(-58, vSign * 144);
          ctx.bezierCurveTo(-78, vSign * 124, -80, vSign * 78, -56, vSign * 52);
          ctx.lineTo(-47, vSign * 57);
          ctx.bezierCurveTo(-68, vSign * 80, -67, vSign * 120, -50, vSign * 138);
          ctx.closePath();

          const orbG = self._getCachedGradient("go_m|" + vSign + "|" + rimRGB, function () {
            const g = ctx.createRadialGradient(-66, vSign * 96, 4, -56, vSign * 96, 36);
            g.addColorStop(0.00, "rgba(" + rimRGB + ", 0.50)");
            g.addColorStop(0.45, "rgba(" + rimRGB + ", 0.17)");
            g.addColorStop(1.00, "rgba(" + rimRGB + ", 0.00)");
            return g;
          });
          ctx.fillStyle = orbG;
          ctx.fill();

          // Inner blown-glass wall thickness refraction band (double-rim lens cue)
          ctx.strokeStyle = "rgba(" + rimRGB + ", 0.22)";
          ctx.lineWidth = 0.85;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(-54, vSign * 141);
          ctx.bezierCurveTo(-73, vSign * 121, -74, vSign * 80, -52, vSign * 56);
          ctx.stroke();

          // Round specular studio skylight highlight spot on upper-left quadrant of each sphere
          ctx.save();
          ctx.translate(-44, vSign * 128);
          ctx.rotate(vSign * -0.52);
          const spotG = self._getCachedGradient("go_s|" + rimRGB, function () {
            const g = ctx.createRadialGradient(0, 0, 1, 0, 0, 16);
            g.addColorStop(0.00, "rgba(255, 255, 255, 0.44)");
            g.addColorStop(0.48, "rgba(" + rimRGB + ", 0.15)");
            g.addColorStop(1.00, "rgba(" + rimRGB + ", 0.00)");
            return g;
          });
          ctx.fillStyle = spotG;
          ctx.beginPath();
          ctx.ellipse(0, 0, 16, 7.5, 0, 0, TWO_PI);
          ctx.fill();
          ctx.restore();

          // Opposite right-hemisphere spherical rim bounce + internal caustic counter-glow
          ctx.strokeStyle = "rgba(" + rimRGB + ", 0.30)";
          ctx.lineWidth = 1.05;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(64, vSign * 132);
          ctx.quadraticCurveTo(79, vSign * 96, 60, vSign * 58);
          ctx.stroke();

          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          const causticG = self._getCachedGradient("go_c|" + vSign + "|" + rimRGB, function () {
            const g = ctx.createRadialGradient(54, vSign * 78, 2, 54, vSign * 78, 22);
            g.addColorStop(0.00, "rgba(" + rimRGB + ", 0.16)");
            g.addColorStop(0.55, "rgba(" + rimRGB + ", 0.05)");
            g.addColorStop(1.00, "rgba(" + rimRGB + ", 0.00)");
            return g;
          });
          ctx.fillStyle = causticG;
          ctx.beginPath();
          ctx.arc(54, vSign * 78, 22, 0, TWO_PI);
          ctx.fill();
          ctx.restore();

          ctx.restore();
        });
      } else {
        // === CLASSIC & SLIM: Sleek Vertical Studio Strip-Light Reflections ===
        [-1, 1].forEach(function (vSign) {
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(-66 * sx, vSign * 148);
          ctx.quadraticCurveTo(-76 * sx, vSign * 116, -61 * sx, vSign * 78);
          ctx.lineTo(-55 * sx, vSign * 80);
          ctx.quadraticCurveTo(-68 * sx, vSign * 116, -60 * sx, vSign * 146);
          ctx.closePath();

          const stripG = ctx.createLinearGradient(-76 * sx, 0, -55 * sx, 0);
          if (skin === "nixie") {
            stripG.addColorStop(0, "rgba(255, 240, 214, 0.54)");
            stripG.addColorStop(0.35, "rgba(255, 196, 134, 0.20)");
            stripG.addColorStop(1, "rgba(255, 160, 80, 0)");
          } else if (skin === "astrolabe") {
            stripG.addColorStop(0, "rgba(255, 250, 236, 0.52)");
            stripG.addColorStop(0.35, "rgba(240, 220, 178, 0.16)");
            stripG.addColorStop(1, "rgba(240, 220, 178, 0)");
          } else {
            stripG.addColorStop(0, "rgba(255, 255, 255, 0.56)");
            stripG.addColorStop(0.35, "rgba(220, 236, 255, 0.18)");
            stripG.addColorStop(1, "rgba(220, 236, 255, 0)");
          }
          ctx.fillStyle = stripG;
          ctx.fill();

          ctx.strokeStyle =
            skin === "nixie"
              ? "rgba(255, 162, 82, 0.30)"
              : skin === "astrolabe"
                ? "rgba(246, 228, 186, 0.26)"
                : "rgba(224, 238, 255, 0.24)";
          ctx.lineWidth = 0.95;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(69 * sx, vSign * 138);
          ctx.quadraticCurveTo(75 * sx, vSign * 114, 64 * sx, vSign * 88);
          ctx.stroke();
          ctx.restore();
        });
      }

      // 5. Pinpoint Neck Caustics (hugged tightly to needle-tip waist)
      if (skin === "nixie") {
        drawInverseSquareBloom(ctx, -2.3, 0, 1.6, 5.0, 12, "255,243,209", "255,110,26", "143,29,0", 0.56 * nixieFlicker);
        drawInverseSquareBloom(ctx, 2.3, 0, 1.3, 4.0, 9, "255,243,209", "255,110,26", "143,29,0", 0.38 * nixieFlicker);
      } else {
        drawInverseSquareBloom(ctx, -2.3, 0, 1.5, 4.0, 9, "255,255,255", "242,232,208", "180,196,220", 0.46);
        drawInverseSquareBloom(ctx, 2.3, 0, 1.1, 3.0, 7, "255,255,255", "232,224,204", "170,186,210", 0.30);
      }

      // 6. Blown-Glass Thickened Waist Crescent Highlights (outer left/right of capillary neck)
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const crescentCol = skin === "cosmos"
        ? rgbStr(getCosmosPalette(this.opts.cosmosHue).bright, 0.68)
        : skin === "nixie"
          ? "rgba(255, 224, 174, 0.58)"
          : "rgba(246, 251, 255, 0.56)";
      [-1, 1].forEach(function (side) {
        ctx.strokeStyle = crescentCol;
        ctx.lineWidth = side < 0 ? 1.85 : 1.35;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(side * 5.6, -15);
        ctx.quadraticCurveTo(side * 2.8, 0, side * 5.6, 15);
        ctx.stroke();
      });
      ctx.restore();

      // 7. Subtle Asymmetric Diagonal Window-Light Overlay (breaks perfection, seals sand/liquid inside glass)
      ctx.save();
      this._traceGlassPath(ctx, this._getGeom().outerRight);
      ctx.clip();
      const diagG = this._getCachedGradient("g_diag", function () {
        const g = ctx.createLinearGradient(-86, -138, 86, 122);
        g.addColorStop(0.00, "rgba(255, 255, 255, 0)");
        g.addColorStop(0.36, "rgba(255, 255, 255, 0)");
        g.addColorStop(0.48, "rgba(244, 250, 255, 0.055)");
        g.addColorStop(0.56, "rgba(244, 250, 255, 0.025)");
        g.addColorStop(0.66, "rgba(255, 255, 255, 0)");
        g.addColorStop(1.00, "rgba(255, 255, 255, 0)");
        return g;
      });
      ctx.fillStyle = diagG;
      ctx.fillRect(-95, -195, 190, 390);
      ctx.restore();

      ctx.restore();
    }
  });
})(window);


/* === renderer-frames.js === */

/* ==========================================================================
   86400 — Skin Frames, Crowns, Pedestals & Clamps (All 7 Skins) (v13.2 Modular Split)
   Pure structural split — zero behavioral changes.
   ========================================================================== */
(function (global) {
  "use strict";

  const {
    SECONDS_PER_DAY,
    TWO_PI,
    DEG_TO_RAD,
    GEAR_MODULE,
    MAX_DUST,
    MAX_GLINTS,
    MAX_CREEP,
    MAX_IMPACT,
    MAX_DISSOLVE,
    clamp,
    lerp,
    lerpRgb,
    rgbStr,
    hslToRgb,
    getCosmosPalette,
    drawCrossLensFlare,
    easeMechanicalFlip,
    easeOutQuint,
    easeInOutSine,
    getMeshedAngle,
    drawInverseSquareBloom,
    FLOW_PALETTES,
    getFlowPalette,
    BG_SKIN_PALETTES,
    getBgPalette,
    resolveBackgroundId,
    createCausticsTile,
    createSlateNoiseTile,
    UNIT,
    evalCubic,
    buildSymmetricalGeometry,
    GEOMS,
    GEOM,
    createSandTexture,
    createWalnutTexture,
    createHexMeshTile,
    createBrushedMetalPattern,
    createMatteGrainTile,
    drawFiligreeGear
  } = global.__App86400RendererInternal;

  const HourglassRenderer = global.App86400Renderer.HourglassRenderer;

  Object.assign(HourglassRenderer.prototype, {
    _drawSkinFrame(ctx, skin, nixieFlicker, clampOpen) {
      ctx.save();
      const brushed = skin !== "plain" ? this._getBrushedPattern(ctx) : null;
      const matteGrain = skin !== "plain" ? this._getMatteGrainPattern(ctx) : null;
      const walnut = skin === "astrolabe" ? this._getWalnutPattern(ctx) : null;
      const clampShift = (clampOpen || 0) * 5.2;
      const gCur = this._getGeom();
      const mouthHalfW = gCur && gCur.outerRight && gCur.outerRight[0] ? gCur.outerRight[0].x : 54;

      const self = this;

      // Helper: Metallic / Obsidian horizontal studio gradient per skin (cached)
      const makeMetalGrad = function (w, kind) {
        return self._getCachedGradient("fm|" + kind + "|" + w.toFixed(1), function () {
          const g = ctx.createLinearGradient(-w, 0, w, 0);
        if (kind === "flow") {
          g.addColorStop(0.00, "#0e131c");
          g.addColorStop(0.16, "#455369");
          g.addColorStop(0.32, "#aebcd2");
          g.addColorStop(0.39, "#f3f8ff");
          g.addColorStop(0.50, "#66758c");
          g.addColorStop(0.76, "#19202d");
          g.addColorStop(0.90, "#414f64");
          g.addColorStop(1.00, "#0d121a");
        } else if (kind === "astrolabe") {
          g.addColorStop(0.00, "#140e05");
          g.addColorStop(0.16, "#5a421d");
          g.addColorStop(0.31, "#cfa964");
          g.addColorStop(0.38, "#fff4d6");
          g.addColorStop(0.49, "#96743a");
          g.addColorStop(0.75, "#1f1608");
          g.addColorStop(0.89, "#5e4621");
          g.addColorStop(1.00, "#120c04");
        } else if (kind === "mercury") {
          g.addColorStop(0.00, "#07090d");
          g.addColorStop(0.18, "#252b35");
          g.addColorStop(0.34, "#525c6d");
          g.addColorStop(0.41, "#828da0");
          g.addColorStop(0.54, "#2c323e");
          g.addColorStop(0.80, "#101319");
          g.addColorStop(1.00, "#06080b");
        } else if (kind === "aqua") {
          g.addColorStop(0.00, "#161f28");
          g.addColorStop(0.18, "#6a7e8f");
          g.addColorStop(0.34, "#d4e3ee");
          g.addColorStop(0.40, "#ffffff");
          g.addColorStop(0.52, "#8ca2b5");
          g.addColorStop(0.78, "#293440");
          g.addColorStop(0.92, "#66798a");
          g.addColorStop(1.00, "#121a22");
        } else if (kind === "obsidian") {
          // Pure deep obsidian/onyx body for COSMOS (no muddy translucent tint over brass)
          g.addColorStop(0.00, "#040509");
          g.addColorStop(0.18, "#101420");
          g.addColorStop(0.34, "#232a3d");
          g.addColorStop(0.41, "#323b54");
          g.addColorStop(0.55, "#121624");
          g.addColorStop(0.82, "#070910");
          g.addColorStop(1.00, "#030408");
        } else {
          // Nixie bakelite / dark gunmetal socket
          g.addColorStop(0.00, "#080709");
          g.addColorStop(0.20, "#241e1f");
          g.addColorStop(0.38, "#4d3f3c");
          g.addColorStop(0.45, "#69554e");
          g.addColorStop(0.72, "#191516");
          g.addColorStop(0.88, "#332927");
          g.addColorStop(1.00, "#070608");
        }
          return g;
        });
      };

      // Helper: 3-Face Vertical Machined Bevel Shading (Top chamfer light -> Side -> Bottom chamfer shadow)
      // Must be called while clipped to the plate path!
      const applyThreeFaceBevel = function (x, y, w, h, topHighlightA, botShadowA) {
        const tA = (topHighlightA !== undefined ? topHighlightA : 0.24).toFixed(3);
        const bA = (botShadowA !== undefined ? botShadowA : 0.48).toFixed(3);
        const buildBevel = function () {
          const g = ctx.createLinearGradient(0, y, 0, y + h);
          g.addColorStop(0.00, "rgba(255, 255, 255, " + tA + ")");
          g.addColorStop(0.16, "rgba(255, 255, 255, 0.04)");
          g.addColorStop(0.26, "rgba(0, 0, 0, 0)");
          g.addColorStop(0.76, "rgba(0, 0, 0, 0)");
          g.addColorStop(0.90, "rgba(0, 0, 0, " + (Number(bA) * 0.55).toFixed(3) + ")");
          g.addColorStop(1.00, "rgba(0, 0, 0, " + bA + ")");
          return g;
        };
        const bg = (clampOpen && clampOpen > 0.001)
          ? buildBevel()
          : self._getCachedGradient("fb|" + y.toFixed(1) + "|" + h.toFixed(1) + "|" + tA + "|" + bA, buildBevel);
        ctx.fillStyle = bg;
        ctx.fillRect(x, y, w, h);
      };

      // Shared 3D Shallow-Perspective Disc Helpers (zero shadowBlur, cached gradients)
      const traceDiscBodyPath = function (topY, rx, h, ry) {
        ctx.beginPath();
        ctx.ellipse(0, topY, rx, ry, 0, Math.PI, TWO_PI);
        ctx.lineTo(rx, topY + h);
        ctx.ellipse(0, topY + h, rx, ry, 0, 0, Math.PI);
        ctx.closePath();
      };

      const traceFrustumBodyPath = function (topY, topRx, topRy, botY, botRx, botRy) {
        ctx.beginPath();
        ctx.ellipse(0, topY, topRx, topRy, 0, Math.PI, TWO_PI);
        ctx.lineTo(botRx, botY);
        ctx.ellipse(0, botY, botRx, botRy, 0, 0, Math.PI);
        ctx.closePath();
      };

      const makeFadeRimGrad = function (rx, key, cEdge, cMid, cPeak) {
        return self._getCachedGradient("frim|" + key + "|" + rx.toFixed(1), function () {
          const g = ctx.createLinearGradient(-rx, 0, rx, 0);
          g.addColorStop(0.00, cEdge);
          g.addColorStop(0.18, cMid);
          g.addColorStop(0.36, cPeak);
          g.addColorStop(0.56, cMid);
          g.addColorStop(0.84, cMid);
          g.addColorStop(1.00, cEdge);
          return g;
        });
      };

      const drawFrontArc = function (y, rx, ry, strokeStyle, lineWidth, padRad) {
        const pad = padRad !== undefined ? padRad : 0.05 * Math.PI;
        ctx.strokeStyle = strokeStyle;
        ctx.lineWidth = lineWidth;
        ctx.beginPath();
        ctx.ellipse(0, y, rx, ry, 0, pad, Math.PI - pad);
        ctx.stroke();
      };

      const drawGroundShadow = function (y, rx, ry, maxAlpha) {
        const a = maxAlpha !== undefined ? maxAlpha : 0.62;
        ctx.save();
        ctx.translate(0, y);
        ctx.scale(1, ry / Math.max(1, rx));
        const sg = self._getCachedGradient("fgnd|" + rx.toFixed(1) + "|" + a.toFixed(2), function () {
          const g = ctx.createRadialGradient(0, 0, rx * 0.12, 0, 0, rx);
          g.addColorStop(0.00, "rgba(0, 0, 0, " + a.toFixed(3) + ")");
          g.addColorStop(0.62, "rgba(0, 0, 0, " + (a * 0.55).toFixed(3) + ")");
          g.addColorStop(1.00, "rgba(0, 0, 0, 0)");
          return g;
        });
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, TWO_PI);
        ctx.fill();
        ctx.restore();
      };

      // ------------------------------------------------------------------
      // 1) PLAIN (Free Baseline: Minimalist Symmetrical Single Plate)
      // ------------------------------------------------------------------
      if (skin === "plain") {
        [-1, 1].forEach(function (vSign) {
          const yOuter = vSign * UNIT.capOuterY;
          const yInner = vSign * UNIT.capInnerY;
          const topY = Math.min(yOuter, yInner);
          const h = Math.abs(yOuter - yInner);
          const capW = UNIT.capOuterX;

          ctx.fillStyle = "#1e2128";
          ctx.beginPath();
          ctx.roundRect(-capW, topY, capW * 2, h, 4.5);
          ctx.fill();
          ctx.strokeStyle = "rgba(200, 206, 216, 0.42)";
          ctx.lineWidth = 1.0;
          ctx.stroke();

          const yMid = (yOuter + yInner) / 2;
          ctx.strokeStyle = "rgba(0, 0, 0, 0.72)";
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(-capW + 10, yMid);
          ctx.lineTo(capW - 10, yMid);
          ctx.stroke();
        });

        [-1, 1].forEach(function (hSign) {
          const px = hSign * UNIT.pillarX;
          ctx.strokeStyle = "rgba(200, 206, 216, 0.42)";
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(px, -UNIT.capInnerY);
          ctx.lineTo(px, UNIT.capInnerY);
          ctx.stroke();
        });
        ctx.restore();
        return;
      }

      // ------------------------------------------------------------------
      // 2) Side Pillars (for FLOW, ASTROLABE, MERCURY, AQUA, COSMOS)
      // ------------------------------------------------------------------
      if (skin !== "nixie") {
        const topAnchorY = skin === "mercury" ? -(UNIT.capInnerY + 2) : -UNIT.capInnerY;
        const botAnchorY = UNIT.capInnerY;
        [-1, 1].forEach(function (hSign) {
          const px = hSign * UNIT.pillarX;
          const halfW = skin === "mercury" ? 2.1 : skin === "aqua" ? 2.0 : 2.6;
          const pg = ctx.createLinearGradient(px - halfW, 0, px + halfW, 0);

          if (skin === "flow") {
            pg.addColorStop(0.0, "#141a24");
            pg.addColorStop(0.32, "#f0f6ff");
            pg.addColorStop(0.62, "#6c7b92");
            pg.addColorStop(0.86, "#1b2230");
            pg.addColorStop(1.0, "#3b475c");
          } else if (skin === "mercury") {
            pg.addColorStop(0.0, "#0b0d12");
            pg.addColorStop(0.34, "#7a8699");
            pg.addColorStop(0.64, "#2c323e");
            pg.addColorStop(0.88, "#101319");
            pg.addColorStop(1.0, "#242934");
          } else if (skin === "aqua") {
            pg.addColorStop(0.0, "#1c2630");
            pg.addColorStop(0.32, "#ffffff");
            pg.addColorStop(0.62, "#92a8ba");
            pg.addColorStop(0.86, "#2c3844");
            pg.addColorStop(1.0, "#6c8092");
          } else if (skin === "cosmos") {
            // Obsidian-dark shaft with crisp antique-gold rim highlight
            pg.addColorStop(0.0, "#090704");
            pg.addColorStop(0.28, "#8c6b32");
            pg.addColorStop(0.42, "#ffecc2");
            pg.addColorStop(0.65, "#423015");
            pg.addColorStop(0.90, "#140e06");
            pg.addColorStop(1.0, "#3a2a12");
          } else {
            pg.addColorStop(0.0, "#1a1206");
            pg.addColorStop(0.32, "#fff3d2");
            pg.addColorStop(0.62, "#9a783c");
            pg.addColorStop(0.86, "#221809");
            pg.addColorStop(1.0, "#5c4520");
          }

          ctx.fillStyle = pg;
          ctx.fillRect(px - halfW, topAnchorY, halfW * 2, botAnchorY - topAnchorY);

          // Machined collars at top & bottom junctions + recessed cast shadows
          [-1, 1].forEach(function (vSign) {
            const cy = vSign < 0 ? topAnchorY + 5.5 : botAnchorY - 6.5;
            const colH = vSign > 0 ? 8.4 : 6.2;
            const colW = vSign > 0 ? 5.6 : 4.6;

            // Deep cast contact shadow where collar seats into crown/pedestal
            const seatShadowY = vSign < 0 ? topAnchorY + 0.8 : botAnchorY - 1.2;
            ctx.strokeStyle = "rgba(0, 0, 0, 0.86)";
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(px - colW - 2.2, seatShadowY);
            ctx.lineTo(px + colW + 2.2, seatShadowY);
            ctx.stroke();

            ctx.save();
            ctx.beginPath();
            ctx.roundRect(px - colW, cy - colH / 2, colW * 2, colH, 1.8);
            ctx.fillStyle = pg;
            ctx.fill();
            ctx.clip();
            applyThreeFaceBevel(px - colW, cy - colH / 2, colW * 2, colH, 0.28, 0.50);
            ctx.restore();

            ctx.strokeStyle =
              skin === "astrolabe" || skin === "cosmos"
                ? "rgba(255, 240, 204, 0.64)"
                : "rgba(236, 244, 255, 0.54)";
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.roundRect(px - colW, cy - colH / 2, colW * 2, colH, 1.8);
            ctx.stroke();

            // AO crease where shaft enters collar
            const aoY = vSign < 0 ? cy + colH / 2 + 0.7 : cy - colH / 2 - 0.7;
            ctx.strokeStyle = "rgba(0, 0, 0, 0.82)";
            ctx.lineWidth = 1.15;
            ctx.beginPath();
            ctx.moveTo(px - colW + 0.5, aoY);
            ctx.lineTo(px + colW - 0.5, aoY);
            ctx.stroke();
          });

          // Mid-pillar pivot jewel (Astrolabe & Flow)
          if (skin === "astrolabe") {
            ctx.fillStyle = "#080604";
            ctx.beginPath();
            ctx.arc(px, 0, 5.4, 0, TWO_PI);
            ctx.fill();
            ctx.strokeStyle = "rgba(255, 240, 204, 0.86)";
            ctx.lineWidth = 1.1;
            ctx.stroke();
            ctx.fillStyle = "#f3dfae";
            ctx.beginPath();
            ctx.arc(px, 0, 1.7, 0, TWO_PI);
            ctx.fill();
          } else if (skin === "flow") {
            ctx.fillStyle = "#0e131c";
            ctx.beginPath();
            ctx.arc(px, 0, 3.6, 0, TWO_PI);
            ctx.fill();
            ctx.strokeStyle = "rgba(216, 190, 138, 0.68)";
            ctx.lineWidth = 0.9;
            ctx.stroke();
          }
        });
      }

      // ------------------------------------------------------------------
      // 3) Precision Form-Fitted Glass Seat Clamps (Auto-tracks CLASSIC/DIAMOND/ORB/SLIM mouth width)
      // ------------------------------------------------------------------
      if (skin !== "nixie") {
        const seatHalfW = clamp(mouthHalfW + 8, 46, 64);
        const seatKind = skin === "cosmos" ? "astrolabe" : skin;
        const seatGrad = makeMetalGrad(seatHalfW + 4, seatKind);
        const seatRim =
          skin === "astrolabe" || skin === "cosmos"
            ? "rgba(246, 222, 168, 0.68)"
            : skin === "aqua"
              ? "rgba(210, 238, 250, 0.64)"
              : "rgba(222, 234, 250, 0.54)";
        const seatBright =
          skin === "astrolabe" || skin === "cosmos"
            ? "rgba(255, 246, 218, 0.80)"
            : "rgba(244, 250, 255, 0.74)";

        [-1, 1].forEach(function (vSign) {
          const yInner = vSign * UNIT.capInnerY;
          const clampH = 6.2;
          const seatY = vSign < 0 ? yInner - clampShift : yInner - clampH + clampShift;

          // Deep biting AO shadow where glass rim seats inside metal clamp
          const biteY = vSign < 0 ? seatY + clampH + 0.4 : seatY - 0.4;
          ctx.save();
          ctx.strokeStyle = "rgba(0, 0, 0, " + (0.82 * (1 - (clampOpen || 0) * 0.75)).toFixed(3) + ")";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-(mouthHalfW - 1), biteY);
          ctx.lineTo(mouthHalfW - 1, biteY);
          ctx.stroke();

          // Main 3-face beveled clamp collar
          ctx.beginPath();
          ctx.roundRect(-seatHalfW, seatY, seatHalfW * 2, clampH, 2.2);
          ctx.fillStyle = seatGrad;
          ctx.fill();
          ctx.save();
          ctx.clip();
          applyThreeFaceBevel(-seatHalfW, seatY, seatHalfW * 2, clampH, 0.28, 0.52);
          ctx.restore();

          ctx.strokeStyle = seatRim;
          ctx.lineWidth = 0.85;
          ctx.stroke();

          // Precision machined end-knurl / fastener ticks near clamp edges
          const tickX = seatHalfW - 5.5;
          ctx.strokeStyle = "rgba(0, 0, 0, 0.65)";
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(-tickX, seatY + 1.2);
          ctx.lineTo(-tickX, seatY + clampH - 1.2);
          ctx.moveTo(tickX, seatY + 1.2);
          ctx.lineTo(tickX, seatY + clampH - 1.2);
          ctx.stroke();

          // Crisp optical contact glint along inner glass-seating lip
          const leakY = vSign < 0 ? seatY + clampH : seatY;
          ctx.strokeStyle = seatBright;
          ctx.globalAlpha = 0.50 * (1 - (clampOpen || 0) * 0.65);
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.moveTo(-(mouthHalfW - 3), leakY);
          ctx.lineTo(mouthHalfW - 3, leakY);
          ctx.stroke();
          ctx.restore();
        });
      }

      // ------------------------------------------------------------------
      // 4) Skin-Specific Asymmetric Architectural Crown (Top) & Pedestal (Bottom)
      //    All plates feature 3-Face Vertical Bevel Shading + Underside Reflection
      // ------------------------------------------------------------------

      // === FLOW: 3D Shallow-Perspective Brushed Titanium Discs x Champagne-Gold Inlay ===
      if (skin === "flow") {
        const tiRimTop = makeFadeRimGrad(108, "flow_ti_top2", "rgba(154,178,210,0.34)", "rgba(216,230,248,0.62)", "rgba(255,255,255,0.94)");
        const tiRimSub = makeFadeRimGrad(116, "flow_ti_sub2", "rgba(136,160,192,0.30)", "rgba(196,214,238,0.52)", "rgba(248,252,255,0.82)");
        const champInlay = makeFadeRimGrad(108, "flow_champ_inlay2", "rgba(180,150,96,0.32)", "rgba(224,198,148,0.72)", "rgba(255,244,218,0.94)");

        // ----------------------------------------------------------------
        // TOP CROWN: Slim 3D Brushed Titanium Disc + Champagne-Gold Groove
        // ----------------------------------------------------------------
        const topRx = 106;
        const topRy = 5.2;
        const topH = 11.0;
        const topY = -UNIT.capInnerY - topH - 1.5;

        ctx.save();
        traceDiscBodyPath(topY, topRx, topH, topRy);
        ctx.fillStyle = makeMetalGrad(topRx, "flow");
        ctx.fill();
        ctx.clip();
        if (brushed) {
          ctx.fillStyle = brushed;
          ctx.fillRect(-topRx, topY - topRy, topRx * 2, topH + topRy * 2);
        }
        applyThreeFaceBevel(-topRx, topY - topRy, topRx * 2, topH + topRy * 2, 0.28, 0.52);
        // Curved recessed champagne-gold inlay groove
        drawFrontArc(topY + topH * 0.52 - 0.85, topRx - 0.5, topRy * 0.96, "rgba(0, 0, 0, 0.72)", 1.0, 0.04 * Math.PI);
        drawFrontArc(topY + topH * 0.52, topRx - 0.5, topRy * 0.96, champInlay, 0.95, 0.05 * Math.PI);
        ctx.restore();

        // Top brushed titanium deck ellipse
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(0, topY, topRx, topRy, 0, 0, TWO_PI);
        const topDeckGrad = self._getCachedGradient("flow_topdeck|" + topRx, function () {
          const g = ctx.createLinearGradient(-topRx * 0.72, topY - topRy, topRx * 0.72, topY + topRy);
          g.addColorStop(0.00, "#141b26");
          g.addColorStop(0.32, "#62738c");
          g.addColorStop(0.46, "#9fb2cc");
          g.addColorStop(0.76, "#252f40");
          g.addColorStop(1.00, "#111722");
          return g;
        });
        ctx.fillStyle = topDeckGrad;
        ctx.fill();
        ctx.restore();

        // Directional chamfered titanium rim highlight (no full-perimeter outline)
        drawFrontArc(topY, topRx - 0.3, topRy - 0.15, tiRimTop, 1.05, 0.04 * Math.PI);
        ctx.strokeStyle = "rgba(216, 230, 248, 0.18)";
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.ellipse(0, topY, topRx - 0.4, topRy - 0.15, 0, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();

        // Horizontal bottom rim arc only (no vertical side lines)
        drawFrontArc(topY + topH, topRx - 0.2, topRy - 0.1, "rgba(148, 172, 204, 0.24)", 0.8, 0.03 * Math.PI);

        // Subtle warm ivory sand bounce under crown front lip
        drawFrontArc(topY + topH, topRx * 0.74, topRy * 0.82, "rgba(232, 214, 180, 0.28)", 0.85, 0.16 * Math.PI);

        // ----------------------------------------------------------------
        // BOTTOM PEDESTAL: Ground AO + 2-Tier Brushed Titanium Discs
        // ----------------------------------------------------------------
        const b1Rx = 108;
        const b1Ry = 5.2;
        const b1H = 10.5;
        const b1Y = UNIT.capInnerY + 1.0;

        const b2Rx = 116;
        const b2Ry = 5.6;
        const b2H = 9.5;
        const b2Y = b1Y + b1H + 1.8;

        // Ground contact AO shadow beneath lower titanium plinth
        drawGroundShadow(b2Y + b2H + b2Ry * 0.45, b2Rx + 13, b2Ry + 4.2, 0.62);

        // Tier 2 (Lower wider titanium disc)
        ctx.save();
        traceDiscBodyPath(b2Y, b2Rx, b2H, b2Ry);
        ctx.fillStyle = makeMetalGrad(b2Rx, "flow");
        ctx.fill();
        ctx.clip();
        if (brushed) {
          ctx.fillStyle = brushed;
          ctx.fillRect(-b2Rx, b2Y - b2Ry, b2Rx * 2, b2H + b2Ry * 2);
        }
        applyThreeFaceBevel(-b2Rx, b2Y - b2Ry, b2Rx * 2, b2H + b2Ry * 2, 0.20, 0.60);
        if (matteGrain) {
          ctx.globalAlpha = 0.34;
          ctx.fillStyle = matteGrain;
          ctx.fillRect(-b2Rx, b2Y - b2Ry, b2Rx * 2, b2H + b2Ry * 2);
          ctx.globalAlpha = 1;
        }
        ctx.restore();

        // Tier 2 top ledge surface + shadow cast by Tier 1
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(0, b2Y, b2Rx, b2Ry, 0, 0, TWO_PI);
        const b2DeckGrad = self._getCachedGradient("flow_b2deck|" + b2Rx, function () {
          const g = ctx.createLinearGradient(-b2Rx, b2Y, b2Rx, b2Y);
          g.addColorStop(0.00, "#121822");
          g.addColorStop(0.36, "#5a6b84");
          g.addColorStop(0.68, "#222b3b");
          g.addColorStop(1.00, "#0f141d");
          return g;
        });
        ctx.fillStyle = b2DeckGrad;
        ctx.fill();
        ctx.restore();

        drawFrontArc(b2Y, b2Rx - 0.3, b2Ry - 0.15, tiRimSub, 0.95, 0.02 * Math.PI);
        drawFrontArc(b2Y + b2H, b2Rx - 0.2, b2Ry - 0.1, "rgba(136, 158, 188, 0.22)", 0.85, 0.02 * Math.PI);

        // Deep AO cast shadow on Tier 2 directly beneath Tier 1
        drawFrontArc(b2Y + 1.0, b1Rx + 1.5, b1Ry + 0.6, "rgba(0, 0, 0, 0.82)", 2.1, 0.02 * Math.PI);

        // Tier 1 (Upper brushed titanium pedestal disc)
        ctx.save();
        traceDiscBodyPath(b1Y, b1Rx, b1H, b1Ry);
        ctx.fillStyle = makeMetalGrad(b1Rx, "flow");
        ctx.fill();
        ctx.clip();
        if (brushed) {
          ctx.fillStyle = brushed;
          ctx.fillRect(-b1Rx, b1Y - b1Ry, b1Rx * 2, b1H + b1Ry * 2);
        }
        applyThreeFaceBevel(-b1Rx, b1Y - b1Ry, b1Rx * 2, b1H + b1Ry * 2, 0.28, 0.52);
        if (matteGrain) {
          ctx.globalAlpha = 0.32;
          ctx.fillStyle = matteGrain;
          ctx.fillRect(-b1Rx, b1Y - b1Ry, b1Rx * 2, b1H + b1Ry * 2);
          ctx.globalAlpha = 1;
        }
        // Champagne-gold inlay groove separating Tier 1 & Tier 2
        drawFrontArc(b1Y + b1H - 1.7, b1Rx - 0.3, b1Ry * 0.98, "rgba(0, 0, 0, 0.82)", 1.0, 0.02 * Math.PI);
        drawFrontArc(b1Y + b1H - 0.6, b1Rx - 0.2, b1Ry * 0.98, champInlay, 1.45, 0.03 * Math.PI);

        // 2 Precision machined titanium hex pins on curved front face
        [-84, 84].forEach(function (nx) {
          const normX = nx / b1Rx;
          const curveY = Math.sqrt(Math.max(0, 1 - normX * normX)) * b1Ry;
          const ny = b1Y + b1H * 0.45 + curveY;
          const pinRx = 2.6 * Math.sqrt(Math.max(0.3, 1 - normX * normX * 0.72));
          const pinRy = 1.9;
          const pg = ctx.createLinearGradient(nx - pinRx, ny - pinRy, nx + pinRx, ny + pinRy);
          pg.addColorStop(0.0, "#f2f7ff");
          pg.addColorStop(0.45, "#94a6be");
          pg.addColorStop(1.0, "#232c3b");
          ctx.fillStyle = pg;
          ctx.beginPath();
          ctx.ellipse(nx, ny, pinRx, pinRy, 0, 0, TWO_PI);
          ctx.fill();
          ctx.strokeStyle = "rgba(0, 0, 0, 0.72)";
          ctx.lineWidth = 0.65;
          ctx.stroke();
        });
        ctx.restore();

        // Tier 1 Top Deck (Brushed titanium deck + warm ivory sand bounce + glass/pillar contact AO)
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(0, b1Y, b1Rx, b1Ry, 0, 0, TWO_PI);
        const b1DeckGrad = self._getCachedGradient("flow_b1deck|" + b1Rx, function () {
          const g = ctx.createLinearGradient(-b1Rx * 0.74, b1Y - b1Ry, b1Rx * 0.74, b1Y + b1Ry);
          g.addColorStop(0.00, "#151c27");
          g.addColorStop(0.32, "#6a7c96");
          g.addColorStop(0.48, "#adc0d9");
          g.addColorStop(0.76, "#273142");
          g.addColorStop(1.00, "#111722");
          return g;
        });
        ctx.fillStyle = b1DeckGrad;
        ctx.fill();
        ctx.clip();

        // Subtle warm ivory sand reflection on titanium deck
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const sandBounce = ctx.createRadialGradient(0, b1Y, 3, 0, b1Y, b1Rx * 0.76);
        sandBounce.addColorStop(0.00, "rgba(243, 231, 204, 0.24)");
        sandBounce.addColorStop(0.55, "rgba(216, 190, 138, 0.10)");
        sandBounce.addColorStop(1.00, "rgba(216, 190, 138, 0)");
        ctx.fillStyle = sandBounce;
        ctx.fillRect(-b1Rx, b1Y - b1Ry, b1Rx * 2, b1Ry * 2);
        ctx.restore();

        // Contact AO beneath glass clamp & side pillars
        ctx.fillStyle = "rgba(0, 0, 0, 0.48)";
        ctx.beginPath();
        ctx.ellipse(0, b1Y - 0.2, clamp(mouthHalfW + 8, 46, 64), b1Ry * 0.56, 0, 0, TWO_PI);
        ctx.fill();
        [-1, 1].forEach(function (hSign) {
          ctx.beginPath();
          ctx.ellipse(hSign * UNIT.pillarX, b1Y - 0.2, 7.2, 2.5, 0, 0, TWO_PI);
          ctx.fill();
        });
        ctx.restore();

        // Directional chamfered titanium highlight along Tier 1 front rim
        drawFrontArc(b1Y, b1Rx - 0.3, b1Ry - 0.15, tiRimTop, 1.05, 0.04 * Math.PI);
      }

      // === ASTROLABE: 3D Brass Arched Crown & Finial (Top) / Lathe-Turned Walnut & Brass Molding Discs (Bottom) ===
      else if (skin === "astrolabe") {
        const brassRimTop = makeFadeRimGrad(110, "astro_brass_top", "rgba(176,136,68,0.34)", "rgba(226,190,118,0.66)", "rgba(255,248,220,0.96)");
        const brassRimSub = makeFadeRimGrad(118, "astro_brass_sub", "rgba(156,118,56,0.30)", "rgba(210,172,102,0.54)", "rgba(255,240,204,0.84)");

        // ----------------------------------------------------------------
        // TOP CROWN: 3D Brass Rim Base + Gently Domed Brass Arch + Stepped Finial
        // ----------------------------------------------------------------
        const topRx = 108;
        const topRy = 5.2;
        const baseH = 7.5;
        const topY = -UNIT.capInnerY - baseH - 1.5;

        // 1) Domed upper arch rising cleanly behind the brass collar disc
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(-topRx + 4, topY);
        ctx.quadraticCurveTo(0, topY - 17.5, topRx - 4, topY);
        ctx.ellipse(0, topY, topRx - 4, topRy * 0.92, 0, 0, Math.PI);
        ctx.closePath();
        ctx.fillStyle = makeMetalGrad(topRx, "astrolabe");
        ctx.fill();
        ctx.clip();
        if (brushed) {
          ctx.fillStyle = brushed;
          ctx.fillRect(-topRx, topY - 19, topRx * 2, 26);
        }
        applyThreeFaceBevel(-topRx, topY - 18, topRx * 2, 22, 0.28, 0.44);
        ctx.restore();

        // Subtle directional arch highlight (faded at edges)
        ctx.strokeStyle = brassRimTop;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(-topRx + 6, topY - 0.5);
        ctx.quadraticCurveTo(0, topY - 17.5, topRx - 6, topY - 0.5);
        ctx.stroke();

        // 2) 3D Brass Rim Disc supporting the arch
        ctx.save();
        traceDiscBodyPath(topY, topRx, baseH, topRy);
        ctx.fillStyle = makeMetalGrad(topRx, "astrolabe");
        ctx.fill();
        ctx.clip();
        if (brushed) {
          ctx.fillStyle = brushed;
          ctx.fillRect(-topRx, topY - topRy, topRx * 2, baseH + topRy * 2);
        }
        applyThreeFaceBevel(-topRx, topY - topRy, topRx * 2, baseH + topRy * 2, 0.28, 0.52);
        ctx.restore();

        drawFrontArc(topY + baseH, topRx - 0.2, topRy - 0.1, "rgba(186, 146, 76, 0.24)", 0.8, 0.03 * Math.PI);

        drawFrontArc(topY, topRx - 0.3, topRy - 0.15, brassRimTop, 1.0, 0.03 * Math.PI);
        drawFrontArc(topY + baseH, topRx * 0.76, topRy * 0.84, "rgba(255, 232, 174, 0.30)", 0.85, 0.14 * Math.PI);

        // 3) Stepped Brass Finial (neck collar + turned sphere + specular pinpoint)
        const apexY = topY - 9.0;
        const neckG = ctx.createLinearGradient(-5.5, 0, 5.5, 0);
        neckG.addColorStop(0.0, "#1c1205");
        neckG.addColorStop(0.35, "#fff2cf");
        neckG.addColorStop(0.70, "#8c6930");
        neckG.addColorStop(1.0, "#241708");
        ctx.fillStyle = neckG;
        ctx.beginPath();
        ctx.roundRect(-5.0, apexY - 2.2, 10.0, 2.8, 1.2);
        ctx.fill();

        const finG = ctx.createRadialGradient(-1.3, apexY - 6.8, 0.4, 0, apexY - 5.6, 4.4);
        finG.addColorStop(0.00, "#fffdf4");
        finG.addColorStop(0.32, "#e8c47a");
        finG.addColorStop(0.75, "#7c5b25");
        finG.addColorStop(1.00, "#1e1406");
        ctx.fillStyle = finG;
        ctx.beginPath();
        ctx.arc(0, apexY - 5.6, 3.9, 0, TWO_PI);
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 244, 214, 0.42)";
        ctx.lineWidth = 0.6;
        ctx.stroke();

        // ----------------------------------------------------------------
        // BOTTOM PEDESTAL: Ground AO + Stepped Brass Base + Lathe-Turned Walnut Cylinder
        // ----------------------------------------------------------------
        const b1Rx = 110;
        const b1Ry = 5.2;
        const b1H = 14.0;
        const b1Y = UNIT.capInnerY + 1.0;

        const b2Rx = 118;
        const b2Ry = 5.6;
        const b2H = 9.0;
        const b2Y = b1Y + b1H + 1.8;

        // Ground contact AO shadow
        drawGroundShadow(b2Y + b2H + b2Ry * 0.45, b2Rx + 14, b2Ry + 4.4, 0.64);

        // Tier 2: Lower stepped brass molding disc
        ctx.save();
        traceDiscBodyPath(b2Y, b2Rx, b2H, b2Ry);
        ctx.fillStyle = makeMetalGrad(b2Rx, "astrolabe");
        ctx.fill();
        ctx.clip();
        if (brushed) {
          ctx.fillStyle = brushed;
          ctx.fillRect(-b2Rx, b2Y - b2Ry, b2Rx * 2, b2H + b2Ry * 2);
        }
        applyThreeFaceBevel(-b2Rx, b2Y - b2Ry, b2Rx * 2, b2H + b2Ry * 2, 0.22, 0.62);
        if (matteGrain) {
          ctx.globalAlpha = 0.30;
          ctx.fillStyle = matteGrain;
          ctx.fillRect(-b2Rx, b2Y - b2Ry, b2Rx * 2, b2H + b2Ry * 2);
          ctx.globalAlpha = 1;
        }
        ctx.restore();

        // Tier 2 top ledge surface
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(0, b2Y, b2Rx, b2Ry, 0, 0, TWO_PI);
        const b2DeckGrad = self._getCachedGradient("astro_b2deck|" + b2Rx, function () {
          const g = ctx.createLinearGradient(-b2Rx, b2Y, b2Rx, b2Y);
          g.addColorStop(0.00, "#1c1306");
          g.addColorStop(0.36, "#9c783b");
          g.addColorStop(0.68, "#3a2910");
          g.addColorStop(1.00, "#160f05");
          return g;
        });
        ctx.fillStyle = b2DeckGrad;
        ctx.fill();
        ctx.restore();


        drawFrontArc(b2Y, b2Rx - 0.3, b2Ry - 0.15, brassRimSub, 0.95, 0.02 * Math.PI);
        drawFrontArc(b2Y + b2H, b2Rx - 0.2, b2Ry - 0.1, "rgba(176, 138, 72, 0.22)", 0.85, 0.02 * Math.PI);

        // Cast AO shadow on Tier 2 directly beneath Tier 1
        drawFrontArc(b2Y + 1.0, b1Rx + 1.5, b1Ry + 0.6, "rgba(0, 0, 0, 0.86)", 2.2, 0.02 * Math.PI);

        // Tier 1: Brass frame + curved lathe-turned walnut cylinder inlay
        ctx.save();
        traceDiscBodyPath(b1Y, b1Rx, b1H, b1Ry);
        ctx.fillStyle = makeMetalGrad(b1Rx, "astrolabe");
        ctx.fill();
        ctx.clip();
        applyThreeFaceBevel(-b1Rx, b1Y - b1Ry, b1Rx * 2, b1H + b1Ry * 2, 0.28, 0.52);

        // Curved walnut wood band wrapping around the cylindrical side (leaves top & bottom brass molding rims)
        if (walnut) {
          const wTopY = b1Y + 2.6;
          const wH = b1H - 5.2;
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(0, wTopY, b1Rx + 1, b1Ry, 0, 0, Math.PI);
          ctx.lineTo(-b1Rx - 1, wTopY + wH);
          ctx.ellipse(0, wTopY + wH, b1Rx + 1, b1Ry, 0, Math.PI, 0, true);
          ctx.closePath();
          ctx.fillStyle = walnut;
          ctx.fill();
          ctx.clip();

          // Cylindrical satin-varnish shading on turned walnut (dark edges, warm specular sheen at ~36%)
          const walCylG = self._getCachedGradient("astro_walcyl|" + b1Rx, function () {
            const g = ctx.createLinearGradient(-b1Rx, 0, b1Rx, 0);
            g.addColorStop(0.00, "rgba(8, 4, 2, 0.78)");
            g.addColorStop(0.18, "rgba(18, 10, 4, 0.34)");
            g.addColorStop(0.36, "rgba(255, 224, 178, 0.22)");
            g.addColorStop(0.54, "rgba(20, 10, 4, 0.22)");
            g.addColorStop(0.84, "rgba(10, 5, 2, 0.56)");
            g.addColorStop(1.00, "rgba(6, 3, 1, 0.84)");
            return g;
          });
          ctx.fillStyle = walCylG;
          ctx.fillRect(-b1Rx, wTopY - b1Ry, b1Rx * 2, wH + b1Ry * 2);
          ctx.restore();

          // Recessed shadow creases where walnut seats into upper & lower brass moldings
          drawFrontArc(wTopY, b1Rx, b1Ry, "rgba(0, 0, 0, 0.84)", 1.15, 0.01 * Math.PI);
          drawFrontArc(wTopY + wH, b1Rx, b1Ry, "rgba(0, 0, 0, 0.78)", 1.05, 0.01 * Math.PI);
          drawFrontArc(wTopY + wH + 0.9, b1Rx - 0.3, b1Ry * 0.99, brassRimTop, 0.9, 0.03 * Math.PI);
        }

        // 4 Perspective-aligned micro brass rivets seated on curved walnut band
        [-84, -48, 48, 84].forEach(function (rx) {
          const normX = rx / b1Rx;
          const curveY = Math.sqrt(Math.max(0, 1 - normX * normX)) * b1Ry;
          const ry = b1Y + b1H * 0.50 + curveY;
          const rW = 1.95 * Math.sqrt(Math.max(0.3, 1 - normX * normX * 0.7));
          ctx.fillStyle = "#f4dc9e";
          ctx.beginPath();
          ctx.ellipse(rx, ry, rW, 1.75, 0, 0, TWO_PI);
          ctx.fill();
          ctx.strokeStyle = "rgba(24, 14, 4, 0.86)";
          ctx.lineWidth = 0.65;
          ctx.stroke();
        });
        ctx.restore();

        // Tier 1 Top Deck (Polished brass deck + warm golden sand bounce + glass/pillar contact AO)
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(0, b1Y, b1Rx, b1Ry, 0, 0, TWO_PI);
        const b1DeckGrad = self._getCachedGradient("astro_b1deck|" + b1Rx, function () {
          const g = ctx.createLinearGradient(-b1Rx * 0.74, b1Y - b1Ry, b1Rx * 0.74, b1Y + b1Ry);
          g.addColorStop(0.00, "#1c1306");
          g.addColorStop(0.32, "#a88342");
          g.addColorStop(0.48, "#e6c47a");
          g.addColorStop(0.76, "#423013");
          g.addColorStop(1.00, "#171005");
          return g;
        });
        ctx.fillStyle = b1DeckGrad;
        ctx.fill();
        ctx.clip();

        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const goldBounce = ctx.createRadialGradient(0, b1Y, 3, 0, b1Y, b1Rx * 0.78);
        goldBounce.addColorStop(0.00, "rgba(255, 240, 198, 0.30)");
        goldBounce.addColorStop(0.55, "rgba(218, 174, 96, 0.14)");
        goldBounce.addColorStop(1.00, "rgba(218, 174, 96, 0)");
        ctx.fillStyle = goldBounce;
        ctx.fillRect(-b1Rx, b1Y - b1Ry, b1Rx * 2, b1Ry * 2);
        ctx.restore();

        // Contact AO beneath glass clamp & side pillars
        ctx.fillStyle = "rgba(0, 0, 0, 0.50)";
        ctx.beginPath();
        ctx.ellipse(0, b1Y - 0.2, clamp(mouthHalfW + 8, 46, 64), b1Ry * 0.56, 0, 0, TWO_PI);
        ctx.fill();
        [-1, 1].forEach(function (hSign) {
          ctx.beginPath();
          ctx.ellipse(hSign * UNIT.pillarX, b1Y - 0.2, 7.4, 2.5, 0, 0, TWO_PI);
          ctx.fill();
        });
        ctx.restore();

        drawFrontArc(b1Y, b1Rx - 0.3, b1Ry - 0.15, brassRimTop, 1.05, 0.03 * Math.PI);
      }

      // === NIXIE: 3D Blown Glass Vacuum Dome (Top) / 3D Cylindrical Bakelite Socket + Circular Brass Pins (Bottom) ===
      else if (skin === "nixie") {
        const amberRimTop = makeFadeRimGrad(110, "nixie_amber_top", "rgba(196,118,58,0.30)", "rgba(248,168,88,0.62)", "rgba(255,228,176,0.92)");
        const clampRim = makeFadeRimGrad(92, "nixie_clamp_rim", "rgba(182,116,66,0.32)", "rgba(238,168,104,0.60)", "rgba(255,230,188,0.90)");

        // ----------------------------------------------------------------
        // TOP CROWN: Form-Fitted 3D Blown Glass Dome + Exhaust Pip + Internal Amber Caustic
        // ----------------------------------------------------------------
        const domeRx = clamp(mouthHalfW + 14, 58, 86);
        const domeRy = 4.0;
        const baseY = -UNIT.capInnerY;
        const leftX = -domeRx;
        const rightX = domeRx;

        ctx.save();
        // Outer blown glass dome profile closing cleanly with a shallow elliptical lip
        ctx.beginPath();
        ctx.moveTo(leftX, baseY);
        ctx.bezierCurveTo(leftX * 0.62, baseY - 10.0, -15, baseY - 11.4, -5.8, baseY - 12.0);
        ctx.quadraticCurveTo(-2.2, baseY - 18.2, 0, baseY - 23.0);
        ctx.quadraticCurveTo(2.2, baseY - 18.2, 5.8, baseY - 12.0);
        ctx.bezierCurveTo(15, baseY - 11.4, rightX * 0.62, baseY - 10.0, rightX, baseY);
        ctx.ellipse(0, baseY, domeRx, domeRy, 0, 0, Math.PI);
        ctx.closePath();

        const domeG = ctx.createLinearGradient(leftX, baseY - 18, rightX, baseY + domeRy);
        domeG.addColorStop(0.00, "rgba(255, 190, 128, 0.16)");
        domeG.addColorStop(0.28, "rgba(255, 240, 218, 0.30)");
        domeG.addColorStop(0.55, "rgba(255, 152, 72, 0.06)");
        domeG.addColorStop(0.84, "rgba(255, 184, 120, 0.14)");
        domeG.addColorStop(1.00, "rgba(255, 204, 148, 0.22)");
        ctx.fillStyle = domeG;
        ctx.fill();

        // Subtle inner glass wall thickness line
        ctx.strokeStyle = "rgba(255, 216, 168, 0.24)";
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        ctx.moveTo(leftX + 3.2, baseY - 0.6);
        ctx.bezierCurveTo((leftX + 3.2) * 0.62, baseY - 8.2, -13, baseY - 9.4, -4.4, baseY - 10.2);
        ctx.quadraticCurveTo(-1.5, baseY - 15.2, 0, baseY - 19.2);
        ctx.quadraticCurveTo(1.5, baseY - 15.2, 4.4, baseY - 10.2);
        ctx.bezierCurveTo(13, baseY - 9.4, (rightX - 3.2) * 0.62, baseY - 8.2, rightX - 3.2, baseY - 0.6);
        ctx.stroke();

        // Outer glass contour (softened warm glass rim)
        ctx.strokeStyle = "rgba(255, 208, 156, 0.50)";
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(leftX, baseY);
        ctx.bezierCurveTo(leftX * 0.62, baseY - 10.0, -15, baseY - 11.4, -5.8, baseY - 12.0);
        ctx.quadraticCurveTo(-2.2, baseY - 18.2, 0, baseY - 23.0);
        ctx.quadraticCurveTo(2.2, baseY - 18.2, 5.8, baseY - 12.0);
        ctx.bezierCurveTo(15, baseY - 11.4, rightX * 0.62, baseY - 10.0, rightX, baseY);
        ctx.stroke();

        // Warm amber plasma light refracting inside the pinched exhaust pip root
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const pipGlow = ctx.createRadialGradient(0, baseY - 12.5, 0.5, 0, baseY - 12.5, 11);
        pipGlow.addColorStop(0.0, "rgba(255, 198, 112, " + (0.42 * nixieFlicker).toFixed(3) + ")");
        pipGlow.addColorStop(0.5, "rgba(255, 116, 26, " + (0.18 * nixieFlicker).toFixed(3) + ")");
        pipGlow.addColorStop(1.0, "rgba(255, 96, 12, 0)");
        ctx.fillStyle = pipGlow;
        ctx.beginPath();
        ctx.arc(0, baseY - 12.5, 11, 0, TWO_PI);
        ctx.fill();
        ctx.restore();

        // Crisp specular highlight along left side of exhaust tip & glass shoulder
        ctx.strokeStyle = "rgba(255, 250, 238, 0.84)";
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(-2.3, baseY - 13.6);
        ctx.lineTo(-0.5, baseY - 20.6);
        ctx.stroke();
        drawFrontArc(baseY, domeRx - 1.0, domeRy * 0.85, "rgba(255, 224, 182, 0.34)", 0.8, 0.10 * Math.PI);
        ctx.restore();

        // ----------------------------------------------------------------
        // BOTTOM PEDESTAL: Ground AO + Circular Brass Pins + 3D Cylindrical Bakelite Socket + Metal Clamp
        // ----------------------------------------------------------------
        const sockRx = 110;
        const sockRy = 5.4;
        const sockH = 22.0;
        const sockY = UNIT.capInnerY + 1.5;

        // Ground contact AO beneath the vacuum tube socket & pins
        drawGroundShadow(sockY + sockH + 13.5, sockRx + 10, 8.2, 0.62);

        // 1) 6 Machined Brass Socket Pins arranged on a circular 3D arc (drawn behind socket lip)
        const pinAngles = [0.16 * Math.PI, 0.30 * Math.PI, 0.43 * Math.PI, 0.57 * Math.PI, 0.70 * Math.PI, 0.84 * Math.PI];
        const pinCircleRx = 82;
        const pinCircleRy = 4.0;
        const pinBaseLineY = sockY + sockH - 0.6;

        for (let i = 0; i < pinAngles.length; i++) {
          const ang = pinAngles[i];
          const depthSin = Math.sin(ang); // ~0.48 at sides -> 0.98 at front center
          const px = Math.cos(ang) * pinCircleRx;
          const y0 = pinBaseLineY + depthSin * pinCircleRy;
          const pinLen = 8.2 + depthSin * 1.6;
          const baseHalfW = 1.95 + depthSin * 0.35;
          const tipHalfW = 1.25 + depthSin * 0.25;
          const collarHalfW = baseHalfW + 1.3;
          const collarH = 2.2;

          const yCollarEnd = y0 + collarH;
          const yShaftEnd = y0 + (pinLen - 1.7);
          const yTip = y0 + pinLen;

          const pg = ctx.createLinearGradient(px - baseHalfW, 0, px + baseHalfW, 0);
          pg.addColorStop(0.00, "#140c04");
          pg.addColorStop(0.22, "#6b4a1e");
          pg.addColorStop(0.38, "#fff5da");
          pg.addColorStop(0.56, "#d6a754");
          pg.addColorStop(0.80, "#4a3011");
          pg.addColorStop(1.00, "#120a03");

          ctx.save();
          // Slightly darken outer/recessed pins for natural circular depth
          ctx.globalAlpha = 0.72 + depthSin * 0.28;
          ctx.beginPath();
          ctx.moveTo(px - baseHalfW, yCollarEnd);
          ctx.lineTo(px - baseHalfW, yShaftEnd);
          ctx.lineTo(px - tipHalfW, yTip);
          ctx.lineTo(px + tipHalfW, yTip);
          ctx.lineTo(px + baseHalfW, yShaftEnd);
          ctx.lineTo(px + baseHalfW, yCollarEnd);
          ctx.closePath();
          ctx.fillStyle = pg;
          ctx.fill();

          // Specular ridge along pin shaft & chamfered tip
          ctx.strokeStyle = "rgba(255, 248, 224, 0.72)";
          ctx.lineWidth = 0.55;
          ctx.beginPath();
          ctx.moveTo(px - 0.55, yCollarEnd + 0.5);
          ctx.lineTo(px - 0.45, yShaftEnd);
          ctx.stroke();

          ctx.strokeStyle = "rgba(255, 244, 212, 0.80)";
          ctx.lineWidth = 0.65;
          ctx.beginPath();
          ctx.moveTo(px - tipHalfW, yTip);
          ctx.lineTo(px + tipHalfW, yTip);
          ctx.stroke();

          // Machined ceramic/gunmetal pin collar
          const cg = ctx.createLinearGradient(px - collarHalfW, 0, px + collarHalfW, 0);
          cg.addColorStop(0.00, "#0b0806");
          cg.addColorStop(0.32, "#4f3a24");
          cg.addColorStop(0.48, "#8c6940");
          cg.addColorStop(0.76, "#241910");
          cg.addColorStop(1.00, "#090604");
          ctx.fillStyle = cg;
          ctx.beginPath();
          ctx.roundRect(px - collarHalfW, y0, collarHalfW * 2, collarH, 0.9);
          ctx.fill();
          ctx.restore();
        }

        // 2) Main 3D Cylindrical Bakelite Socket Body
        ctx.save();
        traceDiscBodyPath(sockY, sockRx, sockH, sockRy);
        ctx.fillStyle = makeMetalGrad(sockRx, "nixie");
        ctx.fill();
        ctx.clip();
        if (brushed) {
          ctx.fillStyle = brushed;
          ctx.fillRect(-sockRx, sockY - sockRy, sockRx * 2, sockH + sockRy * 2);
        }
        applyThreeFaceBevel(-sockRx, sockY - sockRy, sockRx * 2, sockH + sockRy * 2, 0.22, 0.66);

        // Perspective-foreshortened vertical grip/ventilation ribs wrapping around the cylinder
        const ribUs = [-0.88, -0.78, -0.66, 0.66, 0.78, 0.88];
        for (let i = 0; i < ribUs.length; i++) {
          const u = ribUs[i];
          const cosDepth = Math.sqrt(Math.max(0.12, 1 - u * u));
          const sx = u * sockRx;
          const curveY = cosDepth * sockRy;
          const ribW = Math.max(1.1, 2.3 * cosDepth);
          const ribTop = sockY + 4.2 + curveY;
          const ribH = sockH - 8.4;
          ctx.fillStyle = "rgba(0, 0, 0, 0.82)";
          ctx.fillRect(sx - ribW * 0.5, ribTop, ribW, ribH);
          ctx.fillStyle = "rgba(255, 164, 88, " + (0.20 * cosDepth).toFixed(3) + ")";
          ctx.fillRect(sx + ribW * 0.5, ribTop, 0.7, ribH);
        }

        // Authentic matte bakelite grain texture
        if (matteGrain) {
          ctx.globalAlpha = 0.68;
          ctx.fillStyle = matteGrain;
          ctx.fillRect(-sockRx, sockY - sockRy, sockRx * 2, sockH + sockRy * 2);
          ctx.globalAlpha = 1;
        }

        // Curved horizontal step groove near socket bottom
        drawFrontArc(sockY + sockH - 3.6, sockRx - 0.4, sockRy * 0.98, "rgba(0, 0, 0, 0.78)", 1.0, 0.03 * Math.PI);
        drawFrontArc(sockY + sockH - 2.6, sockRx - 0.4, sockRy * 0.98, "rgba(255, 168, 92, 0.22)", 0.75, 0.05 * Math.PI);
        ctx.restore();


        drawFrontArc(sockY + sockH, sockRx - 0.2, sockRy - 0.1, "rgba(210, 128, 68, 0.20)", 0.85, 0.02 * Math.PI);

        // 3) Bakelite Top Deck (Strictly clipped ellipse: matte bakelite + flickering neon-orange bounce + ceramic seat)
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(0, sockY, sockRx, sockRy, 0, 0, TWO_PI);
        const sockDeckG = self._getCachedGradient("nixie_deck|" + sockRx, function () {
          const g = ctx.createLinearGradient(-sockRx * 0.75, sockY - sockRy, sockRx * 0.75, sockY + sockRy);
          g.addColorStop(0.00, "#0b090a");
          g.addColorStop(0.34, "#3b2f2c");
          g.addColorStop(0.52, "#4f3e39");
          g.addColorStop(0.80, "#191415");
          g.addColorStop(1.00, "#080607");
          return g;
        });
        ctx.fillStyle = sockDeckG;
        ctx.fill();
        ctx.clip();

        // Flickering neon-orange plasma light spilling across the bakelite top deck (strictly clipped)
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const deckBounce = ctx.createRadialGradient(0, sockY, 4, 0, sockY, sockRx * 0.88);
        deckBounce.addColorStop(0.00, "rgba(255, 158, 52, " + (0.48 * nixieFlicker).toFixed(3) + ")");
        deckBounce.addColorStop(0.50, "rgba(224, 76, 12, " + (0.22 * nixieFlicker).toFixed(3) + ")");
        deckBounce.addColorStop(1.00, "rgba(218, 68, 8, 0)");
        ctx.fillStyle = deckBounce;
        ctx.fillRect(-sockRx, sockY - sockRy, sockRx * 2, sockRy * 2);
        ctx.restore();

        // Deep AO shadow where upper metal tube clamp seats onto the bakelite deck
        const clampRx = clamp(mouthHalfW + 18, 72, 92);
        ctx.fillStyle = "rgba(0, 0, 0, 0.62)";
        ctx.beginPath();
        ctx.ellipse(0, sockY - 0.1, clampRx + 3.5, sockRy * 0.72, 0, 0, TWO_PI);
        ctx.fill();
        ctx.restore();

        // Warm amber specular rim along front upper chamfer of bakelite socket
        drawFrontArc(sockY, sockRx - 0.3, sockRy - 0.15, amberRimTop, 1.0, 0.02 * Math.PI);

        // 4) Upper 3D Metallic Tube-Gripping Clamp Ring (form-fitted to glass mouth)
        const clampRy = 4.2;
        const clampH = 6.0;
        const clampY = sockY - clampH + 0.6;

        ctx.save();
        traceDiscBodyPath(clampY, clampRx, clampH, clampRy);
        ctx.fillStyle = makeMetalGrad(clampRx, "nixie");
        ctx.fill();
        ctx.clip();
        applyThreeFaceBevel(-clampRx, clampY - clampRy, clampRx * 2, clampH + clampRy * 2, 0.28, 0.56);
        ctx.restore();

        drawFrontArc(clampY + clampH, clampRx - 0.2, clampRy - 0.1, "rgba(218, 148, 88, 0.24)", 0.8, 0.03 * Math.PI);
        drawFrontArc(clampY, clampRx - 0.3, clampRy - 0.12, clampRim, 0.95, 0.03 * Math.PI);

        // Flickering plasma rim reflection along inner clamp lip
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        drawFrontArc(clampY + 0.4, clampRx * 0.76, clampRy * 0.88, "rgba(255, 198, 118, " + (0.64 * nixieFlicker).toFixed(3) + ")", 0.85, 0.14 * Math.PI);
        ctx.restore();
      }

      // === MERCURY: Razor-Thin Blade Frustum (Top) / Seamless Matte Monolith Frustum x Mirror-Chrome Deck (Bottom) ===
      else if (skin === "mercury") {
        const chromeRazorTop = makeFadeRimGrad(108, "merc_razor_top", "rgba(150,164,186,0.32)", "rgba(218,230,248,0.68)", "rgba(255,255,255,0.98)");
        const chromeRazorSub = makeFadeRimGrad(120, "merc_razor_sub", "rgba(120,134,154,0.22)", "rgba(186,202,224,0.46)", "rgba(244,250,255,0.82)");

        // ----------------------------------------------------------------
        // TOP CROWN: Ultra-Thin Tapered Blade Frustum (zero side outline)
        // ----------------------------------------------------------------
        const topRx = 102;
        const topRy = 4.5;
        const capBotRx = 108;
        const capBotRy = 5.0;
        const capH = 9.5;
        const capBotY = -UNIT.capInnerY - 1.5;
        const capTopY = capBotY - capH;

        ctx.save();
        traceFrustumBodyPath(capTopY, topRx, topRy, capBotY, capBotRx, capBotRy);
        ctx.fillStyle = makeMetalGrad(capBotRx, "mercury");
        ctx.fill();
        ctx.clip();
        applyThreeFaceBevel(-capBotRx, capTopY - topRy, capBotRx * 2, capH + topRy + capBotRy, 0.26, 0.60);
        if (matteGrain) {
          ctx.globalAlpha = 0.56;
          ctx.fillStyle = matteGrain;
          ctx.fillRect(-capBotRx, capTopY - topRy, capBotRx * 2, capH + topRy + capBotRy);
          ctx.globalAlpha = 1;
        }
        ctx.restore();

        // Top blade deck (high-contrast chrome horizon polish)
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(0, capTopY, topRx, topRy, 0, 0, TWO_PI);
        const capDeckG = self._getCachedGradient("merc_capdeck|" + topRx, function () {
          const g = ctx.createLinearGradient(-topRx * 0.8, capTopY - topRy, topRx * 0.8, capTopY + topRy);
          g.addColorStop(0.00, "#05070b");
          g.addColorStop(0.28, "#181e28");
          g.addColorStop(0.39, "#b8c8df");
          g.addColorStop(0.45, "#f4f8ff");
          g.addColorStop(0.54, "#242b38");
          g.addColorStop(0.82, "#0b0e14");
          g.addColorStop(1.00, "#040609");
          return g;
        });
        ctx.fillStyle = capDeckG;
        ctx.fill();
        ctx.restore();

        // Razor-sharp silver front lip & subtle underside liquid-chrome bounce (no vertical/diagonal side lines)
        drawFrontArc(capTopY, topRx - 0.2, topRy - 0.1, chromeRazorTop, 1.0, 0.03 * Math.PI);
        drawFrontArc(capBotY, capBotRx - 0.2, capBotRy - 0.1, "rgba(180, 196, 218, 0.26)", 0.8, 0.03 * Math.PI);
        drawFrontArc(capBotY + 0.2, capBotRx * 0.72, capBotRy * 0.86, "rgba(232, 242, 255, 0.40)", 0.85, 0.18 * Math.PI);

        // ----------------------------------------------------------------
        // BOTTOM PEDESTAL: Heavy Ground AO + Seamless Matte Monolith Frustum + Mirror-Chrome Deck
        // ----------------------------------------------------------------
        const bTopRx = 108;
        const bTopRy = 5.2;
        const bFootRx = 120;
        const bFootRy = 5.8;
        const botH = 22.0;
        const bTopY = UNIT.capInnerY + 1.0;
        const bBotY = bTopY + botH;

        // Dense heavy ground AO beneath monolith (conveys high specific gravity of mercury)
        drawGroundShadow(bBotY + bFootRy * 0.45, bFootRx + 15, bFootRy + 4.8, 0.72);

        // Seamless 1-piece tapered matte gunmetal monolith body
        ctx.save();
        traceFrustumBodyPath(bTopY, bTopRx, bTopRy, bBotY, bFootRx, bFootRy);
        ctx.fillStyle = makeMetalGrad(bFootRx, "mercury");
        ctx.fill();
        ctx.clip();
        if (brushed) {
          ctx.fillStyle = brushed;
          ctx.fillRect(-bFootRx, bTopY - bTopRy, bFootRx * 2, botH + bTopRy + bFootRy);
        }
        applyThreeFaceBevel(-bFootRx, bTopY - bTopRy, bFootRx * 2, botH + bTopRy + bFootRy, 0.22, 0.68);
        if (matteGrain) {
          ctx.globalAlpha = 0.74;
          ctx.fillStyle = matteGrain;
          ctx.fillRect(-bFootRx, bTopY - bTopRy, bFootRx * 2, botH + bTopRy + bFootRy);
          ctx.globalAlpha = 1;
        }

        // Deep architectural shadow reveal groove near monolith foot (follows frustum taper)
        const revOffset = 5.2;
        const tRev = (botH - revOffset) / botH;
        const revY = bBotY - revOffset;
        const revRx = lerp(bTopRx, bFootRx, tRev);
        const revRy = lerp(bTopRy, bFootRy, tRev);
        drawFrontArc(revY, revRx + 0.5, revRy, "rgba(0, 0, 0, 0.90)", 1.65, 0.01 * Math.PI);
        drawFrontArc(revY + 1.25, revRx + 0.2, revRy, chromeRazorSub, 0.75, 0.04 * Math.PI);
        ctx.restore();

        // Subtle curved bottom grounding edge (zero diagonal side outline)
        drawFrontArc(bBotY, bFootRx - 0.2, bFootRy - 0.1, "rgba(156, 170, 192, 0.22)", 0.85, 0.02 * Math.PI);

        // Bold Lie: Ultra-Polished Liquid-Chrome Mirror Top Deck (strictly clipped to top ellipse)
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(0, bTopY, bTopRx, bTopRy, 0, 0, TWO_PI);
        const mirrorDeckG = self._getCachedGradient("merc_mirrordeck|" + bTopRx, function () {
          const g = ctx.createLinearGradient(-bTopRx * 0.85, bTopY - bTopRy, bTopRx * 0.85, bTopY + bTopRy);
          g.addColorStop(0.00, "#05070b");
          g.addColorStop(0.24, "#141922");
          g.addColorStop(0.36, "#c2d2e8");
          g.addColorStop(0.43, "#ffffff");
          g.addColorStop(0.51, "#2a3342");
          g.addColorStop(0.76, "#0c1017");
          g.addColorStop(0.90, "#3a4558");
          g.addColorStop(1.00, "#05070b");
          return g;
        });
        ctx.fillStyle = mirrorDeckG;
        ctx.fill();
        ctx.clip();

        // High-contrast liquid-mercury reflection pool beneath the glass bulb
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const mercPoolG = ctx.createRadialGradient(-4, bTopY, 3, 0, bTopY, bTopRx * 0.78);
        mercPoolG.addColorStop(0.00, "rgba(248, 252, 255, 0.42)");
        mercPoolG.addColorStop(0.42, "rgba(176, 194, 220, 0.18)");
        mercPoolG.addColorStop(0.82, "rgba(86, 102, 128, 0.06)");
        mercPoolG.addColorStop(1.00, "rgba(86, 102, 128, 0)");
        ctx.fillStyle = mercPoolG;
        ctx.fillRect(-bTopRx, bTopY - bTopRy, bTopRx * 2, bTopRy * 2);
        ctx.restore();

        // Crisp dark contact AO where glass clamp & side pillars rest on the mirror deck
        ctx.fillStyle = "rgba(0, 0, 0, 0.64)";
        ctx.beginPath();
        ctx.ellipse(0, bTopY - 0.15, clamp(mouthHalfW + 8, 46, 64), bTopRy * 0.58, 0, 0, TWO_PI);
        ctx.fill();
        [-1, 1].forEach(function (hSign) {
          ctx.beginPath();
          ctx.ellipse(hSign * UNIT.pillarX, bTopY - 0.15, 7.0, 2.4, 0, 0, TWO_PI);
          ctx.fill();
        });
        ctx.restore();

        // Single razor-sharp liquid-silver front bevel edge
        drawFrontArc(bTopY, bTopRx - 0.25, bTopRy - 0.12, chromeRazorTop, 1.15, 0.02 * Math.PI);
      }

      // === AQUA: Airy Slim Platinum 3D Discs x Breathing Clipped Caustics Reflection ===
      else if (skin === "aqua") {
        const platRimTop = makeFadeRimGrad(108, "aqua_plat_top", "rgba(154,202,226,0.34)", "rgba(216,242,255,0.68)", "rgba(255,255,255,0.96)");
        const platRimSub = makeFadeRimGrad(116, "aqua_plat_sub", "rgba(130,180,206,0.28)", "rgba(196,228,244,0.52)", "rgba(244,252,255,0.84)");
        const causticPulse = 0.34 + Math.sin(this.elapsedSec * 1.8) * 0.10;
        const causticDriftX = Math.sin(this.elapsedSec * 0.9) * 10;

        // ----------------------------------------------------------------
        // TOP CROWN: Airy Slim Platinum 3D Disc + Curved Recessed Aqua Slit
        // ----------------------------------------------------------------
        const topRx = 106;
        const topRy = 5.0;
        const topH = 9.5;
        const topY = -UNIT.capInnerY - topH - 1.5;

        ctx.save();
        traceDiscBodyPath(topY, topRx, topH, topRy);
        ctx.fillStyle = makeMetalGrad(topRx, "aqua");
        ctx.fill();
        ctx.clip();
        applyThreeFaceBevel(-topRx, topY - topRy, topRx * 2, topH + topRy * 2, 0.30, 0.46);

        // Curved recessed airy light slot centered on front cylinder face
        drawFrontArc(topY + topH * 0.50, topRx - 0.5, topRy * 0.96, "rgba(4, 16, 26, 0.80)", 3.0, 0.28 * Math.PI);
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        drawFrontArc(topY + topH * 0.50 + 0.2, topRx - 0.5, topRy * 0.96, "rgba(164, 232, 255, " + (0.46 + causticPulse * 0.45).toFixed(3) + ")", 1.0, 0.30 * Math.PI);
        ctx.restore();
        ctx.restore();

        // Top polished platinum deck ellipse
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(0, topY, topRx, topRy, 0, 0, TWO_PI);
        const topDeckG = self._getCachedGradient("aqua_topdeck|" + topRx, function () {
          const g = ctx.createLinearGradient(-topRx * 0.72, topY - topRy, topRx * 0.72, topY + topRy);
          g.addColorStop(0.00, "#1c2834");
          g.addColorStop(0.32, "#8ca4b8");
          g.addColorStop(0.46, "#e4f2fb");
          g.addColorStop(0.76, "#344656");
          g.addColorStop(1.00, "#17222c");
          return g;
        });
        ctx.fillStyle = topDeckG;
        ctx.fill();
        ctx.restore();

        // Directional platinum front rim + underside water bounce (no vertical side lines)
        drawFrontArc(topY, topRx - 0.25, topRy - 0.12, platRimTop, 1.0, 0.03 * Math.PI);
        drawFrontArc(topY + topH, topRx - 0.2, topRy - 0.1, "rgba(168, 212, 234, 0.24)", 0.8, 0.03 * Math.PI);
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        drawFrontArc(topY + topH + 0.15, topRx * 0.74, topRy * 0.84, "rgba(176, 238, 255, " + (0.34 + causticPulse * 0.28).toFixed(3) + ")", 0.85, 0.16 * Math.PI);
        ctx.restore();

        // ----------------------------------------------------------------
        // BOTTOM PEDESTAL: Light Ground AO + Dual Platinum 3D Discs + Clipped Breathing Caustics
        // ----------------------------------------------------------------
        const b1Rx = 108;
        const b1Ry = 5.2;
        const b1H = 10.5;
        const b1Y = UNIT.capInnerY + 1.0;

        const b2Rx = 116;
        const b2Ry = 5.6;
        const b2H = 9.0;
        const b2Y = b1Y + b1H + 1.8;

        // Airy ground contact AO shadow beneath lower platinum plinth
        drawGroundShadow(b2Y + b2H + b2Ry * 0.45, b2Rx + 13, b2Ry + 4.2, 0.56);

        // Tier 2 (Lower wider platinum disc)
        ctx.save();
        traceDiscBodyPath(b2Y, b2Rx, b2H, b2Ry);
        ctx.fillStyle = makeMetalGrad(b2Rx, "aqua");
        ctx.fill();
        ctx.clip();
        applyThreeFaceBevel(-b2Rx, b2Y - b2Ry, b2Rx * 2, b2H + b2Ry * 2, 0.20, 0.56);
        if (matteGrain) {
          ctx.globalAlpha = 0.26;
          ctx.fillStyle = matteGrain;
          ctx.fillRect(-b2Rx, b2Y - b2Ry, b2Rx * 2, b2H + b2Ry * 2);
          ctx.globalAlpha = 1;
        }
        ctx.restore();

        // Tier 2 top ledge surface
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(0, b2Y, b2Rx, b2Ry, 0, 0, TWO_PI);
        const b2DeckG = self._getCachedGradient("aqua_b2deck|" + b2Rx, function () {
          const g = ctx.createLinearGradient(-b2Rx, b2Y, b2Rx, b2Y);
          g.addColorStop(0.00, "#19232d");
          g.addColorStop(0.36, "#7e96aa");
          g.addColorStop(0.68, "#2e3d4c");
          g.addColorStop(1.00, "#141d26");
          return g;
        });
        ctx.fillStyle = b2DeckG;
        ctx.fill();
        ctx.restore();

        drawFrontArc(b2Y, b2Rx - 0.3, b2Ry - 0.15, platRimSub, 0.95, 0.02 * Math.PI);
        drawFrontArc(b2Y + b2H, b2Rx - 0.2, b2Ry - 0.1, "rgba(156, 202, 224, 0.24)", 0.85, 0.02 * Math.PI);

        // Deep shadow groove + subtle breathing cyan underglow separating Tier 1 & Tier 2
        drawFrontArc(b2Y + 1.0, b1Rx + 1.5, b1Ry + 0.6, "rgba(0, 14, 26, 0.82)", 2.1, 0.02 * Math.PI);
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        drawFrontArc(b2Y + 0.4, b1Rx + 0.4, b1Ry + 0.2, "rgba(136, 224, 250, " + (0.20 + causticPulse * 0.26).toFixed(3) + ")", 0.9, 0.12 * Math.PI);
        ctx.restore();

        // Tier 1 (Upper platinum pedestal disc)
        ctx.save();
        traceDiscBodyPath(b1Y, b1Rx, b1H, b1Ry);
        ctx.fillStyle = makeMetalGrad(b1Rx, "aqua");
        ctx.fill();
        ctx.clip();
        applyThreeFaceBevel(-b1Rx, b1Y - b1Ry, b1Rx * 2, b1H + b1Ry * 2, 0.28, 0.48);
        if (matteGrain) {
          ctx.globalAlpha = 0.24;
          ctx.fillStyle = matteGrain;
          ctx.fillRect(-b1Rx, b1Y - b1Ry, b1Rx * 2, b1H + b1Ry * 2);
          ctx.globalAlpha = 1;
        }
        ctx.restore();

        // Tier 1 Top Deck (Strictly clipped ellipse: platinum sheen + 2-layer breathing caustics + soft contact AO)
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(0, b1Y, b1Rx, b1Ry, 0, 0, TWO_PI);
        const b1DeckG = self._getCachedGradient("aqua_b1deck|" + b1Rx, function () {
          const g = ctx.createLinearGradient(-b1Rx * 0.74, b1Y - b1Ry, b1Rx * 0.74, b1Y + b1Ry);
          g.addColorStop(0.00, "#1c2834");
          g.addColorStop(0.32, "#92abc0");
          g.addColorStop(0.48, "#e6f5ff");
          g.addColorStop(0.76, "#364858");
          g.addColorStop(1.00, "#17222c");
          return g;
        });
        ctx.fillStyle = b1DeckG;
        ctx.fill();
        ctx.clip();

        // Layer 1 & 2: Wet-sheen cyan caustic shimmer strictly confined inside the platinum top deck
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const cg1 = ctx.createRadialGradient(causticDriftX * 0.5, b1Y, 2, 0, b1Y, b1Rx * 0.84);
        cg1.addColorStop(0.00, "rgba(222, 250, 255, " + (causticPulse * 1.15).toFixed(3) + ")");
        cg1.addColorStop(0.48, "rgba(104, 206, 242, " + (causticPulse * 0.56).toFixed(3) + ")");
        cg1.addColorStop(1.00, "rgba(96, 192, 232, 0)");
        ctx.fillStyle = cg1;
        ctx.fillRect(-b1Rx, b1Y - b1Ry, b1Rx * 2, b1Ry * 2);

        const cg2 = ctx.createRadialGradient(-causticDriftX, b1Y + 0.6, 1, -causticDriftX * 0.6, b1Y, b1Rx * 0.44);
        cg2.addColorStop(0.00, "rgba(240, 253, 255, " + (causticPulse * 0.72).toFixed(3) + ")");
        cg2.addColorStop(1.00, "rgba(120, 216, 248, 0)");
        ctx.fillStyle = cg2;
        ctx.fillRect(-b1Rx, b1Y - b1Ry, b1Rx * 2, b1Ry * 2);
        ctx.restore();

        // Soft contact AO beneath glass clamp & side pillars
        ctx.fillStyle = "rgba(4, 16, 26, 0.44)";
        ctx.beginPath();
        ctx.ellipse(0, b1Y - 0.15, clamp(mouthHalfW + 8, 46, 64), b1Ry * 0.56, 0, 0, TWO_PI);
        ctx.fill();
        [-1, 1].forEach(function (hSign) {
          ctx.beginPath();
          ctx.ellipse(hSign * UNIT.pillarX, b1Y - 0.15, 7.0, 2.4, 0, 0, TWO_PI);
          ctx.fill();
        });
        ctx.restore();

        // Crisp wet platinum front rim + central cyan reflection catch
        drawFrontArc(b1Y, b1Rx - 0.25, b1Ry - 0.12, platRimTop, 1.05, 0.03 * Math.PI);
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        drawFrontArc(b1Y + 0.25, b1Rx * 0.68, b1Ry * 0.90, "rgba(218, 250, 255, " + (0.48 + causticPulse * 0.35).toFixed(3) + ")", 0.85, 0.18 * Math.PI);
        ctx.restore();
      }

      // === COSMOS: 3D Shallow-Perspective Machined Obsidian Discs x Antique-Gold Inlays ===
      else if (skin === "cosmos") {
        const cp = getCosmosPalette(this.opts.cosmosHue);
        const goldRimTop = makeFadeRimGrad(112, "cosmos_gold_top2", "rgba(180,140,72,0.34)", "rgba(218,182,112,0.62)", "rgba(255,244,212,0.94)");
        const goldRimSub = makeFadeRimGrad(118, "cosmos_gold_sub2", "rgba(160,122,60,0.30)", "rgba(206,168,98,0.52)", "rgba(255,236,192,0.82)");
        const goldInlay = makeFadeRimGrad(110, "cosmos_gold_inlay2", "rgba(150,114,52,0.34)", "rgba(212,174,102,0.74)", "rgba(255,244,210,0.96)");

        // Ornate pillar inner-edge cosmic reflection + properly centered antique-gold turned rings
        [-1, 1].forEach(function (hSign) {
          const px = hSign * UNIT.pillarX;
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          ctx.strokeStyle = rgbStr(cp.outer, 0.34);
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(px - hSign * 2.8, -UNIT.capInnerY + 16);
          ctx.lineTo(px - hSign * 2.8, UNIT.capInnerY - 16);
          ctx.stroke();
          ctx.strokeStyle = rgbStr(cp.bright, 0.56);
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(px - hSign * 2.8, -UNIT.capInnerY + 14);
          ctx.lineTo(px - hSign * 2.8, UNIT.capInnerY - 14);
          ctx.stroke();
          ctx.restore();

          // Antique gold turned-ring ornaments at pillar waist (local px-centered cylindrical gradient)
          [-16, 0, 16].forEach(function (ry) {
            const rw = ry === 0 ? 5.6 : 4.2;
            const rh = ry === 0 ? 5.0 : 3.0;
            const rg = ctx.createLinearGradient(px - rw, 0, px + rw, 0);
            rg.addColorStop(0.00, "#1c1306");
            rg.addColorStop(0.24, "#9a7638");
            rg.addColorStop(0.40, "#fff2cf");
            rg.addColorStop(0.62, "#7c5d2a");
            rg.addColorStop(0.88, "#261a09");
            rg.addColorStop(1.00, "#4c3616");

            ctx.save();
            ctx.beginPath();
            ctx.roundRect(px - rw, ry - rh / 2, rw * 2, rh, 1.8);
            ctx.fillStyle = rg;
            ctx.fill();
            ctx.clip();
            applyThreeFaceBevel(px - rw, ry - rh / 2, rw * 2, rh, 0.24, 0.50);
            ctx.restore();

            // Subtle top specular glint & bottom AO crease (no heavy full outline)
            ctx.strokeStyle = "rgba(255, 244, 214, 0.68)";
            ctx.lineWidth = 0.65;
            ctx.beginPath();
            ctx.moveTo(px - rw + 1.2, ry - rh / 2 + 0.5);
            ctx.lineTo(px + rw - 1.2, ry - rh / 2 + 0.5);
            ctx.stroke();

            ctx.strokeStyle = "rgba(0, 0, 0, 0.78)";
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(px - rw + 0.8, ry + rh / 2 + 0.5);
            ctx.lineTo(px + rw - 0.8, ry + rh / 2 + 0.5);
            ctx.stroke();
          });
        });

        // ----------------------------------------------------------------
        // TOP CROWN: Shallow 3D Machined Obsidian Disc + Curved Gold Inlay
        // ----------------------------------------------------------------
        const topRx = 108;
        const topRy = 5.4;
        const topH = 12.0;
        const topY = -UNIT.capInnerY - topH - 1.5;

        // Disc cylinder body
        ctx.save();
        traceDiscBodyPath(topY, topRx, topH, topRy);
        ctx.fillStyle = makeMetalGrad(topRx, "obsidian");
        ctx.fill();
        ctx.clip();
        applyThreeFaceBevel(-topRx, topY - topRy, topRx * 2, topH + topRy * 2, 0.22, 0.60);
        if (matteGrain) {
          ctx.globalAlpha = 0.26;
          ctx.fillStyle = matteGrain;
          ctx.fillRect(-topRx, topY - topRy, topRx * 2, topH + topRy * 2);
          ctx.globalAlpha = 1;
        }
        // Curved recessed antique-gold inlay groove wrapping around cylinder
        drawFrontArc(topY + topH * 0.52 - 0.9, topRx - 0.5, topRy * 0.96, "rgba(0, 0, 0, 0.82)", 1.1, 0.04 * Math.PI);
        drawFrontArc(topY + topH * 0.52, topRx - 0.5, topRy * 0.96, goldInlay, 1.15, 0.05 * Math.PI);
        ctx.restore();

        // Top polished obsidian deck surface (visible shallow ellipse)
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(0, topY, topRx, topRy, 0, 0, TWO_PI);
        const topDeckGrad = self._getCachedGradient("cosmos_topdeck|" + topRx, function () {
          const g = ctx.createLinearGradient(-topRx * 0.7, topY - topRy, topRx * 0.7, topY + topRy);
          g.addColorStop(0.00, "#05070e");
          g.addColorStop(0.32, "#1c2336");
          g.addColorStop(0.46, "#2c354f");
          g.addColorStop(0.75, "#0d111d");
          g.addColorStop(1.00, "#04050a");
          return g;
        });
        ctx.fillStyle = topDeckGrad;
        ctx.fill();
        ctx.restore();

        // Directional chamfered gold highlight along front upper rim (no full-perimeter stroke)
        drawFrontArc(topY, topRx - 0.3, topRy - 0.15, goldRimTop, 1.05, 0.04 * Math.PI);
        // Faint back-rim atmospheric catch
        ctx.strokeStyle = "rgba(180, 148, 92, 0.16)";
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.ellipse(0, topY, topRx - 0.4, topRy - 0.15, 0, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();

        drawFrontArc(topY + topH, topRx - 0.2, topRy - 0.1, "rgba(180, 148, 92, 0.22)", 0.8, 0.03 * Math.PI);

        // Underside cosmic hue bounce along crown bottom front lip
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        drawFrontArc(topY + topH, topRx * 0.78, topRy * 0.82, rgbStr(cp.bright, 0.42), 0.95, 0.16 * Math.PI);
        ctx.restore();

        // ----------------------------------------------------------------
        // BOTTOM PEDESTAL: Ground AO + 2-Tier 3D Obsidian Discs + Clipped Deck Reflection
        // ----------------------------------------------------------------
        const b1Rx = 110;
        const b1Ry = 5.2;
        const b1H = 10.5;
        const b1Y = UNIT.capInnerY + 1.0;

        const b2Rx = 118;
        const b2Ry = 5.6;
        const b2H = 9.5;
        const b2Y = b1Y + b1H + 1.8;

        // Ground contact AO shadow beneath lower plinth
        drawGroundShadow(b2Y + b2H + b2Ry * 0.45, b2Rx + 14, b2Ry + 4.5, 0.66);

        // Tier 2 (Lower wider obsidian disc)
        ctx.save();
        traceDiscBodyPath(b2Y, b2Rx, b2H, b2Ry);
        ctx.fillStyle = makeMetalGrad(b2Rx, "obsidian");
        ctx.fill();
        ctx.clip();
        applyThreeFaceBevel(-b2Rx, b2Y - b2Ry, b2Rx * 2, b2H + b2Ry * 2, 0.18, 0.68);
        if (matteGrain) {
          ctx.globalAlpha = 0.28;
          ctx.fillStyle = matteGrain;
          ctx.fillRect(-b2Rx, b2Y - b2Ry, b2Rx * 2, b2H + b2Ry * 2);
          ctx.globalAlpha = 1;
        }
        ctx.restore();

        // Tier 2 top ledge surface + shadow cast by Tier 1
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(0, b2Y, b2Rx, b2Ry, 0, 0, TWO_PI);
        const b2DeckGrad = self._getCachedGradient("cosmos_b2deck|" + b2Rx, function () {
          const g = ctx.createLinearGradient(-b2Rx, b2Y, b2Rx, b2Y);
          g.addColorStop(0.00, "#05070d");
          g.addColorStop(0.36, "#20273b");
          g.addColorStop(0.68, "#0b0e18");
          g.addColorStop(1.00, "#04050a");
          return g;
        });
        ctx.fillStyle = b2DeckGrad;
        ctx.fill();
        ctx.restore();

        drawFrontArc(b2Y, b2Rx - 0.3, b2Ry - 0.15, goldRimSub, 0.95, 0.02 * Math.PI);
        drawFrontArc(b2Y + b2H, b2Rx - 0.2, b2Ry - 0.1, "rgba(166, 134, 78, 0.20)", 0.85, 0.02 * Math.PI);

        // Deep AO cast shadow on Tier 2 directly beneath Tier 1
        drawFrontArc(b2Y + 1.0, b1Rx + 1.5, b1Ry + 0.6, "rgba(0, 0, 0, 0.86)", 2.2, 0.02 * Math.PI);

        // Tier 1 (Upper obsidian pedestal disc)
        ctx.save();
        traceDiscBodyPath(b1Y, b1Rx, b1H, b1Ry);
        ctx.fillStyle = makeMetalGrad(b1Rx, "obsidian");
        ctx.fill();
        ctx.clip();
        applyThreeFaceBevel(-b1Rx, b1Y - b1Ry, b1Rx * 2, b1H + b1Ry * 2, 0.24, 0.56);
        if (matteGrain) {
          ctx.globalAlpha = 0.26;
          ctx.fillStyle = matteGrain;
          ctx.fillRect(-b1Rx, b1Y - b1Ry, b1Rx * 2, b1H + b1Ry * 2);
          ctx.globalAlpha = 1;
        }
        // Curved solid antique-gold stepped molding band at bottom edge of Tier 1
        drawFrontArc(b1Y + b1H - 1.8, b1Rx - 0.3, b1Ry * 0.98, "rgba(0, 0, 0, 0.82)", 1.0, 0.02 * Math.PI);
        drawFrontArc(b1Y + b1H - 0.7, b1Rx - 0.2, b1Ry * 0.98, goldInlay, 1.9, 0.03 * Math.PI);

        // 4 Perspective-aligned antique-gold micro studs on cylinder side
        [-84, -48, 48, 84].forEach(function (rx) {
          const normX = rx / b1Rx;
          const curveY = Math.sqrt(Math.max(0, 1 - normX * normX)) * b1Ry;
          const ry = b1Y + b1H * 0.46 + curveY;
          ctx.fillStyle = "#f2d89a";
          ctx.beginPath();
          ctx.ellipse(rx, ry, 1.75 * Math.sqrt(Math.max(0.25, 1 - normX * normX * 0.7)), 1.55, 0, 0, TWO_PI);
          ctx.fill();
          ctx.strokeStyle = "rgba(0, 0, 0, 0.82)";
          ctx.lineWidth = 0.6;
          ctx.stroke();
        });
        ctx.restore();

        // Tier 1 Top Deck (Strictly clipped to ellipse: obsidian polish + cosmic nebula bounce + glass/pillar contact AO)
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(0, b1Y, b1Rx, b1Ry, 0, 0, TWO_PI);
        const b1DeckGrad = self._getCachedGradient("cosmos_b1deck|" + b1Rx, function () {
          const g = ctx.createLinearGradient(-b1Rx * 0.75, b1Y - b1Ry, b1Rx * 0.75, b1Y + b1Ry);
          g.addColorStop(0.00, "#05070e");
          g.addColorStop(0.32, "#1f273c");
          g.addColorStop(0.48, "#2d3752");
          g.addColorStop(0.76, "#0d111e");
          g.addColorStop(1.00, "#04050a");
          return g;
        });
        ctx.fillStyle = b1DeckGrad;
        ctx.fill();
        ctx.clip();

        // Hue-synced cosmic nebula reflection (strictly confined inside the polished obsidian top deck)
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const deckG = ctx.createRadialGradient(0, b1Y, 4, 0, b1Y, b1Rx * 0.86);
        deckG.addColorStop(0.00, rgbStr(cp.bright, 0.50));
        deckG.addColorStop(0.45, rgbStr(cp.main, 0.26));
        deckG.addColorStop(0.80, rgbStr(cp.outer, 0.12));
        deckG.addColorStop(1.00, rgbStr(cp.outer, 0));
        ctx.fillStyle = deckG;
        ctx.fillRect(-b1Rx, b1Y - b1Ry, b1Rx * 2, b1Ry * 2);
        ctx.restore();

        // Contact AO where central glass clamp & side pillars rest on the obsidian deck
        ctx.fillStyle = "rgba(0, 0, 0, 0.54)";
        ctx.beginPath();
        ctx.ellipse(0, b1Y - 0.2, clamp(mouthHalfW + 8, 46, 64), b1Ry * 0.58, 0, 0, TWO_PI);
        ctx.fill();
        [-1, 1].forEach(function (hSign) {
          ctx.beginPath();
          ctx.ellipse(hSign * UNIT.pillarX, b1Y - 0.2, 7.5, 2.6, 0, 0, TWO_PI);
          ctx.fill();
        });
        ctx.restore();

        // Directional chamfered gold highlight along Tier 1 front rim + subtle cosmic specular catch
        drawFrontArc(b1Y, b1Rx - 0.3, b1Ry - 0.15, goldRimTop, 1.05, 0.04 * Math.PI);
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        drawFrontArc(b1Y + 0.3, b1Rx * 0.72, b1Ry * 0.92, rgbStr(cp.bright, 0.62), 0.85, 0.18 * Math.PI);
        ctx.restore();
      }

      ctx.restore();
    }
  });
})(window);
