import * as T from 'three';

// The painted panorama and moon stay fixed in world space while Toki turns.
// A procedural sky is visible immediately, even if the panorama cannot load.
export function makeAtmosphere(scene: T.Scene) {
  const ready = {value: 0};
  const panorama = new T.TextureLoader().load(`${import.meta.env.BASE_URL}art/cielo-serrano.webp`, () => {ready.value=1;});
  panorama.colorSpace = T.SRGBColorSpace;
  panorama.wrapS = T.RepeatWrapping;
  const skyMat = new T.ShaderMaterial({
    side: T.BackSide, depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: {
      zenith: { value: new T.Color('#283553') }, high: { value: new T.Color('#426b80') },
      mist: { value: new T.Color('#a6b0bd') }, west: { value: new T.Color('#e3ab94') },
      moonlight: { value: new T.Color('#f5eace') },
      panorama: {value: panorama}, painted: ready,
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        gl_Position.z = gl_Position.w;
      }`,
    fragmentShader: `
      varying vec3 vDir;
      uniform vec3 zenith, high, mist, west, moonlight;
      uniform sampler2D panorama;
      uniform float painted;
      float hash(vec2 p) { return fract(sin(dot(p,vec2(23.21,78.91)))*4375.8); }
      float noise(vec2 p) {
        vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
                   mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);
      }
      void main() {
        vec3 d=normalize(vDir);
        float h=max(d.y,0.);
        vec3 evening=normalize(vec3(-.72,.09,-.68));
        float sunset=smoothstep(-.17,.98,dot(d,evening));
        vec3 horizon=mix(mist,west,.84*sunset);
        vec3 col=mix(horizon,high,smoothstep(-.06,.53,h));
        col=mix(col,zenith,smoothstep(.22,.96,h));
        // Thin bands of backlit altocumulus; stretched in world space so they
        // stay continuous across the panorama.
        vec2 clouds=d.xz/(.12+h)*vec2(2.4,6.1);
        float vapor=.66*noise(clouds)+.34*noise(clouds*2.7+.3);
        col=mix(col,mix(mist,west,sunset),.18*smoothstep(.48,.79,vapor)
            *smoothstep(.0,.11,h)*(1.-smoothstep(.22,.65,h)));
        // Long, pale sunset shafts converge towards the same western glow.
        float angle=atan(d.x+.72,d.y+.085);
        float shafts=pow(max(0.,cos(angle*31.+.9*cos(angle*8.))),9.);
        col+=vec3(.043,.027,.014)*shafts*sunset*exp(-3.8*h);
        vec2 uv=vec2(.5+atan(d.x,-d.z)*.15915494,.5+asin(clamp(d.y,-1.,1.))*.31830989);
        col=mix(col,texture2D(panorama,uv).rgb,painted*.92);
        vec3 moonDir=normalize(vec3(.29,.29,-1.));
        float md=length(d-moonDir);
        float halo=exp(-16.*md)*.1+exp(-58.*md)*.16;
        col+=moonlight*halo;
        float maria=.8+.14*noise((d.xy-moonDir.xy)*123.)+.06*noise(d.xy*441.);
        col=mix(col,moonlight*maria,.97*(1.-smoothstep(.026,.028,md)));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  });
  const sky = new T.Mesh(new T.SphereGeometry(1, 32, 16), skyMat);
  sky.renderOrder = -100;
  sky.frustumCulled = false;
  scene.add(sky);

  const light = new T.DirectionalLight('#ffddaf', 2.15);
  light.position.set(-30, 60, -30);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  Object.assign(light.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 107 });
  light.shadow.camera.updateProjectionMatrix();
  light.shadow.bias = -.00022;
  light.shadow.normalBias = .033;
  light.shadow.intensity = .72;
  scene.add(light.target, light);
  scene.add(new T.HemisphereLight('#d5e0f9', '#b69b92', 1.62));
  const rim = new T.DirectionalLight('#cbc9ef', .49);
  rim.position.set(13, 9, 17);
  scene.add(rim);
  scene.fog = new T.FogExp2('#a7a5b1', .0105);
  scene.background = new T.Color('#a6b0bd');

  let seed = 173;
  function random() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const starsPos: number[] = [];
  for (let i = 0; i < 115; i++) {
    const theta = random() * Math.PI * 2, y = .2 + random() * .8, r = Math.sqrt(1 - y * y);
    starsPos.push(Math.cos(theta) * r * 2, y * 2, Math.sin(theta) * r * 2);
  }
  const starsGeo = new T.BufferGeometry();
  starsGeo.setAttribute('position', new T.Float32BufferAttribute(starsPos, 3));
  const stars = new T.Points(starsGeo, new T.PointsMaterial({
    color: '#f0dac8', opacity: .44, transparent: true, depthTest: true,
    depthWrite: false, size: 1.35, sizeAttenuation: false, fog: false, toneMapped: false,
  }));
  // Keep the stars far enough away for real peaks to occlude them.
  stars.scale.setScalar(140);
  stars.frustumCulled = false;
  scene.add(stars);
  const pollenPositions = new Float32Array(69 * 3);
  const phases = new Float32Array(69);
  for (let i = 0; i < phases.length; i++) {
    pollenPositions[3*i] = random()*32;
    pollenPositions[3*i+1] = random()*4;
    pollenPositions[3*i+2] = random()*32;
    phases[i] = random()*6.28;
  }
  const pollenGeo = new T.BufferGeometry();
  pollenGeo.setAttribute('position', new T.BufferAttribute(pollenPositions, 3));
  pollenGeo.setAttribute('phase', new T.BufferAttribute(phases, 1));
  const pollenMat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    uniforms: { t: { value: 0 }, center: { value: new T.Vector3() }, px: { value: 1 } },
    vertexShader: `
      uniform float t,px; uniform vec3 center; attribute float phase; varying float alpha;
      void main(){
        vec2 delta=mod(position.xz-center.xz+.28*vec2(sin(t*.4+phase),cos(t*.32+phase))+16.,32.)-16.;
        vec3 p=vec3(center.x+delta.x,center.y+position.y+.22*sin(t*.71+phase),center.z+delta.y);
        vec4 mv=viewMatrix*vec4(p,1.);
        alpha=(1.-smoothstep(8.,15.4,length(delta)))*(.23+.35*pow(.5+.5*sin(t+phase),2.));
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(19./max(1.,-mv.z),1.6,4.2)*px;
      }`,
    fragmentShader: `
      varying float alpha;
      void main(){
        float s=max(0.,1.-2.*length(gl_PointCoord-.5));
        gl_FragColor=vec4(1.,.79,.43,alpha*s*s);
        #include <colorspace_fragment>
      }`,
  });
  const pollen = new T.Points(pollenGeo, pollenMat);
  pollen.frustumCulled = false;
  scene.add(pollen);

  return {
    light,
    density(high: boolean, dpr: number) {
      pollenGeo.setDrawRange(0, high ? 69 : 35);
      pollenMat.uniforms.px.value = dpr;
    },
    update(camera: T.Camera, player: T.Vector3, t: number) {
      sky.position.copy(camera.position);
      stars.position.copy(camera.position);
      pollenMat.uniforms.center.value.copy(player);
      pollenMat.uniforms.t.value = t;
      if (light.target.position.distanceToSquared(player) > 16) {
        light.target.position.set(Math.round(player.x / 3) * 3, player.y, Math.round(player.z / 3) * 3);
        light.position.copy(light.target.position);
        light.position.x -= 30; light.position.y += 60; light.position.z -= 30;
      }
    },
  };
}
