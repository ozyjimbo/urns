let loadedRawTris = [];
let loadedBounds = { x: 0, y: 0, z: 0 };

document.getElementById('stlFileInput').addEventListener('change', e => {
  const file = e.target.files[0];
  if (!file) return;
  document.getElementById('loadedFileName').textContent = 'Loaded: ' + file.name;
  document.getElementById('fileNameInput').value = file.name.replace(/\.stl$/i, '') + '_resized';
  const reader = new FileReader();
  reader.onload = ev => {
    const buf = ev.target.result;
    const view = new DataView(buf);
    const triCount = view.getUint32(80, true);
    const tris = [];
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < triCount && 84 + i * 50 + 50 <= buf.byteLength; i++) {
      const off = 84 + i * 50 + 12;
      const pts = [];
      for (let j = 0; j < 3; j++) {
        const b = off + j * 12;
        const sx = view.getFloat32(b, true), sy = view.getFloat32(b + 4, true), sz = view.getFloat32(b + 8, true);
        minX = Math.min(minX, sx); maxX = Math.max(maxX, sx);
        minY = Math.min(minY, sy); maxY = Math.max(maxY, sy);
        minZ = Math.min(minZ, sz); maxZ = Math.max(maxZ, sz);
        pts.push({ x: sx, y: sz, z: -sy });
      }
      tris.push({ a: pts[0], b: pts[2], c: pts[1] });
    }
    if (isFinite(minZ)) {
      tris.forEach(t => { t.a.y -= minZ; t.b.y -= minZ; t.c.y -= minZ; });
      loadedBounds = { x: maxX - minX, y: maxY - minY, z: maxZ - minZ };
    }
    loadedRawTris = tris;
    rebuildAll();
  };
  reader.readAsArrayBuffer(file);
});
