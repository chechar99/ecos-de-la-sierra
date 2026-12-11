import * as T from 'three';
import { Atelier, Triangles, color, type V } from './world-art';
import { bridgeHalf, bridgeX, bridgeY, bridgeZ, ground, hash, mix, noise, random, riverEdge, riverW, riverX, sat, smooth, trail, waterY } from './world-land';

function meadow(root: T.Group) {
  const pos: number[] = [], cols: number[] = [], idx: number[] = [];
  const grass = color(0xa6ae73), cool = color(0x779576), straw = color(0xbfb479);
  const sand = color(0xc9a37b), shore = color(0xac9f87), deep = color(0x588e86);
  const grotto = color(0x53615c), pink = color(0xbe936f);
  const nx = 181, nz = 184, c = new T.Color();
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = (i / nx - .5) * 131 + (hash(i,j)-.5)*.24;
    const z = j / nz * 134 - 72 + (hash(j+3,i)-.5)*.24;
    const d = riverEdge(x,z), path = trail(x,z);
    const field = noise(x*.065,z*.065), detail = noise(x*.26,z*.26);
    c.copy(cool).lerp(grass, sat(field*1.14+.26)).lerp(straw,smooth(.38,.86,field)*.88);
    c.lerp(cool, (1-smooth(1.7,8,d))*.51);
    c.lerp(shore, 1-smooth(-.2,1.35+detail*.58,d)).lerp(deep,1-smooth(-1,-.2,d));
    const pathWidth = 1.14+.19*detail+.12*Math.sin(z*.45);
    c.lerp(sand,1-smooth(pathWidth-.58,pathWidth+.56,path+detail*.3));
    c.lerp(pink, smooth(.58,.8,detail)*(1-smooth(.6,1.6,path))*.49);
    c.lerp(grotto, (1-smooth(2.2,3.8,Math.abs(x-24)))*smooth(18.5,23,-z)*(1-smooth(28,32,-z))*.87);
    c.multiplyScalar(.94+detail*.085+hash(i+8,j)*.035);
    pos.push(x,ground(x,z),z); cols.push(c.r,c.g,c.b);
    if (i<nx && j<nz) {
      const a=j*(nx+1)+i,b=a+1,d0=a+nx+1,e=d0+1;
      if(hash(i,j)>.5) idx.push(a,d0,b,b,d0,e);
      else idx.push(a,d0,e,a,e,b);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(cols,3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true})); m.receiveShadow=true;
  m.name='Pastizal y senderos de tierra'; root.add(m);
}

// Broad sierras with stepped granite shoulders, fluted faces and blue distance.
// The front range carries a deliberate asymmetric saddle, not a row of cones.
function mountains(root:T.Group) {
  const rock = new Triangles();
  const horizon = [
    { dist:151, span:248, h:48, bottom:0x9ca8a3, middle:0x9fa5b2, cap:0xc2b7c1 },
    { dist:109, span:181, h:36, bottom:0x789592, middle:0x899aa4, cap:0xafaaae },
    { dist:72, span:118, h:25, bottom:0x6d8a75, middle:0x858d7f, cap:0xbba18c },
  ];
  for (let side=0;side<4;side++) for(let layer=0;layer<3;layer++) {
    const opt=horizon[layer], seed=side*12+layer*7+9, angle=side*Math.PI/2;
    const rings: V[][]=[], dyes:T.Color[][]=[];
    const count=Math.floor(opt.span/(layer===2?2.3:3));
    const o=color(opt.bottom), mid=color(opt.middle), top=color(opt.cap);
    for(let i=0;i<=count;i++) {
      const s=(i/count-.5)*opt.span*2, step=(j:number)=>noise(s* .034+j,seed);
      const big=.2+.6*step(3)+.21*noise(s*.082,seed+8)+.045*noise(s*.35,seed+21);
      const hero=side===0 && layer===2
        ? 12.6*Math.exp(-(((s+13)/12)**2))+7.1*Math.exp(-(((s+27)/5.8)**2)) : 0;
      const summit=opt.h*big + hero + (2-layer)*2 + (side===0?0:1.9);
      const depth=opt.dist+11*(step(15)-.5)+3.5*Math.sin(s*.11+seed);
      const ys=[-5,summit*.12,summit*.4,summit*.55,summit*.79,summit];
      const ds=[depth*.62, depth*.7, depth*.84, depth*.91, depth*.96, depth];
      const row:V[]=[], tones:T.Color[]=[];
      for(let j=0;j<6;j++) {
        const x=s+(j > 0 && j<5 ? 2*(hash(i,j+seed)-.5):0);
        const d=ds[j]+(j>0?2.4*(hash(i+j,seed)-.5):0);
        row.push([x*Math.cos(angle)+d*Math.sin(angle),ys[j]+(j>0&&j<5?(hash(j,i+seed)-.5)*3:0),
          x*Math.sin(angle)-d*Math.cos(angle)]);
        const tone=o.clone().lerp(mid,smooth(.1,.58,j/5)).lerp(top,smooth(.45,.99,j/5));
        if (layer===2) tone.lerp(color(0xb3937f), smooth(.44,.8,step(4))*smooth(.32,.68,j/5)*.5);
        tones.push(tone.multiplyScalar(.93+.115*noise(x*.075+j*.35,seed+13)));
      }
      rings.push(row); dyes.push(tones);
    }
    for(let i=0;i<count;i++) for(let j=0;j<5;j++) {
      const a=rings[i][j],b=rings[i+1][j],c=rings[i+1][j+1],d=rings[i][j+1];
      const col=dyes[i][j], colB=dyes[i+1][j], colC=dyes[i+1][j+1], colD=dyes[i][j+1];
      if (hash(i,j)>.5){rock.tri(a,b,d,col,colB,colD);rock.tri(b,c,d,colB,colC,colD);}
      else {rock.tri(a,b,c,col,colB,colC);rock.tri(a,c,d,col,colC,colD);}
    }
  }
  rock.mesh('Cordones de las Sierras Grandes',root,true);
}

