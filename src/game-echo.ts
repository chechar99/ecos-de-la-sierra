import * as T from 'three';

type Height = (x: number, z: number) => number;

const up = new T.Vector3(0, 1, 0);

function glowMap() {
  const size = 64, values = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const r = Math.hypot((x + .5) / size - .5, (y + .5) / size - .5) * 2;
    const a = Math.max(0, 1-r);
    const p = (y * size + x) * 4;
    values[p] = values[p+1] = values[p+2] = 255;
    values[p+3] = Math.round(255*a*a*a);
  }
  const tex = new T.DataTexture(values, size, size);
  tex.magFilter = tex.minFilter = T.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

// An extruded cut-metal lozenge catches real scene light when seen in profile.
function diamond(w: number, h: number, border: number) {
  const shape = new T.Shape();
  shape.moveTo(0,h); shape.lineTo(w,0); shape.lineTo(0,-h); shape.lineTo(-w,0); shape.closePath();
  const hole = new T.Path();
  const k = 1 - border;
  hole.moveTo(0,h*k); hole.lineTo(-w*k,0); hole.lineTo(0,-h*k); hole.lineTo(w*k,0); hole.closePath();
  shape.holes.push(hole);
  return new T.ExtrudeGeometry(shape, { depth: .042, bevelEnabled: true, bevelSize: .009,
    bevelThickness: .009, bevelSegments: 1, curveSegments: 1, steps: 1 });
}

