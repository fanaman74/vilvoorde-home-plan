import * as THREE from 'three';

// Eye positions in metres and the point to look towards. The garden and
// the ground floor share the same plane. Storeys connect via the floor tabs.
export const stops = {
  ground: [
    ['Arch', 1.84, -4.13, 2.22, -8.25],
    ['Dining', 2.51, -4.59, 2.2, -1.4],
    ['Lounge', 1.83, -6.12, 3.42, -7.58],
    ['Kitchen', 5.41, -6.38, 6.14, -8.52],
    ['Hall', 5.65, -1.18, 5.74, -5.3],
    ['Patio', 1.97, -10.37, 2.4, -18.3],
  ],
  first: [
    ['Bedroom', 2.55, -5.78, 2.2, -8.12],
    ['Blue room', 5.69, -6.74, 5.15, -8.61],
    ['Red room', 2.7, -4.27, 2.04, -1.46],
    ['Bathroom', 5.56, -2.72, 6.04, -.8],
  ],
  attic: [
    ['Loft', 2.03, -3.27, 2.66, -8.02],
    ['Desk', 4.12, -6.68, 6.18, -7.48],
    ['Truss', 3.94, -2.05, 3.68, -4.71],
  ],
  basement: [
    ['Utilities', 5.59, -1.39, 5.75, -5.41],
    ['Storage', 5.88, -7, 4.61, -8.51],
  ],
  garden: [
    ['Patio', 1.97, -10.37, 2.4, -18.3],
    ['Lawn', 1.79, -16.8, 2.08, -10.3],
    ['Path', 3.68, -12.02, 4.1, -17.31],
    ['Rear garden', 2.49, -21.48, 5.46, -19.9],
  ],
};

const isGround = id => id === 'garden' || id === 'ground';
const solid = / masonry$|^Sofa base$|^Chaise$|^Bed frame$|^Dining table$|^Seat$|^Desk top$|^Hutch base|^Chimney breast|chimney breast$|^Pellet stove$|^Green pantry module$|^Sink base$|^Dishwasher$|^Kitchen (corner|base drawer unit)$|^Fridge body$|^Oven microwave tall housing$|^Entrance shoe cupboard$|^Cube shelf horizontal$|wardrobe|^TV console$|^Bath apron$|^Shower tray$|^Vanity basin$|^Toilet seat$|^Patio (low brick|brick pier|waste bin)|^Washing machine body|^White truss boxed plinth$|^White truss vertical$|^Rear fence brick plinth$|^Hall tread |^Cellar stair tread |^Cellar door leaf|^Attic .*cupboard$|^Attic chest$|^Attic cube shelf$|^Attic bedside drawers$|^Bedside chest$|^Low TV bench$|^Blue cube horizontal$|^Red bedroom chest$|^Back$|^Living low printer cupboard$|^Blue cube back$|^Coat niche back$|^White shoe rack shelf$/i;

function footprint(o) {
  o.geometry.computeBoundingBox();
  const {min:a,max:b} = o.geometry.boundingBox;
  if (new THREE.Vector3(0,a.y,0).applyMatrix4(o.matrixWorld).y > 1.76) return null;
  const p = [[a.x,a.z],[b.x,a.z],[b.x,b.z],[a.x,b.z]].map(([x,z]) =>
    new THREE.Vector3(x,0,z).applyMatrix4(o.matrixWorld));
  const ux = p[1].x-p[0].x, uz = p[1].z-p[0].z, w = Math.hypot(ux,uz);
  if (!w) return null;
  return { x:(p[0].x+p[2].x)/2, z:(p[0].z+p[2].z)/2,
    hx:w/2, hz:Math.hypot(p[2].x-p[1].x,p[2].z-p[1].z)/2, c:ux/w, s:uz/w,
    wall:o.name.endsWith(' masonry') };
}

// Intersect a circular footprint with oriented rectangles. Use small steps
// and allow sliding along a blocked axis, even at a low frame rate.
export function walkable(id, solids, x, z) {
  const within = (l,r,back,front) => x>=l && x<=r && z>=back && z<=front;
  if (id === 'basement') {
    if (!within(4.44,6.99,-9,-.47) || within(4.35,5.2,-5.75,-4.95)) return false;
  } else if (isGround(id) && z < -9.0) {
    const throughDoors = within(1.71,2.77,-9.66,-9) || within(4.39,4.81,-9.66,-9);
    const utility = within(4.36,7,-11.05,-9.61);
    const patio = within(.28,4.81,-11.48,-9.6);
    const lawn = within(.23,4.06 + Math.max(0,-z-11.75)*.074,-17.85,-11.43);
    const rear = within(.14,4.9,-19.95,-17.85) || within(.14,5.49,-22.85,-19.95);
    if (!(throughDoors || utility || patio || lawn || rear)) return false;
  } else {
    if (!within(.4,7.01,-9.03,-.39) || x < 1.78 + z*.79) return false;
    if (id === 'ground' && within(5.83,7.3,-5.9,-3.12)) return false;
    if (id === 'first' && within(5.395,7.3,-5.86,-3.28)) return false;
    if (id === 'attic' && (x < 1.72 || x > 5.78 || within(4.45,7.4,-6.06,-2.87))) return false;
  }
  // A slightly smaller camera buffer lets the eye round the bathroom jamb
  // on the landing while remaining on the solid side of the stair opening.
  const radius = id === 'first' && within(4.88,5.72,-3.56,-2.91) ? .14 : .17;
  for (const b of solids) {
    const dx = x-b.x, dz = z-b.z;
    const px = Math.max(0, Math.abs(dx*b.c+dz*b.s)-b.hx);
    const pz = Math.max(0, Math.abs(dz*b.c-dx*b.s)-b.hz);
    if (px*px+pz*pz < radius*radius) return false;
  }
  return true;
}