function water(root:T.Group, kit:Atelier) {
  const rng=random(12901), pos:number[]=[], cols:number[]=[], indices:number[]=[];
  const blue=color(0x468f94), jade=color(0x73b8ad), silver=color(0x98c8b7);
  for(let j=0;j<=174;j++){
    const z=-71+j*.76, w=riverW(z);
    for(let i=0;i<=8;i++) {
      const u=(i-4)/4,x=riverX(z)+u*(w+.46);
      const c=blue.clone().lerp(jade,.24+.53*Math.abs(u)+.14*noise(x*.35,z*.24));
      c.lerp(silver,smooth(.67,1,Math.abs(u))*.62);
      pos.push(x, waterY(z)+.012*Math.sin(z*1.13+u*5),z);cols.push(c.r,c.g,c.b);
      if(i<8&&j<174) {const a=j*9+i; indices.push(a,a+9,a+1,a+1,a+9,a+10);}
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.setIndex(indices);g.computeVertexNormals();
  const river=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,emissive:0x234d4e,emissiveIntensity:.21}));
  river.name='Arroyo entre las piedras'; river.receiveShadow=true;root.add(river);
  // Sliced, curved streaks; a quiet continuous flow rather than white noise.
  const ripple=new Triangles(), white=color(0xffffff);
  ripple.tri([-.51,0,-.28],[-.12,0,.32],[.36,0,.28],white);
  ripple.tri([-.51,0,-.28],[.36,0,.28],[.13,0,-.18],white);
  ripple.tri([.13,0,-.18],[.36,0,.28],[.85,0,.02],white);
  const ripples=new T.InstancedMesh(ripple.geometry(),new T.MeshBasicMaterial({side:T.DoubleSide}),185);
  ripples.name='Reflejos en movimiento'; root.add(ripples);
  const states=Array.from({length:ripples.count},(_,i)=>{
    ripples.setColorAt(i, color(i%6===0?0xd4e7d0:0xa7cec0).lerp(jade,rng()*.68));
    return {z:rng()*119-65,u:(rng()-.5)*1.67,w:.17+rng()*.75,h:.025+rng()*.13,
      ang:rng()*.85-.4,phase:rng()*6.28,speed:.21+rng()*.39};
  });
  const d=new T.Object3D();
  const update=(time:number)=>{
    states.forEach((s,i)=>{
      const z= ((s.z+65+time*s.speed)%119)-65, x=riverX(z)+s.u*riverW(z);
      d.position.set(x,waterY(z)+.03+Math.sin(time+z)*.005,z);
      d.rotation.y=s.ang;d.scale.set(s.w*(.76+.24*Math.sin(time*1.67+s.phase)),1,s.h);
      d.updateMatrix();ripples.setMatrixAt(i,d.matrix);
    });
    ripples.instanceMatrix.needsUpdate=true;
  };
  ripples.frustumCulled=false; update(0);
  const foam=new Triangles();
  for(let k=0;k<110;k++){
    const z=rng()*109-59, x=riverX(z)+(rng()<.5?-1:1)*riverW(z)*(.44+rng()*.71);
    const s=.24+rng()**2*.88, w=s*(.8+rng()*.75), dz=.62*s+.19;
    if(Math.abs(z-bridgeZ)<1.9)continue;
    kit.put('rock',[x,waterY(z)+s*.05,z],[w,s*.66,dz],
      [0x89948a,0x93978d,0x9b9887,0x82948b][k%4],rng()*.7);
    if(k%2 && riverEdge(x,z)<-.18){
      for(let i=0;i<6;i++) {
        const a=i/6*Math.PI,b=(i+1)/6*Math.PI, y=waterY(z)+.045;
        const p=(a:number,s:number):V=>[x+Math.cos(a)*w*s,y,z-Math.sin(a)*dz*s];
        const tint=color(0xc1dbce);
        foam.tri(p(a,1.13),p(b,1.13),p(a,1),tint);foam.tri(p(a,1),p(b,1.13),p(b,1),tint);
      }
    }
  }
  foam.mesh('Espuma alrededor de los cantos',root,true);
  return update;
}

