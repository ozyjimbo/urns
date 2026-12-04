const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
let rotY = 0.0, rotX = 0.28, zoom = 1.0, dragging = false, lastX = 0, lastY = 0;
let bodyTris = new Array(), lidTris = new Array(), frameTris = new Array();

function hexToRgb(hex) {
  const v = parseInt(hex.slice(1), 16);
  return { r: (v >> 16) & 255, g: (v >> 8) & 255, b: v & 255 };
}

function resizeCanvas() {
  cv.width = Math.max(400, window.innerWidth - 375);
  cv.height = Math.max(400, window.innerHeight);
  renderScene();
}
window.addEventListener('resize', resizeCanvas);
cv.addEventListener('mousedown', e => { dragging = true; lastX = e.clientX; lastY = e.clientY; });
window.addEventListener('mouseup', () => { dragging = false; });
cv.addEventListener('mousemove', e => {
  if (!dragging) return;
  rotY += (e.clientX - lastX) * 0.008;
  rotX = Math.max(-1.3, Math.min(1.3, rotX + (e.clientY - lastY) * 0.008));
  lastX = e.clientX; lastY = e.clientY;
  renderScene();
});
cv.addEventListener('wheel', e => {
  e.preventDefault();
  zoom = Math.max(0.35, Math.min(3.5, zoom * (e.deltaY > 0 ? 0.92 : 1.08)));
  renderScene();
}, { passive: false });

