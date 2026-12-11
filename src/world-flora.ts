import { Atelier, type V } from './world-art';
import { caveZone, ground, random, riverEdge, riverW, riverX, trail } from './world-land';

const leaves = [
  [0x788d50,0x899f58,0x94a65d,0x9ca85f,0x788e56], // espinillo
  [0x698f66,0x7f9e69,0x84a86e,0x93aa72,0x6a8c63], // sauce criollo
  [0x537d64,0x688a67,0x749469,0x869d6d,0x648566], // molle
  [0x919c5c,0xa0ad66,0xaeb473,0x94a664,0x83965d], // tabaquillo
];
const bark = [0x786146,0x776b56,0x766148,0x996c50];
function individual(kit: Atelier, x:number,z:number,s:number,kind:number,seed:number,simple=false) {
  const rng=random(seed), y=ground(x,z)-.06, tones=leaves[kind], tall=kind===3, willow=kind===1;
  const height=s*(tall?5.4:willow?4.7:4.15), reach=s*(tall?1.35:willow?2.45:2.16);
  const shiftX=(rng()-.5)*s*.63,shiftZ=(rng()-.5)*s*.6,phase=rng()*6.28;
  const crotch:V=[x+shiftX,y+height*(tall?.53:.35),z+shiftZ];
  if (!simple) {
    kit.block(x,z,s*.4+.16); kit.shade(x+.27*reach,z+.36*reach,reach*1.35,reach*1.07,.27);
    for(let i=0;i<3;i++) {
      const a=i*2.08+phase, dx=Math.cos(a)*s*.59,dz=Math.sin(a)*s*.59;
      kit.stick([x+dx,ground(x+dx,z+dz)-.01,z+dz],[x,y+.47*s,z],.085*s,bark[kind]);
    }
  }
  kit.stick([x,y-.13,z],crotch,.19*s*(tall?.85:1.26),bark[kind]);
  const arms=simple?3:kind===3?4:5;
  for(let i=0;i<arms;i++) {
    const a=phase+i*6.283/arms+(rng()-.5)*.51, f=i===0?.37:.64+rng()*.49;
    const dx=Math.cos(a)*reach*f,dz=Math.sin(a)*reach*f;
    const end:V=[crotch[0]+dx,y+height*(i===0?1.04:.75+rng()*.21),crotch[2]+dz];
    const elbow:V=[crotch[0]+dx*.56,crotch[1]+(end[1]-crotch[1])*.35,crotch[2]+dz*.58];
    const rad=s*(i===0?.127:.106);
    kit.stick(crotch,elbow,rad,bark[kind]);kit.stick(elbow,end,rad*.66,bark[kind]);
    const r=s*(.88+rng()*.38)*(tall?.87:1.27),c=tones[Math.floor(rng()*5)];
    kit.put('crown',end,[r,r*(tall?.88:willow?.65:.64),r*(.8+rng()*.3)],c,a,.1*(rng()-.5),.22*(rng()-.5));
    if(simple)continue;
    for(let k=0;k<(willow?4:2);k++){
      const b=a+(k-1)*1.17, dist=r*(.54+rng()*.31);
      const p:V=[end[0]+Math.cos(b)*dist,end[1]+r*(willow?-.28:.05+rng()*.18),end[2]+Math.sin(b)*dist];
      const w=r*(.45+rng()*.27);
      kit.put('sprays',p,willow?[w*.73,w*1.12,w*.61]:[w,w*(tall?.68:.49),w*.83],tones[(i+k+1)%5],b,0,willow?.1:0);
      if(k===0)kit.stick(elbow,p,rad*.43,bark[kind]);
      if(kind===0 && (i+k)%2===0) {
        // A scattering of round wattle blossoms, rather than a solid yellow crown.
        for(let q=0;q<3;q++){
          const aa=b+q*1.2;
          kit.put('sphere',[p[0]+Math.cos(aa)*w*.73,p[1]+w*.3,p[2]+Math.sin(aa)*w*.73],
            [s*.18,s*.13,s*.17],q===1?0xd4ba54:0xc2b350,aa);
        }
      }
    }
  }
}

