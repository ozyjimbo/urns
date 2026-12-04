function getShapeRing(r, t, preset, segs) {
  const pts = [];
  const isBox = ['box', 'pyramid', 'obelisk', 'temple'].includes(preset);
  if (isBox) {
    const hw = r * 0.88;
    const corners = [[-hw, -hw], [hw, -hw], [hw, hw], [-hw, hw]];
    const perSide = Math.max(4, Math.floor(segs / 4));
    for (let side = 0; side < 4; side++) {
      const [x0, z0] = corners[side], [x1, z1] = corners[(side + 1) % 4];
      for (let i = 0; i < perSide; i++) {
        const u = i / perSide;
        pts.push({ x: x0 + (x1 - x0) * u, z: z0 + (z1 - z0) * u });
      }
    }
    return pts;
  }
  for (let k = 0; k < segs; k++) {
    const a = (k / segs) * Math.PI * 2;
    let rr = r;
    if (preset === 'twisted') rr += Math.sin(a * 6 + t * 12) * 1.4;
    if (preset === 'ornate') rr += Math.sin(t * Math.PI * 6) * 2.2;
    pts.push({ x: Math.sin(a) * rr, z: Math.cos(a) * rr });
  }
  return pts;
}

function buildSculptedTris(prof, preset, bodyH, segs, color, xSec) {
  const tris = [];
  const limFrac = xSec ? 0.5 : 1.0;
  for (let i = 0; i < prof.length - 1; i++) {
    const p0 = prof[i], p1 = prof[i + 1];
    const t0 = Math.max(0, Math.min(1, p0.y / Math.max(1, bodyH)));
    const t1 = Math.max(0, Math.min(1, p1.y / Math.max(1, bodyH)));
    const r0 = getShapeRing(p0.r, t0, preset, segs);
    const r1 = getShapeRing(p1.r, t1, preset, segs);
    const n = r0.length, lim = Math.max(1, Math.floor(n * limFrac));
    for (let k = 0; k < lim; k++) {
      const kN = (k + 1) % n;
      const a0 = { x: r0[k].x, y: p0.y, z: r0[k].z }, b0 = { x: r0[kN].x, y: p0.y, z: r0[kN].z };
      const a1 = { x: r1[k].x, y: p1.y, z: r1[k].z }, b1 = { x: r1[kN].x, y: p1.y, z: r1[kN].z };
      tris.push({ a: a0, b: b0, c: b1, color }, { a: a0, b: b1, c: a1, color });
    }
  }
  return tris;
}

function buildHelixTris(innerR, yOff, pitch, height, depth, segs, color, xSec, isInternal) {
  const tris = [], fineSegs = Math.max(segs, 96);
  const turns = height / pitch, vSteps = Math.max(24, Math.round(turns * 14));
  const dir = isInternal ? -1 : 1;
  const rBaseWall = innerR - dir * 0.15;
  const getThreadR = (ang, y) => {
    const phase = (((y - yOff) / pitch) - (ang / (Math.PI * 2))) % 1;
    const p = phase < 0 ? phase + 1 : phase;
    const fade = Math.min(1, Math.min(y - yOff, (yOff + height) - y) / (pitch * 0.45));
    if (fade <= 0 || p < 0.12 || p > 0.88) return rBaseWall;
    const u = (p - 0.12) / 0.76;
    const prof = u < 0.35 ? (u / 0.35) : (u > 0.65 ? (1 - u) / 0.35 : 1.0);
    return rBaseWall + dir * depth * prof * fade;
  };
  const limK = xSec ? Math.floor(fineSegs / 2) : fineSegs;
  for (let iv = 0; iv < vSteps; iv++) {
    const y0 = yOff + (iv / vSteps) * height, y1 = yOff + ((iv + 1) / vSteps) * height;
    for (let k = 0; k < limK; k++) {
      const a0 = (k / fineSegs) * Math.PI * 2, a1 = ((k + 1) / fineSegs) * Math.PI * 2;
      const r00 = getThreadR(a0, y0), r10 = getThreadR(a1, y0), r11 = getThreadR(a1, y1), r01 = getThreadR(a0, y1);
      const p00 = { x: r00 * Math.sin(a0), y: y0, z: r00 * Math.cos(a0) };
      const p10 = { x: r10 * Math.sin(a1), y: y0, z: r10 * Math.cos(a1) };
      const p11 = { x: r11 * Math.sin(a1), y: y1, z: r11 * Math.cos(a1) };
      const p01 = { x: r01 * Math.sin(a0), y: y1, z: r01 * Math.cos(a0) };
      if (isInternal) tris.push({ a: p00, b: p11, c: p10, color }, { a: p00, b: p01, c: p11, color });
      else tris.push({ a: p00, b: p10, c: p11, color }, { a: p00, b: p11, c: p01, color });
    }
  }
  return tris;
}