function updateHud(volText, wMm, dMm, hMm, note) {
  const pr = PRINTERS[document.getElementById('printerSelect').value] || PRINTERS.bambu_a2l;
  const fits = wMm <= pr.x && dMm <= pr.y && hMm <= pr.z;
  document.getElementById('volReadout').textContent = volText;
  document.getElementById('dimReadout').textContent = `${Math.round(wMm)} × ${Math.round(dMm)} × ${Math.round(hMm)} mm`;
  document.getElementById('statusReadout').innerHTML = `${fits ? '✅ Fits' : '⚠️ Exceeds'} <strong>${pr.name}</strong> (${pr.x}×${pr.y}×${pr.z} mm) • ${note}`;
}
function rebuildAll() {
  const mode = document.getElementById('sourceMode').value;
  document.getElementById('genControls').style.display = mode === 'generate' ? 'flex' : 'none';
  document.getElementById('stlLoaderControls').style.display = mode === 'load_stl' ? 'flex' : 'none';
  document.getElementById('dimCard').style.display = mode === 'generate' ? 'flex' : 'none';
  document.getElementById('lidCard').style.display = mode === 'generate' ? 'flex' : 'none';

  const colBody = hexToRgb(document.getElementById('colBody').value);
  const colLid = hexToRgb(document.getElementById('colLid').value);
  const colAccent = hexToRgb(document.getElementById('colText')?.value || '#fbbf24');

  if (mode === 'load_stl') {
    const sc = (+document.getElementById('stlScalePct').value || 100) / 100;
    bodyTris = loadedRawTris.map(t => ({
      a: { x: t.a.x * sc, y: t.a.y * sc, z: t.a.z * sc },
      b: { x: t.b.x * sc, y: t.b.y * sc, z: t.b.z * sc },
      c: { x: t.c.x * sc, y: t.c.y * sc, z: t.c.z * sc },
      color: colBody
    }));
    lidTris = new Array(); frameTris = new Array();
    if (typeof textPreviewTris !== 'undefined') textPreviewTris = new Array();
    updateHud('Loaded STL', loadedBounds.x * sc, loadedBounds.y * sc, loadedBounds.z * sc, `${Math.round(sc * 100)}% scale`);
    renderScene();
    return;
  }

  const preset = document.getElementById('shapePreset').value || 'classic_urn';
  const isHg = preset.startsWith('hourglass');
  document.getElementById('hgCard').style.display = isHg ? 'flex' : 'none';

  const totalH = +document.getElementById('totalH').value || 160;
  const rimD = +document.getElementById('rimD').value || 145;
  const baseD = +document.getElementById('baseD').value || 105;
  const wallT = +document.getElementById('wallT').value || 4.2;
  const solidCore = document.getElementById('solidCore').checked;
  const lidType = document.getElementById('lidType').value;
  const lidCrown = document.getElementById('lidCrown').value;
  const rawClear = parseFloat(document.getElementById('clearance').value);
  const clear = isNaN(rawClear) ? 0 : Math.max(0, rawClear);
  const exploded = document.getElementById('explodedView').checked;
  const xSec = document.getElementById('crossSection').checked;

  const isBox = ['box', 'treasure_chest', 'columbarium', 'coffin', 'book', 'bible_stack', 'pyramid', 'obelisk', 'aztec_temple', 'birdhouse'].includes(preset);
  const lidH = lidType === 'none' ? 0 : (['finial', 'pagoda', 'crown'].includes(lidCrown) ? 36 : 24);
  const bodyH = Math.max(24, totalH - lidH), rRim = rimD / 2, rBase = baseD / 2;
  const segs = preset === 'octagonal' ? 8 : (preset === 'hexagonal' ? 6 : 64), steps = 40;

  const postCount = isHg ? (+document.getElementById('postCount').value || 0) : 0;
  const postStyle = document.getElementById('postStyle').value;
  const frameRes = (typeof buildHourglassFrameTris === 'function')
    ? buildHourglassFrameTris({ postCount, postStyle, rBase, rRim, bodyH, totalH, segs, colLid, colAccent, xSec })
    : { tris: new Array(), yLift: 0, extraWidth: 0 };
  frameTris = frameRes.tris;
  const yLift = frameRes.yLift || 0;

  const prof = [{ r: 0, y: yLift }, { r: rBase, y: yLift }];
  for (let i = 0; i <= steps; i++) prof.push({ r: getRadius(i / steps, preset, rBase, rRim), y: yLift + (i / steps) * bodyH });

  const topY = yLift + bodyH;
  const neckR = Math.max(10, rRim - wallT - 1.2), seatR = Math.min(rRim, neckR + 2.4), boreR = Math.max(12, rRim - wallT - 1.5);
  if (solidCore) {
    if (lidType === 'screw_internal') prof.push({ r: rRim, y: topY }, { r: boreR, y: topY }, { r: boreR, y: topY - 14 }, { r: 0, y: topY - 14 });
    else if (lidType !== 'none') prof.push({ r: seatR, y: topY }, { r: neckR, y: topY + 0.4 }, { r: neckR, y: topY + 15.0 }, { r: 0, y: topY + 15.0 });
    else prof.push({ r: 0, y: topY });
  } else {
    if (lidType === 'screw_internal') prof.push({ r: rRim, y: topY }, { r: boreR, y: topY }, { r: boreR, y: yLift + Math.max(wallT + 2, bodyH - 15.5) }, { r: Math.max(5, boreR - wallT), y: yLift + Math.max(wallT + 2, bodyH - 15.5) });
    else if (lidType !== 'none') prof.push({ r: seatR, y: topY }, { r: neckR, y: topY + 0.4 }, { r: neckR, y: topY + 15.0 }, { r: Math.max(5, neckR - wallT), y: topY + 15.0 }, { r: Math.max(5, neckR - wallT), y: topY });
    else prof.push({ r: Math.max(5, rRim - wallT), y: topY });
    for (let i = steps; i >= 0; i--) prof.push({ r: Math.max(3, getRadius(i / steps, preset, rBase, rRim) - wallT), y: yLift + Math.max(wallT, (i / steps) * bodyH) });
    prof.push({ r: 0, y: yLift + wallT });
  }

  bodyTris = buildSculptedTris(prof, preset, bodyH, segs, colBody, xSec);
  if (!isBox && lidType === 'screw') bodyTris.push(...buildHelixTris(neckR, topY + 1.8, 4.2, 10.5, 1.4, segs, colBody, xSec, false));
  else if (!isBox && lidType === 'screw_internal') bodyTris.push(...buildHelixTris(boreR, topY - 13.0, 4.2, 10.5, 1.4, segs, colBody, xSec, true));

  lidTris = new Array();
  if (lidType !== 'none') {
    const isInt = lidType === 'screw_internal', fNeckR = isInt ? Math.max(10, boreR - clear) : neckR + clear, yBase = yLift + (exploded ? bodyH + 34 : bodyH);
    const lProf = isInt ? [{ r: 0, y: yBase - 13.5 }, { r: fNeckR, y: yBase - 13.5 }, { r: fNeckR, y: yBase }, { r: rRim, y: yBase }] : [{ r: fNeckR, y: yBase }, { r: rRim, y: yBase }];
    if (lidCrown === 'flat') lProf.push({ r: rRim, y: yBase + lidH }, { r: 0, y: yBase + lidH });
    else if (lidCrown === 'dome') for (let i = 0; i <= 12; i++) lProf.push({ r: Math.cos((i / 12) * Math.PI / 2) * rRim, y: yBase + 6 + Math.sin((i / 12) * Math.PI / 2) * (lidH - 6) });
    else if (lidCrown === 'pagoda') for (let i = 0; i <= 10; i++) lProf.push({ r: Math.pow(1 - i / 10, 1.4) * rRim * 1.04, y: yBase + 4 + (i / 10) * (lidH - 4) });
    else if (lidCrown === 'crown') lProf.push({ r: rRim * 1.03, y: yBase + 5 }, { r: rRim * 0.68, y: yBase + 14 }, { r: rRim * 0.25, y: yBase + 22 }, { r: 12, y: yBase + 28 }, { r: 0, y: yBase + lidH });
    else if (lidCrown === 'tealight') { const cupR = Math.min(rRim * 0.65, 20.5); lProf.push({ r: rRim, y: yBase + lidH }, { r: cupR + 3, y: yBase + lidH }, { r: cupR, y: yBase + lidH - 6 }, { r: 0, y: yBase + lidH - 6 }); }
    else lProf.push({ r: rRim, y: yBase + 8 }, { r: rRim * 0.45, y: yBase + 14 }, { r: 14, y: yBase + 18 }, { r: 18, y: yBase + 24 }, { r: 0, y: yBase + lidH });
    if (!isInt) lProf.push({ r: 0, y: yBase + 16.0 }, { r: fNeckR, y: yBase + 16.0 });
    lidTris = buildSculptedTris(lProf, preset, lidH, segs, colLid, xSec);
    if (!isBox && lidType === 'screw') lidTris.push(...buildHelixTris(fNeckR, yBase + 2.5, 4.2, 9.5, 1.4, segs, colLid, xSec, true));
    else if (!isBox && isInt) lidTris.push(...buildHelixTris(fNeckR, yBase - 13.0, 4.2, 10.5, 1.4, segs, colLid, xSec, false));
  }

  const urnGaugeEl = document.getElementById('urnThreadGauge');
  const lidGaugeEl = document.getElementById('lidThreadGauge');
  if (urnGaugeEl && lidGaugeEl) {
    const tDepth = 1.4, pitch = 4.2;
    let fitStatus = '';
    if (clear === 0) fitStatus = '<span style="color:#f87171;">⚠️ No Clearance (0.00 mm — Will Jam)</span>';
    else if (clear < 0.30) fitStatus = `<span style="color:#fbbf24;">⚠️ Tight (+${clear.toFixed(2)} mm)</span>`;
    else if (clear <= 0.55) fitStatus = `<span style="color:#34d399;">✅ Balanced Fit (+${clear.toFixed(2)} mm)</span>`;
    else if (clear <= 0.80) fitStatus = `<span style="color:#fbbf24;">⚠️ Loose (+${clear.toFixed(2)} mm)</span>`;
    else fitStatus = `<span style="color:#f87171;">❌ Too Loose (+${clear.toFixed(2)} mm — May Skip)</span>`;

    if (isBox || lidType === 'none' || lidType === 'press') {
      const msg = lidType === 'none' ? 'No closure selected.' : 'Non-threaded friction/glue fit.';
      urnGaugeEl.innerHTML = `<strong>Urn Thread Gauge:</strong> ${msg}`;
      lidGaugeEl.innerHTML = `<strong>Lid Thread Gauge:</strong> ${msg}`;
    } else if (lidType === 'screw') {
      const uMinor = (neckR - 0.15) * 2, uMajor = (neckR - 0.15 + tDepth) * 2;
      const fNeckR = neckR + clear;
      const lMajor = (fNeckR + 0.15) * 2, lMinor = (fNeckR + 0.15 - tDepth) * 2;
      urnGaugeEl.innerHTML = `<strong>Urn Neck — External (Male) Thread</strong><br>Major Ø (Crests): <strong>${uMajor.toFixed(2)} mm</strong> • Minor Ø (Roots): <strong>${uMinor.toFixed(2)} mm</strong><br>Pitch: ${pitch} mm • Height: 10.5 mm`;
      lidGaugeEl.innerHTML = `<strong>Lid Skirt — Internal (Female) Thread</strong><br>Major Ø (Roots): <strong>${lMajor.toFixed(2)} mm</strong> • Minor Ø (Crests): <strong>${lMinor.toFixed(2)} mm</strong><br>Balance: ${fitStatus}`;
    } else if (lidType === 'screw_internal') {
      const uMajor = (boreR + 0.15) * 2, uMinor = (boreR + 0.15 - tDepth) * 2;
      const fNeckR = Math.max(10, boreR - clear);
      const lMinor = (fNeckR - 0.15) * 2, lMajor = (fNeckR - 0.15 + tDepth) * 2;
      urnGaugeEl.innerHTML = `<strong>Urn Bore — Internal (Female) Thread</strong><br>Major Ø (Roots): <strong>${uMajor.toFixed(2)} mm</strong> • Minor Ø (Crests): <strong>${uMinor.toFixed(2)} mm</strong><br>Pitch: ${pitch} mm • Depth: 10.5 mm`;
      lidGaugeEl.innerHTML = `<strong>Lid Plug — External (Male) Thread</strong><br>Major Ø (Crests): <strong>${lMajor.toFixed(2)} mm</strong> • Minor Ø (Roots): <strong>${lMinor.toFixed(2)} mm</strong><br>Balance: ${fitStatus}`;
    }
  }
  if (typeof buildApprovalTextTris === 'function') {
    const rawTxt = buildApprovalTextTris({
      enabled: document.getElementById('showApprovalText').checked,
      line1: document.getElementById('txtLine1').value,
      line2: document.getElementById('txtLine2').value,
      sizeMm: +document.getElementById('txtSize').value || 11,
      fontName: document.getElementById('txtFont').value,
      colorHex: document.getElementById('colText').value,
      yPct: +document.getElementById('txtYPct').value || 55,
      rotDeg: +document.getElementById('txtRotDeg').value || 0,
      rBase, rRim, bodyH, preset
    });
    textPreviewTris = yLift ? rawTxt.map(t => ({
      a: { x: t.a.x, y: t.a.y + yLift, z: t.a.z },
      b: { x: t.b.x, y: t.b.y + yLift, z: t.b.z },
      c: { x: t.c.x, y: t.c.y + yLift, z: t.c.z },
      color: t.color
    })) : rawTxt;
  }

  let volMm3 = 0;
  for (let i = 0; i < steps; i++) { const rIn = Math.max(0, getRadius((i + 0.5) / steps, preset, rBase, rRim) - wallT); volMm3 += Math.PI * rIn * rIn * (bodyH / steps); }
  const maxW = Math.max(rimD, baseD) + (frameRes.extraWidth || 0);
  updateHud((volMm3 / 1e6).toFixed(2) + ' L', maxW, maxW, totalH + yLift, solidCore ? 'Solid Core ON' : 'Hollow Chamber');
  renderScene();
}