function thicket(kit:Atelier,x:number,z:number,size:number,rng:()=>number) {
  const tones=[0x8c9a66,0x7b9369,0x9fa263,0x92a16b,0x77865a];
  const y=ground(x,z), n=3+Math.floor(rng()*3), a=rng()*6;
  for(let k=0;k<n;k++){
    const ang=k*2.4+a,dx=Math.cos(ang)*size*.6,dz=Math.sin(ang)*size*.6;
    const h=size*(.35+rng()*.51);
    kit.stick([x,y,z],[x+dx,y+h,z+dz],size*.047,0x826b4c);
    kit.put('sprays',[x+dx,y+h,z+dz],[size*.65,size*.43,size*.59],tones[k%5],ang);
  }
}
function flowerDrift(kit:Atelier,x:number,z:number,count:number,spread:number,kind:number,rng:()=>number) {
  const dyes=[0xe8c95b,0xe5dcbe,0xb092bc,0xde9863,0xe4c258], stalk=kind===2?0x748557:0x789348;
  for(let j=0;j<count;j++){
    const angle=rng()*6.28,r=Math.sqrt(rng())*spread,px=x+Math.cos(angle)*r,pz=z+Math.sin(angle)*r;
    if(riverEdge(px,pz)<.12 || trail(px,pz)<1.32 || caveZone(px,pz))continue;
    const y=ground(px,pz),h=.21+rng()*.36,tip:V=[px+(rng()-.5)*.1,y+h,pz+(rng()-.5)*.1];
    kit.stick([px,y-.03,pz],tip,kind===2?.016:.012,stalk,true);
    if(kind===2) {
      for(let f=0;f<3;f++)kit.put('sphere',[tip[0]+Math.sin(f*3)*.025,tip[1]+f*.047,tip[2]],[.05-f*.009,.046,.048-f*.007],f===2?0xc2a3c4:dyes[2],f+angle);
    }else{
      const size=.069+rng()*.044;
      kit.put('bloom',tip,[size,size,size],dyes[kind],angle,.32*(rng()-.5),.42*(rng()-.5));
      kit.put('sphere',[tip[0],tip[1]+.016,tip[2]],[size*.3,.024,size*.3],kind===0?0xc58a44:0xe4bd56);
    }
    if(j%2===0)kit.put('sphere',[px+.024,y+h*.42,pz],[.078,.027,.039],0x819852,angle,0,.53);
  }
}

