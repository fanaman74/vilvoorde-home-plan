import * as THREE from 'three';

// Deterministic, local surface maps. One canvas per finish and shared
// materials keep memory use independent of the number of floorboards.
function seeded(seed) {
  return () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}

function surface(kind) {
  const rand=seeded(457);
  const c=document.createElement('canvas');
  const w=c.width=kind==='oak'?512:256, h=c.height=kind==='oak'?1024:256;
  const g=c.getContext('2d');
  const image=g.createImageData(w,h);
  const tile = kind==='slate', wood=kind==='oak', lawn=kind==='grass';
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    let n=rand()-.5;
    let v=241+13*n;
    if (wood) {
      const strip=Math.floor(x/64), along=(y+strip*237)%512;
      const dx=x%64-30, dy=(y+strip*137)%389-136;
      const knot=Math.hypot(dx,dy*.28);
      const phase=x*.48+1.4*Math.sin(y*.018+strip)+
        6*Math.exp(-knot*.08)*Math.sin(dx*.16)+.45*Math.sin(y*.073+x*.09);
      v=222+12*Math.sin(phase)+5*Math.sin(phase*3.1)+14*n-
        7*((strip*13+Math.floor((y+strip*237)/512))%5)-
        38*Math.exp(-knot*.095)- (x%64===0||along===0 ? 56:0);
    } else if (tile) {
      v=227+n*27+5*Math.sin(x*.09+Math.sin(y*.12))+3*Math.sin((x+y)*.14);
    } else if (kind==='linen') {
      v=232+22*n+((x%4<2)===(y%4<2)?10:-10);
    } else if (lawn) {
      v=209+70*n+10*Math.sin(x*.074)*Math.sin(y*.049);
    }
    const p=(y*w+x)*4;
    image.data[p]=v;
    image.data[p+1]=wood?v*.97:v;
    image.data[p+2]=wood?v*.91:v;
    image.data[p+3]=255;
  }
  g.putImageData(image,0,0);
  const tex=new THREE.CanvasTexture(c);
  tex.colorSpace=THREE.SRGBColorSpace;
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  tex.anisotropy=4;
  if (wood) tex.repeat.set(.74,.32);
  if (lawn) tex.repeat.set(.74,.74);
  if (tile) tex.repeat.set(1.7,1.7);
  return tex;
}

export function finishSurfaces(root) {
  const maps={}, cache=new Map();
  function use(o,kind,roughness,bump,color=o.material.color,metalness=0) {
    const key=[kind,color.getHex(),roughness,metalness,bump].join('/');
    if (!cache.has(key)) {
      const map=kind ? (maps[kind] ??= surface(kind)) : null;
      const material=new THREE.MeshStandardMaterial({color,map,roughness,metalness});
      if (map && bump) { material.bumpMap=map; material.bumpScale=bump; }
      cache.set(key,material);
    }
    o.material=cache.get(key);
  }
  const oak=new THREE.Color('#dabb94'), ash=new THREE.Color('#c7c3b9');
  root.traverse(o=>{
    if(!o.isMesh || o.material.transparent) return;
    const n=o.name;
    if (/flooring$/.test(n)) {
      if (/Hall|Kitchen|Bathroom/.test(n)) use(o,'slate',.56,.006);
      else use(o,'oak',.51,.005,n.includes('Attic')?ash:oak);
    } else if (/Dining table|Desk top|Timber door|Dark exposed|Curved arch|Hall tread|Hall riser|Attic connection .*tread/.test(n)) use(o,'oak',.48,.004);
    else if (/Duvet|Pillow|Seat cushion|Scatter cushion|Chaise|^Sofa|^Armrest|^Seat$|^Chair back|rug$|runner$|Fabric bin/i.test(n)) use(o,'linen',.94,.008);
    else if (/Main garden lawn|Garden ground/.test(n)) use(o,'grass',.99,.016);
    else if (/countertop|Shower tray|paving$|patio paving|excavated slab/.test(n)) use(o,'slate',.48,.004);
    else if (/Handle|Stainless|Kitchen tap|Basin tap|Mixer|Shower riser|Shower head/.test(n)) use(o,null,.28,0,o.material.color,.48);
    else if (n.endsWith(' masonry') && !o.material.map) use(o,'plaster',.88,.002);
    else if (/Cabinet door|Dishwasher|Fridge body|Vanity basin|Bath rim/.test(n)) use(o,null,.32,0);
  });
}

const moods={
  day:     {sun:0xffe6c6, power:3.85, angle:[-8,14,7], sky:0xd9e9ff, bounce:2.05, rim:1.04, lamps:.42, bg:0x162322, horizon:'#ebf1ef', zenith:'#739ec9'},
  evening: {sun:0xffb068, power:3.35, angle:[-12,5,-8], sky:0xb8c9f0, bounce:1.10, rim:.48, lamps:3.65, bg:0x272326, horizon:'#f8c7a6', zenith:'#5e6892'},
  night:   {sun:0x8fb8ff, power:.46, angle:[10,16,-7], sky:0x9ab8e7, bounce:.46, rim:.24, lamps:6.25, bg:0x101821, horizon:'#465473', zenith:'#0b172e'},
};

