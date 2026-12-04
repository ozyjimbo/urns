function buildSTLBuffer(tris) {
  const valid = tris.filter(t => t && t.a && t.b && t.c);
  const buf = new ArrayBuffer(84 + valid.length * 50), view = new DataView(buf);
  view.setUint32(80, valid.length, true);
  for (let i = 0; i < valid.length; i++) {
    const t = valid[i], off = 84 + i * 50;
    const ux = t.b.x - t.a.x, uy = t.b.y - t.a.y, uz = t.b.z - t.a.z;
    const vx = t.c.x - t.a.x, vy = t.c.y - t.a.y, vz = t.c.z - t.a.z;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    view.setFloat32(off, nx / len, true); view.setFloat32(off + 4, ny / len, true); view.setFloat32(off + 8, nz / len, true);
    [t.a, t.b, t.c].forEach((p, j) => {
      const b = off + 12 + j * 12;
      view.setFloat32(b, p.x, true); view.setFloat32(b + 4, p.y, true); view.setFloat32(b + 8, p.z, true);
    });
  }
  return new Uint8Array(buf);
}

function makeZipBlob(files) {
  const enc = new TextEncoder();
  const entries = files.map(f => {
    let crc = 0xFFFFFFFF;
    for (let i = 0; i < f.data.length; i++) {
      crc ^= f.data[i];
      for (let k = 0; k < 8; k++) crc = (crc >>> 1) ^ (crc & 1 ? 0xEDB88320 : 0);
    }
    return { name: enc.encode(f.name), data: f.data, crc: (crc ^ 0xFFFFFFFF) >>> 0, offset: 0 };
  });
  let totalSize = 22;
  entries.forEach(e => { totalSize += 30 + e.name.length + e.data.length + 46 + e.name.length; });
  const out = new Uint8Array(totalSize), view = new DataView(out.buffer);
  let pos = 0;
  entries.forEach(e => {
    e.offset = pos;
    view.setUint32(pos, 0x04034b50, true); view.setUint16(pos + 4, 20, true);
    view.setUint32(pos + 14, e.crc, true); view.setUint32(pos + 18, e.data.length, true);
    view.setUint32(pos + 22, e.data.length, true); view.setUint16(pos + 26, e.name.length, true);
    out.set(e.name, pos + 30); out.set(e.data, pos + 30 + e.name.length);
    pos += 30 + e.name.length + e.data.length;
  });
  const cdStart = pos;
  entries.forEach(e => {
    view.setUint32(pos, 0x02014b50, true); view.setUint16(pos + 4, 20, true); view.setUint16(pos + 6, 20, true);
    view.setUint32(pos + 16, e.crc, true); view.setUint32(pos + 20, e.data.length, true); view.setUint32(pos + 24, e.data.length, true);
    view.setUint16(pos + 28, e.name.length, true); view.setUint32(pos + 42, e.offset, true);
    out.set(e.name, pos + 46);
    pos += 46 + e.name.length;
  });
  view.setUint32(pos, 0x06054b50, true); view.setUint16(pos + 8, entries.length, true); view.setUint16(pos + 10, entries.length, true);
  view.setUint32(pos + 12, pos - cdStart, true); view.setUint32(pos + 16, cdStart, true);
  return new Blob([out], { type: 'application/zip' });
}

function downloadBlob(filename, blob) {
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.style.display = 'none'; a.href = url; a.download = filename;
  document.body.appendChild(a); a.click();
  setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 15000);
}