function bridge(kit: Atelier) {
  const rng=random(5543), n=29, start=bridgeX-bridgeHalf, width=bridgeHalf*2;
  for(let i=0;i<n;i++) {
    const x=start+(i+.5)/n*width,y=bridgeY(x);
    kit.put('box',[x,y-.091,bridgeZ+(rng()-.5)*.052],[width/n*.965,.18,2.52+rng()*.084],
      [0xab8159,0xac865e,0x977150,0xba9267,0xb38a5f][i%5],(rng()-.5)*.027,0,
      Math.atan2(bridgeY(x+.1)-bridgeY(x-.1),.2));
    if(i%3===1) for(const side of [-1,1]) kit.put('pole',[x,y+.01,bridgeZ+side*.91],[.036,.013,.036],0x725942);
  }
  for(const sign of [-1,1]){
    const z=bridgeZ+sign*1.24;
    for(let i=0;i<5;i++){
      const x=start+.12+(width-.24)*i/4,y=bridgeY(x);
      kit.stick([x,y-.51,z],[x+.035*sign,y+.82,z+.025*sign],.09,0x786146);
      for(const h of [.64,.69]) kit.put('pole',[x+.02,y+h,z],[.1,.035,.1],0xcbaf76);
      if(i===4)continue;
      const end=x+(width-.24)/4, ey=bridgeY(end);
      kit.stick([x,y-.24,z-sign*.25],[end,ey-.24,z-sign*.25],.14,0x765437,true);
      for(let k=0;k<4;k++){
        const rope=(t:number):V=>[mix(x,end,t),mix(y,ey,t)+.68-.17*Math.sin(Math.PI*t),z];
        kit.stick(rope(k/4),rope((k+1)/4),.034,0xc5ac78,true);
      }
    }
  }
}