export function flora(kit:Atelier) {
  const rng=random(921144), planted:{x:number;z:number;r:number}[]=[];
  function tree(x:number,z:number,s:number,kind:number,far=false) {
    individual(kit,x,z,s,kind,Math.floor(rng()*1e8),far);planted.push({x,z,r:s*2.15});
  }
  // These frame the first vista. The sight-line through the fork to the river stays open.
  tree(-7.3,18.3,1.30,2);tree(9.4,18.1,1.4,1);tree(-10.7,13.4,1.0,0);
  tree(5.2,29.3,1.06,0);tree(-9.5,31.7,1.38,0);tree(-15,8.2,1.12,2);
  tree(15.1,8.3,1.15,1);tree(12.6,1.9,1.12,1);tree(-10.3,-7.2,1.1,0);
  tree(20,-19.2,.95,3);tree(31,-19.2,1.22,2);tree(-35.5,-18.2,.93,3);
  for(let i=0;i<470;i++){
    const x=(rng()-.5)*107,z=rng()*104-56,edge=riverEdge(x,z),s=.68+rng()*.65;
    if (trail(x,z)<2.5+s*.69 || edge<1.38 || caveZone(x,z) || ((x+30)/7)**2+((z+24)/6)**2<1 ||
      // The centre meadow is an intentional clearing, not uniformly scattered groves.
      (x>-7 && x<8 && z>-14 && z<34) || (x>8 && x<19 && z>-10 && z<11) ||
      planted.some(p=>(p.x-x)**2+(p.z-z)**2 < (p.r+s*1.65)**2))continue;
    const kind=edge<4.2?1:x<-20&&z<0?3:rng()>.57?0:2;
    tree(x,z,s,kind,Math.abs(x)>39||Math.abs(z)>42);
  }
  // Small-scale trees continue up the first foothills. Desaturate into the air.
  for(let i=0;i<113;i++){
    const x=(rng()-.5)*117,z=-49-rng()*17;if(riverEdge(x,z)<1.4)continue;
    const s=.62+rng()*.63, y=ground(x,z);
    kit.stick([x,y-.05,z],[x,y+2*s,z],.13*s,0x817c65);
    for(let a=0;a<3;a++){
      const p=a*2.4+i;kit.put('crown',[x+Math.cos(p)*s*.65,y+s*(2.2+rng()*.51),z+Math.sin(p)*s*.6],
        [s*1.23,s*(.63+rng()*.23),s],a===1?0x8a9e80:0x81967c,p);
    }
  }
  const grass=[0xa9ad72,0xbcb778,0xbaba7a,0x93a16a,0xa3a867,0xcac18b,0xa3aa71];
  for(let i=0;i<6200;i++){
    const x=(rng()-.5)*106,z=rng()*99-54,edge=riverEdge(x,z);
    if (edge<-.22 || trail(x,z)<1.33 || caveZone(x,z))continue;
    const s=.27+rng()**1.5*.71, y=ground(x,z), reed=edge<1;
    kit.put(reed?'reed':'blade',[x,y-.032,z],[s*(1+rng()*.44),s*(reed?1.52:1),s],
      reed?(i%2?0x879a68:0x9eab71):grass[i%grass.length],rng()*6.28);
  }
  // Cortaderas: fine stems and champagne plumes at the water's edge.
  for(let i=0;i<96;i++){
    const z=rng()*93-50,side=rng()<.5?1:-1,x=riverX(z)+side*(riverW(z)+.15+rng()*1.3);
    if(trail(x,z)<1.85 || Math.abs(z+3)<1.8)continue;
    const y=ground(x,z),s=.67+rng()*.57;
    kit.put('reed',[x,y-.035,z],[s,s*1.09,s],0x809462,rng()*6);
    for(let p=0;p<3;p++){
      const dx=(rng()-.5)*.49,dz=(rng()-.5)*.46,tip:V=[x+dx,y+s*(1+rng()*.69),z+dz];
      kit.stick([x,y,z],tip,.016,0xb4a577,true);
      kit.put('sphere',tip,[.062,.224,.069],p===1?0xe2d6ac:0xcec397,rng()*3,.12,dx*.85);
    }
  }
  for(let i=0;i<150;i++){
    const x=(rng()-.5)*90,z=rng()*84-44;
    if(trail(x,z)<2.21||riverEdge(x,z)<.69||caveZone(x,z))continue;
    thicket(kit,x,z,.4+rng()*.66,rng);
  }
  const rocks=[0xa49f87,0x929888,0xb0a38c,0xa39c89,0xb4a78d];
  for(let i=0;i<270;i++){
    const x=(rng()-.5)*100,z=rng()*93-49,path=trail(x,z), edge=riverEdge(x,z);
    if(path<1.61||edge<.63||caveZone(x,z))continue;
    const s=.13+rng()**3*1.25, y=ground(x,z);
    kit.put(i%3?'slab':'rock',[x,y-.02,z],[s*1.24,s*(.48+rng()*.38),s*.9],rocks[i%5],rng()*6.28);
    if(s>.76) {kit.block(x,z,s*.76);kit.shade(x,z,s*1.29,s*.97,.18);}
  }
  for(let i=0;i<106;i++){
    const x=(rng()-.5)*79,z=rng()*76-39;
    if(trail(x,z)<1.2||riverEdge(x,z)<.5||caveZone(x,z))continue;
    flowerDrift(kit,x,z,8+Math.floor(rng()*20),.67+rng()*1.48,i%5,rng);
  }
  // Patches in the near field are composed by hand so the first steps have colour.
  for(const [x,z,k] of [[-2.9,24,0],[3.1,21,2],[-3.1,20,1],[2,16,0],[-5.6,13,3],[.2,9,1],
    [6,13,0],[9,14,2],[-9,7.3,1],[-12.7,1.7,0],[-25.7,-14,2],[16.4,-9,3],[21.6,-17,1]])
    flowerDrift(kit,x,z,32,1.29,k,rng);
  // Rounded gravel tucked into the dusty edges of the trail.
  for(let i=0;i<1500;i++) {
    const x=rng()*62-34,z=rng()*66-29,d=trail(x,z),s=.033+rng()*.10;
    if(d>.98&&d<1.57&&riverEdge(x,z)>.56&&!caveZone(x,z))
      kit.put('slab',[x,ground(x,z)+.015,z],[s,.025,s*.71],i%2?0xb5a087:0xc1ac91,rng()*3);
  }
}