function renderScene() {
  if (!cv.width || !cv.height) resizeCanvas();
  const W = cv.width, H = cv.height, cosY = Math.cos(rotY), sinY = Math.sin(rotY), cosX = Math.cos(rotX), sinX = Math.sin(rotX), fov = 520 * zoom;
  ctx.clearRect(0, 0, W, H);

  function project(p) {
    const y0 = p.y - 80, x1 = p.x * cosY - p.z * sinY, z1 = p.x * sinY + p.z * cosY, y2 = y0 * cosX - z1 * sinX, z2 = y0 * sinX + z1 * cosX + 360, sc = fov / Math.max(40, z2);
    return { x: W / 2 - x1 * sc, y: H / 2 - y2 * sc, z: z2 };
  }

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)'; ctx.lineWidth = 1;
  for (let g = -120; g <= 120; g += 30) {
    const p1 = project({ x: g, y: 0, z: -120 }), p2 = project({ x: g, y: 0, z: 120 });
    const p3 = project({ x: -120, y: 0, z: g }), p4 = project({ x: 120, y: 0, z: g });
    ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p3.x, p3.y); ctx.lineTo(p4.x, p4.y); ctx.stroke();
  }

  const orig = project({ x: 125, y: 0, z: -125 });
  const axX = project({ x: 60, y: 0, z: -125 }), axY = project({ x: 125, y: 0, z: -60 }), axZ = project({ x: 125, y: 65, z: -125 });
  ctx.font = 'bold 12px sans-serif'; ctx.lineWidth = 2.4;
  [['#ef4444', axX, '+X (Right)'], ['#22c55e', axY, '+Y (Rear)'], ['#3b82f6', axZ, '+Z (Height)']].forEach(([col, end, lbl]) => {
    ctx.strokeStyle = col; ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(orig.x, orig.y); ctx.lineTo(end.x, end.y); ctx.stroke();
    ctx.fillText(lbl, end.x + 4, end.y + 4);
  });
  const frontLbl = project({ x: 0, y: 0, z: -140 });
  ctx.fillStyle = '#93c5fd'; ctx.fillText('FRONT (-Y)', frontLbl.x - 30, frontLbl.y + 12);

  const extraText = typeof textPreviewTris !== 'undefined' ? textPreviewTris : new Array();
  const all = bodyTris.concat(lidTris, frameTris, extraText);
  const projected = new Array();
  for (let i = 0; i < all.length; i++) {
    const t = all.at(i);
    if (!t || !t.a || !t.b || !t.c || !t.color) continue;
    const pa = project(t.a), pb = project(t.b), pc = project(t.c);
    const ux = t.b.x - t.a.x, uy = t.b.y - t.a.y, uz = t.b.z - t.a.z;
    const vx = t.c.x - t.a.x, vy = t.c.y - t.a.y, vz = t.c.z - t.a.z;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const shade = 0.42 + 0.58 * Math.abs((nx * 0.45 + ny * 0.65 + nz * 0.61) / (Math.hypot(nx, ny, nz) || 1));
    projected.push({
      pa, pb, pc,
      depth: (pa.z + pb.z + pc.z) / 3,
      fill: `rgb(${Math.round(t.color.r * shade)},${Math.round(t.color.g * shade)},${Math.round(t.color.b * shade)})`
    });
  }
  projected.sort((a, b) => b.depth - a.depth);
  for (let i = 0; i < projected.length; i++) {
    const p = projected.at(i);
    ctx.fillStyle = p.fill;
    ctx.beginPath(); ctx.moveTo(p.pa.x, p.pa.y); ctx.lineTo(p.pb.x, p.pb.y); ctx.lineTo(p.pc.x, p.pc.y); ctx.closePath(); ctx.fill();
  }
}

document.querySelectorAll('#sidebar input, #sidebar select').forEach(el => {
  if (['stlFileInput', 'fileNameInput'].includes(el.id)) return;
  if (el.id === 'shapeFamily') el.addEventListener('change', () => populatePresets(true));
  else el.addEventListener('input', rebuildAll);
});
populatePresets(false);
resizeCanvas();
rebuildAll();