function landmarks(kit:Atelier) {
  const rng=random(16091), cx=24, base=ground(24,-22), tunnel=new Triangles();
  const arches:V[][]=[],outer:V[][]=[], n=8;
  for(let j=0;j<6;j++){
    const z=-18.7-j*2.15, inner:V[]=[],rim:V[]=[];
    for(let i=0;i<=n;i++) {
      const a=(i/n)*Math.PI, wiggle=hash(i,j+17);
      inner.push([cx+Math.cos(a)*(3.45+.32*wiggle), base-.40+Math.sin(a)**.72*(3.25+.43*wiggle),z-.37*wiggle]);
      rim.push([cx+Math.cos(a)*(6.22+.61*wiggle),base-.95+Math.sin(a)**.78*(6.28+.78*wiggle),z+.34*wiggle]);
    }
    arches.push(inner);outer.push(rim);
  }
  const stone=[0xa59785,0xad9986,0xb19d8a,0x9c9284,0xb0a594], dark=[0x495956,0x5b625b,0x59645f,0x525e5b];
  for(let j=0;j<6;j++)for(let i=0;i<n;i++){
    const a=arches[j][i],b=arches[j][i+1],o=outer[j][i],p=outer[j][i+1];
    if(!j || j===5){
      const c=color(stone[(i+2)%5]);tunnel.tri(a,o,b,c);tunnel.tri(b,o,p,c.clone().multiplyScalar(.92));
    }
    if(j===5)continue;
    const e=arches[j+1][i],f=arches[j+1][i+1],q=outer[j+1][i],r=outer[j+1][i+1];
    const c=color(dark[(i+j)%4]).multiplyScalar(1-j*.057), top=color(stone[(i+2*j)%5]);
    tunnel.tri(a,b,e,c);tunnel.tri(e,b,f,c.clone().multiplyScalar(.93));
    tunnel.tri(o,q,p,top);tunnel.tri(p,q,r,top);
  }
  const back=color(0x465854);
  for(let i=0;i<n;i++) tunnel.tri([cx,base-.5,-29.65],arches[5][i],arches[5][i+1],back);
  tunnel.mesh('Gruta de los Ecos · bóveda de granito',kit.root,true);
  for(let i=0;i<37;i++){
    const side=i%2?1:-1,z=-18.5-rng()*12.7,x=cx+side*(4.4+rng()*2.9),y=ground(x,z);
    const s=1.1+rng()*2.2;
    kit.put(i%2?'slab':'rock',[x,y+s*.42,z],[s*(1+rng()*.5),s*(.65+rng()*.43),s*(1+rng()*.5)],
      stone[i%5],rng()*3,(rng()-.5)*.32,(rng()-.5)*.36);
  }
  for(let i=0;i<13;i++){
    const z=-20-rng()*9, x=cx+(rng()-.5)*7.5;
    kit.put('slab',[x,base+5.23+rng()*.34,z],[2+rng()*1.7,1+rng()*.8,1.7+rng()*1.8],stone[i%5],rng()*2);
  }
  // Damp mineral seams catch reflected light; shallow stones sit inside, not across the entrance.
  for(let i=0;i<17;i++){
    const x=cx+(i%2?1:-1)*(2.68+rng()*.45),z=-19.5-rng()*8.9,y=ground(x,z);
    kit.put('slab',[x,y+.06,z],[.15+rng()*.24,.13+rng()*.12,.3+rng()*.36],i%3?0x8c9786:0xb3a47e,rng()*2);
  }
  // The lookout has native dry-stone cairns (pircas), not a HUD flag.
  const cairn=(x:number,z:number,size:number)=>{
    const y=ground(x,z); let bottom=y;
    for(let i=0;i<5;i++){
      const r=size*(1-i*.174),h=r*(.39+rng()*.13);
      kit.put('slab',[x+i*.014,bottom+h*.66,z],[r,h,r*.73],
        [0xaaa18e,0xb4a690,0x968e7e,0xbca58a,0xc9b093][i],rng()*2.2);
      bottom+=h*1.38;
    }
    kit.block(x,z,size*.72);kit.shade(x,z,size*1.1,size*.85,.24);
  };
  cairn(-32.8,-25.1,1.03);cairn(-28.2,-26.3,.71);cairn(-5.3,9,.48);cairn(19.2,-13,.55);
  for(let i=0;i<19;i++){
    const x=-34+rng()*13,z=-27-rng()*4.7,y=ground(x,z),s=.8+rng()*2.3;
    kit.put('slab',[x,y-.32,z],[s, .59+rng()*.72, s*.78],stone[i%5],rng()*1.5);
    kit.block(x,z,s*.66);
  }
  // Two little wooden waymarks at the junction, no generated text textures.
  const x=-4.5,z=8.2,y=ground(x,z);
  kit.stick([x,y-.1,z],[x-.06,y+1.5,z],.086,0x795b43);
  kit.put('box',[x-.24,y+1.22,z],[.84,.19,.096],0xaa8051,.42,0,.08);
  kit.put('box',[x+.21,y+.93,z],[.79,.19,.10],0xb58d5d,-.28,0,-.05);
}
export function scenery(kit:Atelier) {
  meadow(kit.root); mountains(kit.root); bridge(kit); landmarks(kit);
  return water(kit.root,kit);
}