export function makeEcho(scene: T.Scene, height: Height) {
  const map = glowMap();
  const gold = new T.MeshStandardMaterial({ color: '#ffc467', emissive: '#ffac3a',
    emissiveIntensity: .74, metalness: .34, roughness: .47 });
  const coreMat = new T.MeshBasicMaterial({ color: '#fff2b5', toneMapped: false });
  const objective = new T.Group(), glyph = new T.Group();
  scene.add(objective);
  objective.add(glyph);
  const outer = new T.Mesh(diamond(.45,.76,.14), gold);
  const inner = new T.Mesh(diamond(.25,.42,.13), coreMat);
  inner.position.z = .012;
  glyph.add(outer, inner);
  const core = new T.Mesh(new T.OctahedronGeometry(.13,0), coreMat);
  core.scale.set(.73,1.58,.73);
  glyph.add(core);
  const haloMat = new T.SpriteMaterial({ map, color:'#ffb23f', opacity:.42,
    blending: T.AdditiveBlending, depthWrite:false, toneMapped:false });
  const halo = new T.Sprite(haloMat);
  halo.scale.setScalar(2.8);
  glyph.add(halo);

  const floor = new T.Group();
  objective.add(floor);
  function ring(innerRadius: number, outerRadius: number, mat: T.MeshBasicMaterial, start=0, angle=Math.PI*2) {
    const m = new T.Mesh(new T.RingGeometry(innerRadius,outerRadius,56,1,start,angle),mat);
    m.rotation.x = -Math.PI / 2;
    return m;
  }
  const trace = new T.MeshBasicMaterial({ color:'#ffd079', transparent:true, opacity:.48,
    depthWrite:false, side:T.DoubleSide, toneMapped:false });
  floor.add(ring(.77,.788,trace));
  for (let i=0; i<4; i++) floor.add(ring(.86,.884,trace, i*Math.PI/2+.06, Math.PI/2-.17));

  const count = 32, bits = new Float32Array(count*3);
  const dustGeo = new T.BufferGeometry();
  const dustPos = new T.BufferAttribute(bits,3);
  dustPos.setUsage(T.DynamicDrawUsage);
  dustGeo.setAttribute('position',dustPos);
  dustGeo.boundingSphere = new T.Sphere(new T.Vector3(0,1.8,0), 2.8);
  const dust = new T.Points(dustGeo, new T.PointsMaterial({ size:.13, map, color:'#ffdf9a',
    transparent:true, opacity:.94, depthWrite:false, toneMapped:false, blending:T.AdditiveBlending }));
  objective.add(dust);
  const groundPulse = new T.Group(), pulseMat = trace.clone(), pulseMat2 = trace.clone();
  const wave = ring(.964,1,pulseMat), wave2 = ring(.987,1,pulseMat2);
  groundPulse.add(wave,wave2);
  groundPulse.visible = false;
  scene.add(groundPulse);
  const contactMat = new T.MeshBasicMaterial({ map, color:'#1c1c2a', transparent:true,
    opacity:.53, depthWrite:false, side:T.DoubleSide, polygonOffset:true, polygonOffsetFactor:-2 });
  const contact = new T.Group();
  const shadow = new T.Mesh(new T.PlaneGeometry(1.7,2.1),contactMat);
  shadow.rotation.x=-Math.PI*.5;
  contact.add(shadow);
  scene.add(contact);
  const normal = new T.Vector3();
  function surface(obj: T.Object3D, x: number, z: number) {
    const e=.12;
    normal.set(height(x-e,z)-height(x+e,z), 2*e, height(x,z-e)-height(x,z+e)).normalize();
    obj.quaternion.setFromUnitVectors(up,normal);
  }
  let waveAge = 2, shadowX=Infinity, shadowZ=Infinity;
  return {
    objective(site?: {x:number; z:number}) {
      objective.visible = !!site;
      if (!site) return;
      objective.position.set(site.x,height(site.x,site.z),site.z);
      floor.position.y = .065;
      surface(floor,site.x,site.z);
    },
    pulse(pos:T.Vector3) {
      waveAge = 0;
      groundPulse.visible = true;
      groundPulse.position.set(pos.x,height(pos.x,pos.z)+.1,pos.z);
      surface(groundPulse,pos.x,pos.z);
    },
    update(t:number, dt:number, camera:T.Camera, pos:T.Vector3, floorY:number, near:boolean, yaw:number) {
      if (objective.visible) {
        glyph.position.y=1.63+Math.sin(t*1.8)*.11;
        glyph.rotation.y=Math.atan2(camera.position.x-objective.position.x,camera.position.z-objective.position.z)
          + Math.sin(t*1.2)*.23;
        glyph.rotation.z=.045*Math.sin(t*.86);
        core.rotation.y=t*1.6;
        const pulse=.5+.5*Math.sin(t*(near?3.5:2.1));
        haloMat.opacity=(near?.57:.40)+.09*pulse;
        trace.opacity=.38+.25*pulse;
        for(let i=0;i<count;i++) {
          const phase=(i*.618034+t*.139)%1, a=i*13.571+t*.39+phase*.89;
          const r=.25+.64*Math.sin(phase*Math.PI)*(1-(i%4)*.13);
          bits[i*3]=r*Math.cos(a);
          bits[i*3+1]=.15+phase*2.85;
          bits[i*3+2]=r*Math.sin(a);
        }
        dustPos.needsUpdate=true;
      }
      if (groundPulse.visible) {
        waveAge += dt;
        const f = Math.min(1,waveAge/.98);
        const size=.32+3.45*(1-Math.pow(1-f,2));
        wave.scale.setScalar(size);
        wave2.scale.setScalar(Math.max(.01,size-.34));
        pulseMat.opacity=.79*(1-f);
        pulseMat2.opacity=.54*(1-f)*(1-f);
        groundPulse.visible=f<1;
      }
      contact.position.set(pos.x,floorY+.026,pos.z);
      if (Math.abs(shadowX-pos.x)+Math.abs(shadowZ-pos.z)>.1) {
        surface(contact,pos.x,pos.z); shadowX=pos.x; shadowZ=pos.z;
      }
      shadow.rotation.z=yaw;
      contactMat.opacity=.53/(1+.9*Math.max(0,pos.y-floorY));
    },
  };
}