function xformPart(src, flipLid) {
  let minY = Infinity, maxY = -Infinity;
  src.forEach(t => { if (t && t.a && t.b && t.c) { minY = Math.min(minY, t.a.y, t.b.y, t.c.y); maxY = Math.max(maxY, t.a.y, t.b.y, t.c.y); } });
  if (!isFinite(minY)) minY = 0;
  const out = [];
  for (let i = 0; i < src.length; i++) {
    const t = src[i];
    if (!t || !t.a || !t.b || !t.c) continue;
    const pts = [t.a, t.b, t.c].map(p => {
      let y = p.y - minY, z = p.z;
      if (flipLid) { y = (maxY - minY) - y; z = -z; }
      return { x: p.x, y: -z, z: y };
    });
    out.push(flipLid ? { a: pts[0], b: pts[1], c: pts[2] } : { a: pts[0], b: pts[2], c: pts[1] });
  }
  return out;
}
function exportSTL() {
  try {
    const label = (document.getElementById('fileNameInput').value.trim() || 'urn').toLowerCase().replace(/[^a-z0-9_-]/g, '_');
    const files = [];
    if (bodyTris.length) files.push({ name: `${label}_body.stl`, data: buildSTLBuffer(xformPart(bodyTris, false)) });
    if (lidTris.length) files.push({ name: `${label}_lid.stl`, data: buildSTLBuffer(xformPart(lidTris, true)) });
    if (frameTris.length) files.push({ name: `${label}_frame.stl`, data: buildSTLBuffer(xformPart(frameTris, false)) });
    if (typeof textPreviewTris !== 'undefined' && textPreviewTris.length) {
      let bodyMinY = Infinity;
      bodyTris.forEach(t => { if (t && t.a) bodyMinY = Math.min(bodyMinY, t.a.y, t.b.y, t.c.y); });
      if (!isFinite(bodyMinY)) bodyMinY = 0;
      const alignedText = textPreviewTris.map(t => {
        const pts = [t.a, t.b, t.c].map(p => ({ x: p.x, y: -p.z, z: p.y - bodyMinY }));
        return { a: pts[0], b: pts[2], c: pts[1] };
      });
      files.push({ name: `${label}_text.stl`, data: buildSTLBuffer(alignedText) });
    }
    if (!files.length) { alert('No geometry to export.'); return; }
    downloadBlob(`${label}_stl.zip`, makeZipBlob(files));
  } catch (err) { alert('STL Export Error: ' + err.message); }
}