function skyMap(mood) {
  const c=document.createElement('canvas');
  c.width=1024; c.height=512;
  const ctx=c.getContext('2d'),rand=seeded(539);
  const grad=ctx.createLinearGradient(0,0,0,280);
  grad.addColorStop(0,mood.zenith);grad.addColorStop(.95,mood.horizon);
  grad.addColorStop(1,'#667155');ctx.fillStyle=grad;ctx.fillRect(0,0,1024,512);
  if (mood===moods.night) {
    ctx.fillStyle='#fffbec';
    for(let i=0;i<320;i++)ctx.fillRect(rand()*1024,rand()*218,1,1);
  }
  for(let i=0;i<3;i++){
    ctx.fillStyle=['#758978','#526954','#344d3b'][i];
    for(let x=0;x<1024;x+=2){
      const y=246+i*8+9*Math.sin(x*Math.PI/128+2*i)+3*Math.cos(x*Math.PI/16)+rand()*5;
      ctx.fillRect(x,y,2,512-y);
    }
  }
  const map=new THREE.CanvasTexture(c);
  map.colorSpace=THREE.SRGBColorSpace;
  return map;
}

export function lightStudy(scene,hemi,sun,fill) {
  const lamps = [];
  for(let i=0;i<6;i++) {
    const lamp=new THREE.PointLight(0xffd5a5,0,4.9,2);
    scene.add(lamp); lamps.push(lamp);
  }
  const sky=new THREE.Mesh(new THREE.SphereGeometry(74,48,32),
    new THREE.MeshBasicMaterial({side:THREE.BackSide,depthWrite:false,toneMapped:false}));
  sky.renderOrder=-2;
  scene.add(sky,sun.target);
  const skies={};
  // Approximate ceiling surfaces are for the eye-level preview only.
  const ceiling=new THREE.Group();
  scene.add(ceiling);
  const paint=new THREE.MeshStandardMaterial({color:0xf2eee6,roughness:.92});
  function panel(w,d,x,y,z,rotation=0){
    const object=new THREE.Mesh(new THREE.BoxGeometry(w,.045,d),paint);
    object.position.set(x,y,z);object.rotation.z=rotation;
    object.castShadow=true;object.receiveShadow=true;ceiling.add(object);return object;
  }
  const slab=panel(7.44,9.42,3.72,2.7,-4.71);
  const annex=panel(2.28,1.94,6.21,2.63,-10.39);
  const loft=[panel(4.2,9.42,1.96,2.12,-4.71,.51),panel(4.2,9.42,5.48,2.12,-4.71,-.51)];
  // Fill the two gables and the angled bay above the low perimeter walls.
  function gable(points) {
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(points.flat(),3));
    geometry.setIndex([0,1,2,0,2,3]);
    geometry.computeVertexNormals();
    const surface=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({
      color:0xf2eee6,side:THREE.DoubleSide,roughness:.92,
    }));
    surface.castShadow=surface.receiveShadow=true;
    loft.push(surface);
    ceiling.add(surface);
  }
  for(const z of [-9.30,-.14]){
    const x=z < -1 ? .14 : 1.45;
    gable([[x,1.06,z],[3.72,1.06,z],[3.72,3.16,z],[x,1.14+(x-.14)*.56,z]]);
    gable([[3.72,1.06,z],[7.28,1.06,z],[7.28,1.14,z],[3.72,3.16,z]]);
  }
  gable([[.14,1.06,-1.82],[1.45,1.06,-.14],[1.45,1.88,-.14],[.14,1.14,-1.82]]);
  const roomLights={
    ground:[['Dining',2.45,-2.36],['Lounge',2.07,-6.98],['Kitchen',5.73,-7.59],['Hall',5.72,-2.1],['Utility / WC',6.15,-10.2],['Patio',2.17,-10.7]],
    first:[['Bedroom',2.17,-7.04],['Blue room',5.74,-7.68],['Red room',2.37,-2.68],['Bathroom',5.89,-1.62],['Landing',5.31,-4.54]],
    attic:[['Loft',2.8,-6.3],['Desk',5.15,-7.55],['Truss',3.3,-2.1]],
    basement:[['Storage',5.7,-7.65],['Utilities',5.47,-3.47]],
    garden:[['Patio',2.1,-10.5],['Lawn',3.55,-14],['Outbuilding',4.02,-15.86],['Store',4.95,-18.68],['Drive',2,-26],['Garage',5.75,-25]],
  };
  return (key,id,walking,plan,sensors)=>{
    const mood=moods[key] || moods.day;
    const outside=id==='garden' || id==='all';
    const targetZ=id==='garden'?-18:id==='all'?-13:-5;
    const reach=id==='all'?23:outside?16:walking?13:9;
    const targetY=id==='all'?3:0;
    scene.background.setHex(mood.bg);
    sun.target.position.set(3.7,targetY,targetZ);
    sun.position.copy(sun.target.position).add(new THREE.Vector3(...mood.angle).normalize().multiplyScalar(33));
    sun.color.setHex(mood.sun);sun.intensity=plan ? 2.45 : mood.power;
    sun.castShadow=!plan;
    Object.assign(sun.shadow.camera,{left:-reach,right:reach,top:reach,bottom:-reach,near:.5,far:68});
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias=.018;sun.shadow.radius=2;
    hemi.color.setHex(mood.sky);hemi.intensity=plan ? 2.85 : mood.bounce;
    fill.intensity=mood.rim;
    sky.visible=ceiling.visible=walking;
    if (walking) {
      sky.material.map=skies[key]??=skyMap(mood);
      sky.material.needsUpdate=true;
      sky.material.color.setScalar(key==='night' ? .36 : 1);
      slab.visible=id!=='attic';
      slab.position.y=id==='basement'?2.45:2.7;
      annex.visible=id==='ground'||id==='garden';
      loft.forEach(o=>o.visible=id==='attic');
    }
    const positions=roomLights[id]||[];
    lamps.forEach((lamp,i)=>{
      const spot=positions[i];
      lamp.visible=!!spot && !plan;
      if(!spot)return;
      const [name,x,z]=spot;
      lamp.position.set(x,id==='attic'?1.94:2.24,z);
      const reading=sensors[name]?.light;
      lamp.intensity = reading===undefined ? mood.lamps : reading*7;
    });
  };
}
