import * as THREE from 'three';
export { FLAT } from './flat.js';
// turn every toon material of a character into: flat colour, one crisp shadow tone, thin brown outline
export function flatten(a){const seen=new Set();const sh=new THREE.Color().setRGB(.52,.50,.66);const roots=[a.g,a.sword,a.saya,...a.cloths.map(c=>c.mesh),...a.strands.map(c=>c.mesh)].filter(Boolean);
  for(const r of roots)r.traverse(o=>{if(!o.isMesh)return;for(const m of [].concat(o.material)){if(!m||seen.has(m)||!m.isMToonMaterial)continue;seen.add(m);
    m.outlineColorFactor&&m.outlineColorFactor.set(0x24120f);m.outlineLightingMixFactor=0;if(m.isOutline){m.outlineWidthFactor=Math.max(m.outlineWidthFactor||0,.0011);continue}
    const n=m.name||'';const face=/Face/i.test(n),eye=/Eye|Brow|Mouth|Highlight|lash|line/i.test(n);
    if(m.map)m.shadeMultiplyTexture=m.map;m.normalMap=null;m.shadingToonyFactor=.985;m.shadingShiftFactor=face?.30:-.04;m.giEqualizationFactor=1;m.shadeColorFactor.copy(m.color);if(!eye)m.shadeColorFactor.multiply(face||/Body/i.test(n)?new THREE.Color().setRGB(.74,.50,.50):sh);
    m.parametricRimColorFactor.set(0);m.rimMultiplyTexture=null;m.matcapTexture&&(m.matcapFactor.set(0));m.needsUpdate=true}})}
