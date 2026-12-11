import * as T from 'three';
import { SPAWN, SITES, createWorld } from './world';
import { createToki } from './toki';
import { makeAtmosphere } from './game-atmosphere';
import { makeEcho } from './game-echo';

export type GameQuality = 'alta' | 'media';
export type GamePosition = { x: number; z: number; yaw: number };
export type GameHud = { distance: number; bearing: number; heading: number; speed: number; near: boolean };
type Hooks = { hud: (s: GameHud) => void; bark: () => void; echo: (index: number) => void;
  save: (p: GamePosition) => void; pause: () => void };
type Init = { progress: number; position?: GamePosition; quality: GameQuality };
const clamp = T.MathUtils.clamp;
const WALK = 4.25, SPRINT = 7.15, NEAR = 4.05;
const compass = (a: number) => (a * 180 / Math.PI % 360 + 360) % 360;
const approach = (a: number, b: number, k: number, dt: number) => a + (b-a)*(-Math.expm1(-k*dt));
const currentSite = (p: number) => Number.isFinite(p) ? clamp(Math.trunc(p),0,SITES.length) : 0;
const movementKeys = new Set(['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight',
  'ShiftLeft','ShiftRight','Space','KeyE','Escape']);

function freeScene(scene: T.Scene) {
  const geometries = new Set<T.BufferGeometry>(), materials = new Set<T.Material>(), textures = new Set<T.Texture>();
  scene.traverse(obj => {
    const renderable = obj as T.Mesh;
    if (renderable.geometry) geometries.add(renderable.geometry);
    if (renderable.material) {
      const mats = Array.isArray(renderable.material) ? renderable.material : [renderable.material];
      mats.forEach(m => materials.add(m));
    }
    if (obj instanceof T.InstancedMesh) obj.dispose();
    if (obj instanceof T.SkinnedMesh) obj.skeleton.dispose();
    if (obj instanceof T.Light && 'shadow' in obj) (obj.shadow as T.LightShadow | null)?.dispose();
  });
  materials.forEach(m => {
    Object.values(m).forEach(v => { if (v instanceof T.Texture) textures.add(v); });
    if (m instanceof T.ShaderMaterial) Object.values(m.uniforms).forEach(({value}) => {
      if (value instanceof T.Texture) textures.add(value);
    });
    m.dispose();
  });
  geometries.forEach(g => g.dispose());
  textures.forEach(t => t.dispose());
  scene.clear();
}

