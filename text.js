let textPreviewTris = [];

function buildApprovalTextTris(params) {
  const { enabled, line1, line2, sizeMm, fontName, colorHex, yPct, rotDeg, rBase, rRim, bodyH, preset } = params;
  if (!enabled) return [];
  const lines = [line1, line2].map(s => (s || '').trim()).filter(Boolean);
  if (!lines.length) return [];

  const pxPerMm = 3.5;
  const c = document.createElement('canvas');
  const cx = c.getContext('2d');
  const fontPx = Math.round(sizeMm * pxPerMm);
  const safeFont = `"${(fontName || 'Georgia').replace(/"/g, '')}", Georgia, serif`;
  cx.font = `bold ${fontPx}px ${safeFont}`;

  let maxW = 0;
  lines.forEach(ln => { maxW = Math.max(maxW, cx.measureText(ln).width); });
  const pad = Math.ceil(2 * pxPerMm);
  const step = Math.round(fontPx * 1.2);
  c.width = Math.max(16, Math.ceil(maxW + pad * 2));
  c.height = Math.max(16, Math.ceil(lines.length * step + pad * 2));

  cx.fillStyle = '#000';
  cx.fillRect(0, 0, c.width, c.height);
  cx.fillStyle = '#fff';
  cx.font = `bold ${fontPx}px ${safeFont}`;
  cx.textAlign = 'center';
  cx.textBaseline = 'middle';
  lines.forEach((ln, idx) => cx.fillText(ln, c.width / 2, pad + step * (idx + 0.5)));

  const data = cx.getImageData(0, 0, c.width, c.height).data;
  const mask = new Uint8Array(c.width * c.height);
  for (let i = 0; i < mask.length; i++) mask[i] = data[i * 4] > 128 ? 1 : 0;

  const col = hexToRgb(colorHex || '#fbbf24');
  const tris = [];
  const pq = (p0, p1, p2, p3) => tris.push({ a: p0, b: p1, c: p2, color: col }, { a: p0, b: p2, c: p3, color: col });

  const yCenter = (yPct / 100) * bodyH;
  const baseAng = Math.PI + (rotDeg * Math.PI) / 180;
  const isBox = ['box', 'pyramid', 'obelisk', 'temple'].includes(preset);
  const rInOff = -0.65;
  const rOutOff = 1.2;

  const ptAt = (gx, gy, isOut) => {
            const u = (gx - c.width / 2) / pxPerMm;


    const v = (c.height / 2 - gy) / pxPerMm;
    const yy = Math.max(4, Math.min(bodyH - 4, yCenter + v));
    const off = isOut ? rOutOff : rInOff;
      if (isBox) {
      const zFace = getRadius(yCenter / Math.max(1, bodyH), preset, rBase, rRim) * 0.88 + off;
      return { x: -u, y: yy, z: -zFace };
    }

    const rWall = getRadius(yy / Math.max(1, bodyH), preset, rBase, rRim);
    const ang = baseAng + u / Math.max(14, rWall);
    const rr = rWall + off;
    return { x: rr * Math.sin(ang), y: yy, z: rr * Math.cos(ang) };
  };

  const filled = (x, y) => (x >= 0 && y >= 0 && x < c.width && y < c.height && mask[y * c.width + x] === 1);
  const stepX = Math.max(1, Math.round(pxPerMm * 1.4));

  for (let y = 0; y < c.height; y++) {
    let runStart = -1;
    for (let x = 0; x <= c.width; x++) {
      const on = filled(x, y);
      if (on && runStart < 0) runStart = x;
      if (!on && runStart >= 0) {
        pq(ptAt(runStart, y, false), ptAt(runStart, y, true), ptAt(runStart, y + 1, true), ptAt(runStart, y + 1, false));
        pq(ptAt(x, y, true), ptAt(x, y, false), ptAt(x, y + 1, false), ptAt(x, y + 1, true));
        for (let sx = runStart; sx < x; sx += stepX) {
          const ex = Math.min(x, sx + stepX);
          pq(ptAt(sx, y, true), ptAt(ex, y, true), ptAt(ex, y + 1, true), ptAt(sx, y + 1, true));
          pq(ptAt(sx, y, false), ptAt(sx, y + 1, false), ptAt(ex, y + 1, false), ptAt(ex, y, false));
          if (!filled(sx, y - 1)) pq(ptAt(sx, y, false), ptAt(ex, y, false), ptAt(ex, y, true), ptAt(sx, y, true));
          if (!filled(sx, y + 1)) pq(ptAt(sx, y + 1, true), ptAt(ex, y + 1, true), ptAt(ex, y + 1, false), ptAt(sx, y + 1, false));
        }
        runStart = -1;
      }
    }
  }
  return tris;
}