function export3MF() {
  try {
    const label = (document.getElementById('fileNameInput').value.trim() || 'urn').toLowerCase().replace(/[^a-z0-9_-]/g, '_');
    const colBodyHex = document.getElementById('colBody').value.toUpperCase();
    const colLidHex = document.getElementById('colLid').value.toUpperCase();
    const colTextHex = (document.getElementById('colText')?.value || '#FBBF24').toUpperCase();
    const rimOff = (+document.getElementById('rimD').value || 145) + 20;

    let bodyMinY = Infinity;
    bodyTris.forEach(t => { if (t && t.a) bodyMinY = Math.min(bodyMinY, t.a.y, t.b.y, t.c.y); });
    if (!isFinite(bodyMinY)) bodyMinY = 0;

    const xformTextAligned = src => src.map(t => {
      const pts = [t.a, t.b, t.c].map(p => ({ x: p.x, y: -p.z, z: p.y - bodyMinY }));
      return { a: pts[0], b: pts[2], c: pts[1] };
    });

    const parts = [];
    if (bodyTris.length) parts.push({ id: 2, name: `${label}_body`, extruder: 1, tris: xformPart(bodyTris, false), offsetX: 0 });
    if (lidTris.length) parts.push({ id: 3, name: `${label}_lid`, extruder: 2, tris: xformPart(lidTris, true), offsetX: rimOff });
    if (frameTris.length) parts.push({ id: 4, name: `${label}_frame`, extruder: 2, tris: xformPart(frameTris, false), offsetX: -rimOff });
    if (typeof textPreviewTris !== 'undefined' && textPreviewTris.length) {
      parts.push({ id: 5, name: `${label}_text`, extruder: 3, tris: xformTextAligned(textPreviewTris), offsetX: 0 });
    }
    if (!parts.length) { alert('No geometry to export.'); return; }

    const enc = new TextEncoder();
    let meshObjectsXml = '', componentsXml = '', configPartsXml = '';
    parts.forEach(part => {
      const verts = [], triLines = [];
      part.tris.forEach(t => {
        const i0 = verts.length;
        verts.push(`<vertex x="${(t.a.x + part.offsetX).toFixed(3)}" y="${t.a.y.toFixed(3)}" z="${t.a.z.toFixed(3)}"/>`);
        verts.push(`<vertex x="${(t.b.x + part.offsetX).toFixed(3)}" y="${t.b.y.toFixed(3)}" z="${t.b.z.toFixed(3)}"/>`);
        verts.push(`<vertex x="${(t.c.x + part.offsetX).toFixed(3)}" y="${t.c.y.toFixed(3)}" z="${t.c.z.toFixed(3)}"/>`);
        triLines.push(`<triangle v1="${i0}" v2="${i0 + 1}" v3="${i0 + 2}"/>`);
      });
      meshObjectsXml += `<object id="${part.id}" name="${part.name}" type="model"><mesh><vertices>${verts.join('')}</vertices><triangles>${triLines.join('')}</triangles></mesh></object>`;
      componentsXml += `<component objectid="${part.id}"/>`;
      configPartsXml += `<part id="${part.id}" subtype="normal_part"><metadata key="name" value="${part.name}"/><metadata key="extruder" value="${part.extruder}"/></part>`;
    });

    const hostMs = 'schemas.' + 'microsoft.com';
    const hostOox = 'schemas.' + 'openxmlformats.org';
    const nsCore = 'http://' + hostMs + '/3dmanufacturing/core/2015/02';
    const nsRelModel = 'http://' + hostMs + '/3dmanufacturing/2013/01/3dmodel';
    const nsContentTypes = 'http://' + hostOox + '/package/2006/content-types';
    const nsRels = 'http://' + hostOox + '/package/2006/relationships';

    const modelXml = `<?xml version="1.0" encoding="UTF-8"?>
<model unit="millimeter" xml:lang="en-US" xmlns="${nsCore}">
  <resources>
    ${meshObjectsXml}
    <object id="1" name="${label}" type="model">
      <components>${componentsXml}</components>
    </object>
  </resources>
  <build>
    <item objectid="1"/>
  </build>
</model>`;

    const modelSettingsXml = `<?xml version="1.0" encoding="UTF-8"?>
<config>
  <object id="1">
    <metadata key="name" value="${label}"/>
    <metadata key="extruder" value="1"/>
    ${configPartsXml}
  </object>
  <plate>
    <metadata key="plater_id" value="1"/>
    <metadata key="plater_name" value="Urn Assembly"/>
    <model_instance>
      <metadata key="object_id" value="1"/>
      <metadata key="instance_id" value="0"/>
    </model_instance>
  </plate>
</config>`;

    const projectSettingsJson = JSON.stringify({
      filament_colour: [colBodyHex, colLidHex, colTextHex, '#FFFFFF']
    });

    const contentTypesXml = `<?xml version="1.0" encoding="UTF-8"?>
<Types xmlns="${nsContentTypes}">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/>
  <Default Extension="config" ContentType="text/xml"/>
</Types>`;

    const relsXml = `<?xml version="1.0" encoding="UTF-8"?>
<Relationships xmlns="${nsRels}">
  <Relationship Target="/3D/3dmodel.model" Id="rel0" Type="${nsRelModel}"/>
</Relationships>`;

    downloadBlob(`${label}.3mf`, makeZipBlob([
      { name: '[Content_Types].xml', data: enc.encode(contentTypesXml) },
      { name: '_rels/.rels', data: enc.encode(relsXml) },
      { name: '3D/3dmodel.model', data: enc.encode(modelXml) },
      { name: 'Metadata/model_settings.config', data: enc.encode(modelSettingsXml) },
      { name: 'Metadata/project_settings.config', data: enc.encode(projectSettingsJson) }
    ]));
  } catch (err) { alert('3MF Export Error: ' + err.message); }
}