export async function createGame(container: HTMLElement, hooks: Hooks, init: Init) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  const scene = new T.Scene();
  const cleanup = new AbortController();
  const signal = cleanup.signal;
  let resizeObserver: ResizeObserver | undefined;
  let frame = 0, disposed = false;
  const canvas = renderer.domElement;
  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    cleanup.abort();
    resizeObserver?.disconnect();
    freeScene(scene);
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }
  try {
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    Object.assign(canvas.style, { display:'block', width:'100%', height:'100%', touchAction:'none' });
    canvas.setAttribute('aria-label','Valle de la sierra: exploración en tercera persona');
    container.appendChild(canvas);

    const world = createWorld(scene);
    scene.updateMatrixWorld(true);
    // Restrict mesh raycasts to camera-blocking geometry, never grass/forest
    // batches. The walking surface itself is sampled analytically below.
    const solids: T.Object3D[] = [];
    scene.traverse(o => {
      if (!(o instanceof T.Mesh)) return;
      for (let p: T.Object3D | null = o; p; p = p.parent) {
        if (p.userData.cameraCollider || /cave|cueva|cavern|gruta/i.test(p.name)) {
          solids.push(o); break;
        }
      }
    });
    const toki = createToki();
    scene.add(toki.root);
    const atmo = makeAtmosphere(scene);
    const fx = makeEcho(scene,world.height);

    let progress = currentSite(init.progress), quality = init.quality;
    let paused = false, vY = 0, grounded = true, coyote = .10, jumpBuffer = 0, barkAge = 3;
    const saved = init.position;
    const spawn = saved && Number.isFinite(saved.x) && Number.isFinite(saved.z) &&
      world.passable(saved.x,saved.z) ? saved : SPAWN;
    const pos = new T.Vector3(spawn.x, world.height(spawn.x,spawn.z), spawn.z);
    let floorY = pos.y;
    let yaw = saved && spawn === saved && Number.isFinite(saved.yaw) ? saved.yaw : 0;
    let orbitYaw = yaw, orbitPitch = .245;
    let stickX=0, stickF=0, vx=0, vz=0, speed=0;
    const keys = new Set<string>();
    let dragId: number | null = null, dragX=0, dragY=0;
    const camera = new T.PerspectiveCamera(54, 1, .075, 400);
    const aim = new T.Vector3(), wish = new T.Vector3(), direction = new T.Vector3();
    const ray = new T.Raycaster(), hits: T.Intersection[] = [];
    let length = 5.85, aspect = 1;
    let elapsed = 0, previous = -1, nextHud = 0, nextSave = 2, nextShadow=0;
    let lastSave: GamePosition = { x:pos.x, z:pos.z, yaw };
    let adaptiveScale=1, frameCost=0, warmup=0;
    function resize() {
      const w=Math.max(1,container.clientWidth), h=Math.max(1,container.clientHeight);
      aspect=w/h; camera.aspect=aspect;
      camera.updateProjectionMatrix();
      const high=quality==='alta';
      const dpr=Math.min(window.devicePixelRatio || 1,high?1.55:1,Math.sqrt((high?1800000:900000)/(w*h)))*adaptiveScale;
      renderer.setPixelRatio(dpr);
      renderer.setSize(w,h,false);
      atmo.density(high,dpr);
    }
    function save(force = false) {
      const delta=Math.hypot(pos.x-lastSave.x,pos.z-lastSave.z);
      if (!force && delta<.075 && Math.abs(yaw-lastSave.yaw)<.045) return;
      lastSave={x:pos.x,z:pos.z,yaw};
      hooks.save({...lastSave});
      nextSave=elapsed+1.9;
    }
    function resetControls() {
      keys.clear(); stickX=0; stickF=0; vx=0; vz=0; speed=0; jumpBuffer=0;
      if (dragId!==null && canvas.hasPointerCapture(dragId)) canvas.releasePointerCapture(dragId);
      dragId=null;
      canvas.style.cursor='grab';
    }
    function setPaused(p: boolean) {
      if (disposed || paused===p) return;
      paused=p;
      resetControls();
      previous=-1;
      if (p) { cancelAnimationFrame(frame); save(true); }
      else if (!document.hidden) { nextHud=0; frame=requestAnimationFrame(tick); }
    }
    function location() {
      const site=SITES[progress];
      if (!site) return {distance:0,bearing:compass(-orbitYaw),near:false};
      const dx=site.x-pos.x, dz=site.z-pos.z, distance=Math.hypot(dx,dz);
      return {distance,bearing:compass(Math.atan2(dx,-dz)),near:distance<=NEAR};
    }
    function hud() {
      hooks.hud({...location(),heading:compass(-orbitYaw),speed});
      nextHud=elapsed+.10;
    }
    function setProgress(p: number) {
      if (disposed) return;
      progress=currentSite(p);
      fx.objective(SITES[progress]);
      hud();
    }
    function setQuality(q: GameQuality) {
      if (disposed || q===quality) return;
      quality=q; adaptiveScale=1; warmup=0; frameCost=0; resize();
      renderer.shadowMap.needsUpdate=true;
    }
    function setMove(x:number,forward:number) {
      if (disposed || paused) return;
      stickX=Number.isFinite(x)?clamp(x,-1,1):0; stickF=Number.isFinite(forward)?clamp(forward,-1,1):0;
    }
    function jump() {
      if (!disposed && !paused) jumpBuffer=.14;
    }
    function bark() {
      if (disposed || paused || barkAge<.42) return;
      barkAge=0;
      fx.pulse(pos);
      const resonating=location().near, index=progress;
      hooks.bark();
      if (resonating && !disposed) hooks.echo(index);
    }
    function keyDown(e:KeyboardEvent) {
      if (paused || disposed || e.altKey || e.ctrlKey || e.metaKey || !movementKeys.has(e.code)) return;
      if (e.target instanceof Element && e.target.closest('input,textarea,select,[contenteditable="true"]')) return;
      e.preventDefault();
      if (e.repeat || keys.has(e.code)) return;
      keys.add(e.code);
      if (e.code==='Space') jump();
      if (e.code==='KeyE') bark();
      if (e.code==='Escape') { setPaused(true); hooks.pause(); }
    }
    window.addEventListener('keydown',keyDown,{signal});
    window.addEventListener('keyup', e=>keys.delete(e.code),{signal});
    window.addEventListener('blur',()=>{resetControls(); if(!paused) save();},{signal});
    window.addEventListener('pagehide',()=>save(),{signal});
    document.addEventListener('visibilitychange',()=>{
      previous=-1;
      if(document.hidden) { cancelAnimationFrame(frame); resetControls(); if(!paused) save(); }
      else if(!paused) { cancelAnimationFrame(frame); frame=requestAnimationFrame(tick); }
    },{signal});
    canvas.style.cursor='grab';
    canvas.addEventListener('pointerdown', e=>{
      if (paused || dragId!==null || (e.pointerType==='mouse' && e.button!==0)) return;
      dragId=e.pointerId; dragX=e.clientX; dragY=e.clientY;
      canvas.setPointerCapture(e.pointerId); canvas.style.cursor='grabbing';
      e.preventDefault();
    },{signal});
    canvas.addEventListener('pointermove', e=>{
      if (paused || e.pointerId!==dragId) return;
      const k=e.pointerType==='touch'?.0062:.0048;
      orbitYaw-=clamp(e.clientX-dragX,-170,170)*k;
      orbitPitch=clamp(orbitPitch+(e.clientY-dragY)*k,-.10,.99);
      orbitYaw=Math.atan2(Math.sin(orbitYaw),Math.cos(orbitYaw));
      dragX=e.clientX; dragY=e.clientY;
    },{signal});
    const release=(e: PointerEvent)=>{
      if (dragId===e.pointerId) { dragId=null; canvas.style.cursor='grab'; }
    };
    canvas.addEventListener('pointerup',release,{signal});
    canvas.addEventListener('pointercancel',release,{signal});
    canvas.addEventListener('lostpointercapture',release,{signal});
    canvas.addEventListener('contextmenu',e=>e.preventDefault(),{signal});
    if ('ResizeObserver' in window) {
      resizeObserver=new ResizeObserver(()=>{ resize(); if(paused && !disposed) draw(0); });
      resizeObserver.observe(container);
    }
    window.addEventListener('resize',resize,{signal});

    function motion(dt:number) {
      const f=stickF+Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
      const x=stickX+Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
      const run=keys.has('ShiftLeft')||keys.has('ShiftRight');
      const norm=Math.max(1,Math.hypot(x,f)), gain=(run?SPRINT:WALK)/norm;
      const c=Math.cos(orbitYaw), s=Math.sin(orbitYaw), k=x===0&&f===0?18:12;
      vx=approach(vx,(x*c-f*s)*gain,k,dt);
      vz=approach(vz,(-x*s-f*c)*gain,k,dt);
      if (Math.abs(vx)+Math.abs(vz)<.012) vx=vz=0;
      if (vx!==0 || vz!==0) {
        const ox=pos.x, oz=pos.z, nx=ox+vx*dt, nz=oz+vz*dt;
        if (world.passable(nx,nz)) { pos.x=nx; pos.z=nz; }
        else {
          // Slide along either face, including diagonal boundaries and door jambs.
          if (world.passable(nx,oz)) pos.x=nx;
          if (world.passable(pos.x,nz)) pos.z=nz;
        }
        const dx=pos.x-ox, dz=pos.z-oz;
        speed=Math.hypot(dx,dz)/dt;
        if (speed>.06) {
          const target=Math.atan2(-dx,-dz);
          yaw+=Math.atan2(Math.sin(target-yaw),Math.cos(target-yaw))*(-Math.expm1(-16*dt));
          yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw));
        }
      } else speed=0;
      floorY=world.height(pos.x,pos.z);
      if (grounded && pos.y-floorY>.24) grounded=false;
      if (grounded) coyote=.10; else coyote=Math.max(0,coyote-dt);
      if (jumpBuffer>0 && coyote>0) { vY=5.75; grounded=false; coyote=0; jumpBuffer=0; }
      jumpBuffer=Math.max(0,jumpBuffer-dt);
      if (!grounded) {
        vY-=16.8*dt; pos.y+=vY*dt;
        if(pos.y<=floorY && vY<=0) { pos.y=floorY; vY=0; grounded=true; }
        else pos.y=Math.max(pos.y,floorY);
      } else pos.y=floorY;
    }

    function cameraUpdate(dt:number, snap=false) {
      // The slight lead leaves Toki in the lower third, with the trail ahead visible.
      wish.set(pos.x-Math.sin(orbitYaw)*.35, pos.y+1.26, pos.z-Math.cos(orbitYaw)*.35);
      if (snap) aim.copy(wish); else aim.lerp(wish,-Math.expm1(-12*dt));
      const cp=Math.cos(orbitPitch);
      direction.set(Math.sin(orbitYaw)*cp,Math.sin(orbitPitch),Math.cos(orbitYaw)*cp);
      const range=aspect<.85?6.25:5.85;
      let permitted=range;
      // Sample the boom, not just its end, so a ridge cannot hide the dog.
      const step=.34;
      for(let d=.28;d<range+step;d+=step) {
        const t=Math.min(range,d), x=aim.x+direction.x*t, z=aim.z+direction.z*t;
        if (aim.y+direction.y*t<world.height(x,z)+.24) { permitted=Math.max(.22,t-step); break; }
      }
      if (solids.length) {
        ray.set(aim,direction); ray.near=.04; ray.far=permitted+.25;
        hits.length=0; ray.intersectObjects(solids,false,hits);
        if (hits.length) permitted=Math.min(permitted,Math.max(.18,hits[0].distance-.22));
      }
      length=snap || permitted<length?permitted:approach(length,permitted,5,dt);
      camera.position.copy(aim).addScaledVector(direction,length);
      camera.position.y=Math.max(camera.position.y,world.height(camera.position.x,camera.position.z)+.17);
      camera.lookAt(aim);
    }
    function draw(dt:number) {
      toki.root.position.copy(pos); toki.root.rotation.y=yaw;
      const barkAmount=Math.max(0,1-barkAge/.46);
      toki.animate(elapsed,clamp(speed/SPRINT,0,1),!grounded,barkAmount);
      world.update(elapsed,dt);
      cameraUpdate(dt);
      atmo.update(camera,pos,elapsed);
      fx.update(elapsed,dt,camera,pos,floorY,location().near,yaw);
      if (elapsed>=nextShadow) {
        renderer.shadowMap.needsUpdate=true;
        nextShadow=elapsed+(quality==='alta'?1/18:1/9);
      }
      renderer.render(scene,camera);
    }
    function tick(now:number) {
      if (paused || disposed || document.hidden) return;
      frame=requestAnimationFrame(tick);
      const delta=previous<0 ? 1/60 : (now-previous)/1000;
      if (previous>=0 && delta<1/(quality==='alta'?60:30)-.0011) return;
      previous=now;
      const dt=Math.min(.18,Math.max(.001,delta));
      elapsed+=dt; barkAge+=dt;
      // Fixed maximum step prevents tunnelling and keeps steering/jumps comparable
      // between high-refresh screens and slower integrated GPUs.
      const steps=Math.ceil(dt*70);
      for(let i=0;i<steps;i++) motion(dt/steps);
      draw(dt);
      if (elapsed>=nextHud) hud();
      if (elapsed>=nextSave) save();
      if (delta<.5) {
        warmup+=delta; frameCost=approach(frameCost,delta,1.3,delta);
        if (warmup>3 && frameCost>.051 && adaptiveScale>.68) {
          adaptiveScale=Math.max(.67,adaptiveScale*.85); warmup=0; resize();
        }
      }
    }
    resize();
    fx.objective(SITES[progress]);
    cameraUpdate(0,true);
    draw(0); hud();
    if (!document.hidden) frame=requestAnimationFrame(tick);
    return {setPaused,setProgress,setQuality,setMove,jump,bark,dispose};
  } catch (error) {
    dispose();
    throw error;
  }
}