export function createTour(canvas, root, redraw) {
  const eye = new THREE.PerspectiveCamera(67,1,.045,110);
  const keys = new Set(), touches = new Map();
  const jump = document.querySelector('#jump');
  const pad = document.querySelector('#pad');
  let id = null, yaw = 0, pitch = -.15, held = null, last = null, solids = [];
  const allowed = (x,z) => walkable(id,solids,x,z);
  const orient = () => eye.rotation.set(pitch,yaw,0,'YXZ');
  function stop() {
    keys.clear(); touches.clear(); held = null; last = null;
  }
  function jumpTo(index) {
    const spot = stops[id]?.[index];
    if (!spot) return;
    stop();
    const [,x,z,tx,tz] = spot;
    eye.position.set(x, id === 'basement' ? 1.53 : 1.58, z);
    yaw = Math.atan2(x-tx,z-tz);
    pitch = -.15;
    orient();
    jump.value = String(index);
    redraw();
  }
  function refresh() {
    if (!id) return;
    root.updateMatrixWorld(true);
    solids = [];
    root.traverseVisible(o => {
      if (!o.isMesh || !solid.test(o.name)) return;
      if (o.name.endsWith(' masonry') && o.position.y > .55) return;
      const shape = footprint(o);
      if (shape) solids.push(shape);
    });
    if (!allowed(eye.position.x,eye.position.z)) jumpTo(0);
  }
  function enter(floor) {
    stop();
    id = floor;
    pad.hidden = jump.hidden = !id;
    if (!id) return;
    jump.replaceChildren(...stops[id].map(([label],i) => new Option(label,String(i))));
    jumpTo(0);
    refresh();
  }
  function move(dx,dz) {
    const pos = eye.position;
    const n = Math.max(1, Math.ceil(Math.hypot(dx,dz)/.06));
    for (let i=0;i<n;i++) {
      if (allowed(pos.x+dx/n,pos.z)) pos.x+=dx/n;
      if (allowed(pos.x,pos.z+dz/n)) pos.z+=dz/n;
    }
  }
  function tick(time) {
    if (!id || (!keys.size && !touches.size)) { last=null; return; }
    const dt = last === null ? 1/60 : Math.min(.05,Math.max(0,(time-last)/1000));
    last=time;
    const down = (...codes) => codes.some(k=>keys.has(k) || [...touches.values()].includes(k)) ? 1 : 0;
    const f = down('KeyW','ArrowUp')-down('KeyS','ArrowDown');
    const r = down('KeyD')-down('KeyA');
    yaw += (down('ArrowLeft','KeyQ')-down('ArrowRight','KeyE'))*dt*1.72;
    const stride = 1.55*dt / Math.max(1,Math.hypot(f,r));
    orient();
    move((r*Math.cos(yaw)-f*Math.sin(yaw))*stride,(-f*Math.cos(yaw)-r*Math.sin(yaw))*stride);
    redraw();
  }

  window.addEventListener('keydown', e => {
    if (!id || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    if (!/^(Key[WASDQE]|Arrow(Up|Down|Left|Right))$/.test(e.code)) return;
    e.preventDefault();
    keys.add(e.code);
    redraw();
  });
  window.addEventListener('keyup', e => keys.delete(e.code));
  window.addEventListener('blur',stop);
  document.addEventListener('visibilitychange',stop);
  jump.addEventListener('change',()=>{ jumpTo(Number(jump.value)); jump.blur(); });
  canvas.addEventListener('pointerdown', e => {
    if (!id || held || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    held = {id:e.pointerId,x:e.clientX,y:e.clientY};
  });
  canvas.addEventListener('pointermove', e => {
    if (!id || held?.id !== e.pointerId) return;
    yaw -= (e.clientX-held.x)*.005;
    pitch = Math.max(-1.22,Math.min(1.16,pitch-(e.clientY-held.y)*.005));
    held.x=e.clientX; held.y=e.clientY;
    orient(); redraw();
  });
  const release = e => {
    touches.delete(e.pointerId);
    if (e.pointerId === held?.id) held=null;
  };
  pad.addEventListener('pointerdown', e => {
    const key=e.target.closest('button')?.dataset.move;
    if (!id || !key) return;
    e.preventDefault();
    pad.setPointerCapture(e.pointerId);
    touches.set(e.pointerId,key); redraw();
  });
  pad.addEventListener('click', e => {
    if (!id || e.detail !== 0) return;
    const code=e.target.closest('button')?.dataset.move;
    if (!code) return;
    const step = code==='KeyW' ? .26 : code==='KeyS' ? -.26 : 0;
    yaw+=code==='ArrowLeft' ? .25 : code==='ArrowRight' ? -.25 : 0;
    orient(); move(-Math.sin(yaw)*step,-Math.cos(yaw)*step); redraw();
  });
  for (const target of [canvas,pad]) {
    for (const event of ['pointerup','pointercancel','lostpointercapture']) target.addEventListener(event,release);
  }
  return {eye, enter, jumpTo, refresh, stop, tick, allowed, move,
    get walls(){return solids.filter(b=>b.wall);}, get yaw(){return yaw;}};
}
