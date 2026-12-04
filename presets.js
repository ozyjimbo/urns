const PRINTERS = {
  bambu_a2l: { name: 'Bambu Lab A2L (4-Col)', x: 330, y: 320, z: 325 },
  snapmaker_u1: { name: 'Snapmaker U1 (7-Col)', x: 270, y: 270, z: 270 }
};

const FAMILIES = {
  classic: [
    ['classic_urn', 'Classic Grecian Urn'],
    ['royal_urn', 'Royal Footed Urn'],
    ['imperial_vase', 'Imperial High-Shoulder'],
    ['teardrop', 'Teardrop Memorial'],
    ['bulbous', 'Wide Shoulder Vase'],
    ['ginger_jar', 'Ginger Jar Temple'],
    ['baluster', 'Traditional Baluster'],
    ['ovoid', 'Smooth Ovoid']
  ],
  amphora: [
    ['jeannie_bottle', 'Jeannie / Genie Bottle'],
    ['amphora', 'Tapered Amphora'],
    ['amphora_tall', 'Slender Neck Amphora'],
    ['chalice', 'Pedestal Chalice'],
    ['trophy_cup', 'Memorial Trophy Cup'],
    ['goblet', 'Memorial Goblet'],
    ['krater', 'Wide Bell Krater'],
    ['pelike', 'Low-Bellied Pelike'],
    ['ewer', 'Classic Pitcher Silhouette']
  ],
  hourglass: [
    ['hourglass_classic', 'Classic Hourglass'],
    ['hourglass_eggtimer', 'Slim Eggtimer'],
    ['hourglass_wide', 'Wide Bulb Hourglass'],
    ['hourglass_waisted', 'Pinched Waist Timer'],
    ['hourglass_double_dome', 'Double Dome Timer'],
    ['hourglass_teardrop', 'Teardrop Bulb Timer'],
    ['hourglass_fluted', 'Fluted Column Timer']
  ],
  modern: [
    ['cylinder', 'Minimalist Cylinder'],
    ['tapered', 'Modern Tapered'],
    ['reverse_taper', 'Inverted Tapered'],
    ['octagonal', 'Octagonal Faceted'],
    ['hexagonal', 'Hexagonal Faceted'],
    ['ribbed', 'Fluted / Ribbed Column'],
    ['twisted', 'Spiral Twisted Column'],
    ['celtic_knot', 'Celtic Braided Column'],
    ['stepped_modern', 'Tiered Modern Cylinder']
  ],
  architectural: [
    ['box', 'Rectangular Keepsake Box'],
    ['treasure_chest', 'Domed Treasure Chest'],
    ['columbarium', 'Columbarium Niche'],
    ['coffin', 'Traditional Casket'],
    ['book', 'Memorial Book Volume'],
    ['bible_stack', 'Stacked Volumes'],
    ['pyramid', 'Stepped Pyramid'],
    ['obelisk', 'Memorial Obelisk'],
    ['aztec_temple', 'Stepped Sanctuary'],
    ['birdhouse', 'Garden Birdhouse Sanctuary']
  ],
  spiritual: [
    ['egyptian_canopic', 'Egyptian Canopic Jar'],
    ['lotus', 'Lotus Blossom'],
    ['bell', 'Memorial Bell'],
    ['pagoda_urn', 'Tiered Pagoda Vessel'],
    ['stupa', 'Sacred Stupa'],
    ['chalice_cross', 'Sanctuary Pedestal'],
    ['lantern', 'Memorial Lantern'],
    ['angel_wing', 'Sculpted Wing Curve']
  ],
  keepsake: [
    ['mini_round', 'Mini Keepsake Round'],
    ['heart_profile', 'Swelled Heart Profile'],
    ['tealight_urn', 'Tealight Candle Urn'],
    ['pocket_token', 'Low-Profile Keepsake'],
    ['pendant_vase', 'Miniature Bud Urn']
  ],
  nature: [
    ['acorn', 'Woodland Acorn'],
    ['pinecone', 'Textured Pinecone'],
    ['tree_trunk', 'Oak Trunk Silhouette'],
    ['tulip', 'Tulip Bud'],
    ['gourd', 'Double Gourd'],
    ['pebble', 'River Stone Pebble']
  ]
};
function getRadius(t, preset, rBase, rRim) {
  const s = Math.sin(t * Math.PI);
  if (preset === 'classic_urn') return rBase + (rRim - rBase) * Math.pow(t, 0.75) + s * rRim * 0.24 - Math.pow(t, 4) * rRim * 0.14;
  if (preset === 'royal_urn') return (t < 0.14 ? rBase * (1 - t * 2.2) : rBase * 0.7 + s * rRim * 0.36) + (rRim - rBase) * t * 0.35;
  if (preset === 'imperial_vase') return rBase * 0.78 + Math.sin(Math.pow(t, 0.6) * Math.PI) * rRim * 0.44;
  if (preset === 'teardrop') return Math.max(10, Math.sin(Math.pow(t, 0.65) * Math.PI) * rRim * 1.05 + (1 - t) * rBase * 0.35);
  if (preset === 'bulbous') return rBase + Math.sin(t * Math.PI * 0.85) * rRim * 0.38;
  if (preset === 'ginger_jar') return rBase * 0.82 + Math.sin(t * Math.PI * 0.92) * rRim * 0.42;
  if (preset === 'baluster' || preset === 'ewer') return rBase * 0.76 + Math.sin(t * Math.PI * 1.15) * rRim * 0.35 + t * (rRim - rBase) * 0.3;
  if (preset === 'ovoid' || preset === 'pebble') return Math.max(14, rBase * 0.65 + s * rRim * 0.48);
  if (preset === 'jeannie_bottle') {
    if (t < 0.12) return rBase * (1 - (t / 0.12) * 0.45);
    if (t < 0.48) return rBase * 0.55 + Math.sin(((t - 0.12) / 0.36) * Math.PI) * rRim * 0.58;
    if (t < 0.76) return rBase * 0.48 + Math.sin(((t - 0.48) / 0.28) * Math.PI) * rRim * 0.42;
    return rBase * 0.48 + ((t - 0.76) / 0.24) * (rRim * 0.72 - rBase * 0.48);
  }
  if (preset === 'amphora' || preset === 'amphora_tall') return rBase * 0.68 + Math.sin(Math.pow(t, 0.78) * Math.PI) * rRim * 0.62 + t * (rRim - rBase) * 0.42;
  if (preset === 'chalice' || preset === 'goblet' || preset === 'chalice_cross') return t < 0.24 ? rBase * (1 - t * 1.8) : (rBase * 0.56 + Math.pow((t - 0.24) / 0.76, 0.7) * (rRim - rBase * 0.56));
  if (preset === 'trophy_cup') return t < 0.22 ? rBase * (1 - t * 2.1) : (rBase * 0.48 + Math.pow((t - 0.22) / 0.78, 1.25) * (rRim * 1.15 - rBase * 0.48));
  if (preset === 'krater') return rBase * 0.65 + Math.pow(t, 1.35) * (rRim * 1.12 - rBase * 0.65);
  if (preset === 'pelike') return rBase * 0.95 + Math.sin(Math.pow(t, 1.3) * Math.PI) * rRim * 0.35 - t * rBase * 0.22;
  if (preset === 'hourglass_classic' || preset === 'hourglass_fluted') return (rBase * (1 - t) + rRim * t - Math.pow(s, 1.4) * Math.min(rBase, rRim) * 0.68) + (preset === 'hourglass_fluted' ? Math.sin(t * Math.PI * 12) * 1.5 : 0);
  if (preset === 'hourglass_eggtimer') return (rBase * (1 - t) + rRim * t) * (1 - 0.76 * Math.pow(s, 1.8));
  if (preset === 'hourglass_wide' || preset === 'hourglass_teardrop') return rBase + Math.cos(t * Math.PI * 2) * rRim * 0.18 - Math.pow(s, 2.2) * rRim * 0.65;
  if (preset === 'hourglass_waisted') return (rBase * (1 - t) + rRim * t) * (1 - 0.82 * Math.pow(s, 3.0));
  if (preset === 'hourglass_double_dome') return (rBase * (1 - t) + rRim * t) * (0.45 + 0.55 * Math.abs(Math.cos(t * Math.PI)));
  if (preset === 'reverse_taper') return rRim + (rBase - rRim) * t;
  if (preset === 'ribbed' || preset === 'pinecone') return rBase + (rRim - rBase) * t + Math.sin(t * Math.PI * 12) * 2.4;
  if (preset === 'celtic_knot') return rBase + (rRim - rBase) * t + Math.sin(t * Math.PI * 8) * 3.0;
  if (preset === 'stepped_modern' || preset === 'pagoda_urn') return rBase * (1 - Math.floor(t * 5) * 0.11);
  if (preset === 'pyramid') return Math.max(14, rBase * (1 - t * 0.72));
  if (preset === 'obelisk') return Math.max(12, rBase * (1 - t * 0.55));
  if (preset === 'aztec_temple' || preset === 'stupa') return rBase * (1 - Math.floor(t * 4) * 0.14);
  if (preset === 'birdhouse') return t < 0.68 ? rBase : Math.max(12, rBase * (1 - (t - 0.68) / 0.32 * 0.82));
  if (preset === 'egyptian_canopic') return rBase * 0.74 + Math.pow(t, 0.55) * (rRim * 1.12 - rBase * 0.74) - (t > 0.82 ? ((t - 0.82) / 0.18) * rRim * 0.16 : 0);
  if (preset === 'lotus' || preset === 'tulip') return rBase * 0.78 + Math.sin(t * Math.PI) * rRim * 0.34 + Math.sin(t * Math.PI * 5) * 2.5;
  if (preset === 'bell') return rBase * (1 - Math.pow(t, 0.65) * 0.42) + Math.pow(1 - t, 3) * rBase * 0.22;
  if (preset === 'heart_profile' || preset === 'angel_wing') return rBase * 0.75 + Math.sin(Math.pow(t, 0.7) * Math.PI) * rRim * 0.45;
  if (preset === 'lantern' || preset === 'tealight_urn') return rBase + Math.sin(t * Math.PI) * rRim * 0.28;
  if (preset === 'acorn') return t < 0.72 ? Math.sin((t / 0.72) * Math.PI * 0.65) * rRim : rRim * 1.06 * (1 - (t - 0.72) / 0.28);
  if (preset === 'tree_trunk') return rBase * (1.08 - t * 0.18) + Math.sin(t * Math.PI * 7) * 1.8;
  if (preset === 'gourd') return rBase * 0.8 + Math.abs(Math.sin(t * Math.PI * 2)) * rRim * 0.36;
  return rBase + (rRim - rBase) * t;
}
function populatePresets(autoRebuild) {
  const fam = document.getElementById('shapeFamily').value;
  const sel = document.getElementById('shapePreset');
  sel.innerHTML = '';
  (FAMILIES[fam] || FAMILIES.classic).forEach(([id, label]) => {
    const opt = document.createElement('option');
    opt.value = id; opt.textContent = label;
    sel.appendChild(opt);
  });
  const isHg = fam === 'hourglass';
  document.getElementById('hgCard').style.display = isHg ? 'flex' : 'none';
  document.getElementById('solidCore').checked = isHg;
  if (autoRebuild && typeof rebuildAll === 'function') rebuildAll();
}

function autoSizeFromBag() {
  const bW = +document.getElementById('bagW').value || 110;
  const bD = +document.getElementById('bagD').value || 95;
  const bH = +document.getElementById('bagH').value || 135;
  const wallT = +document.getElementById('wallT').value || 4.2;
  const reqRim = Math.ceil(Math.max(bW, bD) + 8 + wallT * 4);
  document.getElementById('rimD').value = reqRim;
  document.getElementById('baseD').value = Math.ceil(reqRim * 0.78);
  document.getElementById('totalH').value = Math.ceil(bH + wallT + 30);
  rebuildAll();
}

function autoSizeFromKg() {
  const kg = +document.getElementById('ashKg').value || 1.2;
  const wallT = +document.getElementById('wallT').value || 4.2;
  const innerR = Math.cbrt((kg * 1150000) / (Math.PI * 2.1));
  document.getElementById('rimD').value = Math.ceil((innerR + wallT) * 2 + 6);
  document.getElementById('baseD').value = Math.ceil((innerR + wallT) * 1.65);
  document.getElementById('totalH').value = Math.ceil(innerR * 2.1 + wallT + 28);
  rebuildAll();
}
