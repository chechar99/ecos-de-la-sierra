import * as T from 'three';
import { Atelier, Triangles, color, type V } from './world-art';
import { ground, random } from './world-land';

// Bake the little anatomical details together so a whole vizcacha costs two draws.
class Maquette extends Triangles {
  private static oval=new T.IcosahedronGeometry(1,1);
  oval(at:V, size:V, tint:number, rotation:V=[0,0,0]) {
    const matrix=new T.Matrix4().compose(new T.Vector3(...at),
      new T.Quaternion().setFromEuler(new T.Euler(...rotation)),new T.Vector3(...size));
    const pos=Maquette.oval.getAttribute('position'), v=new T.Vector3(), c=color(tint);
    const vert=(i:number):V=>{v.fromBufferAttribute(pos,i).applyMatrix4(matrix);return [v.x,v.y,v.z];};
    for(let i=0;i<pos.count;i+=3)this.tri(vert(i),vert(i+1),vert(i+2),c);
  }
  // A tapered closed four-sided feather / whisker / beak.
  point(start:V, end:V, width:number, depth:number, tint:number) {
    const dir=new T.Vector3(end[0]-start[0],end[1]-start[1],end[2]-start[2]).normalize();
    const side=dir.clone().cross(Math.abs(dir.y)>.9?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize();
    const other=dir.clone().cross(side).normalize(),ring:V[]=[];
    for(let k=0;k<4;k++){
      const a=k*Math.PI*.5,v=new T.Vector3(...start).addScaledVector(side,width*Math.cos(a)).addScaledVector(other,depth*Math.sin(a));
      ring.push([v.x,v.y,v.z]);
    }
    const c=color(tint);
    for(let k=0;k<4;k++)this.tri(ring[k],ring[(k+1)%4],end,c);
  }
}
function condor(kit:Atelier) {
  const bird=new T.Group();bird.name='Cóndor andino · adulto';
  const body=new Maquette();
  body.oval([0,.015,0],[.255,.223,.62],0x383c39);
  body.oval([0,.055,-.34],[.236,.195,.30],0x48483f);
  body.oval([0,.115,-.54],[.185,.147,.165],0xe9e0ca);
  body.oval([0,.118,-.686],[.106,.108,.179],0x9b7363);
  body.oval([0,.198,-.707],[.052,.07,.092],0x916957);
  body.point([0,.102,-.807],[0,.055,-.95],.067,.056,0xbfaa8d);
  for(const s of [-1,1]) {
    body.oval([s*.09,.141,-.727],[.023,.022,.023],0x272d2c);
    for(let i=0;i<3;i++) {
      const x=s*(.038+i*.066);
      body.point([x,.008,.28],[x*1.52,-.049,1.08-i*.084],.103,.04,i===0?0x343b3c:0x454947);
    }
  }
  const torso=body.mesh('Collar blanco, cabeza y cola',bird,true);torso.castShadow=true;
  for(const s of [-1,1]){
    const w=new Maquette(),p=(x:number,y:number,z:number):V=>[s*x,y,z];
    const shoulder=p(.105,0,-.28),wrist=p(1.43,.144,-.30),back=p(.41,.005,.48),edge=p(1.36,.1,.325),tip=p(2.23,.20,-.11);
    const ink=color(0x363c3d),upper=color(0x454a47);
    w.tri(shoulder,back,wrist,upper);w.tri(back,edge,wrist,ink);w.tri(wrist,edge,tip,ink);
    const panel=color(0xd0cec0), near=p(.57,.074,-.218),far=p(1.41,.148,-.238);
    w.tri(near,p(.65,.069,.083),far,panel);w.tri(p(.65,.069,.083),p(1.39,.153,.045),far,panel);
    // Ivory upper coverts are mirrored beneath, visible on a rising thermal.
    const under=color(0xa6a99d);
    w.tri(p(.58,.018,-.217),p(1.40,.124,-.237),p(.68,.015,.07),under);
    for(let k=0;k<6;k++){
      const r=k/5;
      w.point(p(1.45+.19*r,.117,-.208+.43*r),
        p(2.76-.51*r,.23-.21*r,-.38+.96*r),.117,.027,k%2?0x343a3a:0x444948);
    }
    for(let k=0;k<4;k++)w.point(p(.51+.2*k,.025+.018*k,.27),p(.66+.26*k,.004+.018*k,.55-.048*k),.116,.035,0x444948);
    const wing=w.mesh(s===1?'Ala derecha':'Ala izquierda',bird,true);wing.castShadow=true;
  }
  kit.root.add(bird);
  const second=bird.clone();second.scale.setScalar(.8);kit.root.add(second);
  const third=bird.clone();third.scale.setScalar(.73);kit.root.add(third);
  return (time:number)=>[bird,second,third].forEach((b,i)=>{
    const t=time*[.126,.097,.083][i]+[.09,2.4,4.29][i],rx=[16,12,16][i],rz=[10,9,10][i];
    b.position.set([-21,-24,8][i]+Math.cos(t)*rx,[15.3,18.3,20.2][i]+1.14*Math.sin(t*1.52+i),
      [-23,-35,-42][i]+Math.sin(t)*rz);
    const vx=-Math.sin(t)*rx,vz=Math.cos(t)*rz;
    b.rotation.order='YXZ';b.rotation.y=Math.atan2(-vx,-vz);
    b.rotation.z=.19+.13*Math.cos(t*2+i);b.rotation.x=-.041*Math.cos(t*1.52+i);
    const beat=.055*Math.sin(time*.93+i)+Math.pow(Math.max(0,Math.sin(time*.39+i)),8)*.21*Math.sin(time*3.8+i);
    b.children[1].rotation.z=-beat;b.children[2].rotation.z=beat;
  });
}

function vizcachas(kit:Atelier) {
  const body=new Maquette(),head=new Maquette(),animal=new T.Group();
  animal.name='Vizcacha de las sierras';
  body.oval([0,.317,.103],[.288,.336,.415],0x938776,[-.17,0,0]);
  body.oval([0,.422,-.10],[.221,.269,.216],0xab9e87,[-.15,0,0]);
  body.oval([0,.359,-.22],[.166,.218,.088],0xc6b79c);
  body.oval([.15,.161,.39],[.103,.108,.239],0x887b6b,[.2,-.53,0]);
  body.oval([.30,.175,.531],[.095,.132,.179],0x736d63,[-.53,.39,0]);
  for(const s of [-1,1]){
    body.oval([s*.206,.21,.115],[.129,.204,.228],0x9b8e79);
    body.oval([s*.202,.076,-.032],[.089,.061,.159],0xa69783);
    body.oval([s*.158,.28,-.178],[.062,.137,.070],0xa89880,[-.38,0,s*.14]);
    body.oval([s*.148,.205,-.23],[.052,.052,.096],0xc6b79e);
    for(let i=0;i<3;i++)body.point([s*(.158+i*.032),.063,-.133],[s*(.158+i*.032),.048,-.198],.012,.013,0x72695f);
    head.oval([s*.116,.158,.016],[.071,.152,.051],0x998e7e,[-.21,0,-s*.174]);
    head.oval([s*.118,.167,-.027],[.045,.108,.023],0xc2aa99,[-.18,0,-s*.174]);
  }
  head.oval([0,0,0],[.225,.195,.207],0xab9d85);
  for(const s of [-1,1]){
    head.oval([s*.142,-.033,-.074],[.097,.066,.132],0xe0d5be,[-.14,s*.14,s*.04]);
    head.oval([s*.152,.035,-.061],[.088,.039,.159],0x574e46,[-.23,s*.11,s*.04]);
    head.oval([s*.179,.059,-.127],[.043,.044,.032],0x302f2b);
    head.oval([s*.199,.075,-.145],[.012,.014,.011],0xe7d9bb);
    head.oval([s*.062,-.064,-.174],[.092,.074,.069],0xd3c2a8);
    for(let i=0;i<4;i++){
      const y=-.062+.014*i;
      head.point([s*.096,y,-.211],[s*(.257+i*.026),y+(i-1)*.025,-.256+i*.033],.0042,.0038,0xe5d6be);
    }
  }
  head.oval([0,-.047,-.237],[.048,.033,.026],0x686054);
  const torso=body.mesh('Patas, lomo y cola',animal,true);torso.castShadow=true;
  const face=head.mesh('Antifaz y bigotes',animal,true);face.position.set(0,.587,-.211);face.castShadow=true;
  const loci=[
    [2.67,16.9,-1.05,1.05],[3.57,16.07,-.20,.78],[-26.96,-21.5,2.22,1.22],[-27.54,-22.3,.55,.88],
    [19.9,-15.4,1.25,1.14],[21.0,-15.06,2.07,.83],[-12.6,6.52,-1.48,1.07],
  ];
  const cast=loci.map(([x,z,a,s],i)=>{
    const m=i?animal.clone():animal;m.scale.setScalar(s);
    m.position.set(x,ground(x,z)+.015,z);m.rotation.y=a;
    kit.root.add(m);kit.shade(x,z,.44*s,.38*s,.33);return m;
  });
  return (time:number)=>cast.forEach((m,i)=>{
    const [x,z,a,s]=loci[i],t=time+i*4.09,cycle=t%23;
    const hop=cycle<2.8 ? Math.sin(Math.PI*cycle/2.8)**2:0;
    const dx=Math.cos(a)*hop*.48,dz=Math.sin(a)*hop*.31;
    m.position.set(x+dx,ground(x+dx,z+dz)+.012+.085*hop*Math.abs(Math.sin(cycle*6)),z+dz);
    m.rotation.y=a+.29*Math.sin(t*.60)*Math.sin(t*.17);
    const f=m.children[1],nibble=Math.max(0,Math.sin(t*.56))**3;
    f.rotation.x=.07*Math.sin(t*.97)+.23*nibble*Math.abs(Math.sin(t*4.5));
    f.rotation.y=.17*Math.sin(t*.83);f.rotation.z=.068*Math.sin(t*.55);
    m.scale.y=s*(1+.012*Math.sin(t*3.2));
  });
}
function butterflies(kit:Atelier) {
  const geo=new Triangles(),p=color(0xfaf0cd);
  geo.tri([0,0,0],[.1,0,-.08],[.16,0,-.042],p);geo.tri([0,0,0],[.16,0,-.042],[.083,0,.048],p);
  geo.tri([0,0,.018],[.082,0,.02],[.068,0,.105],p);
  const count=21,inst=new T.InstancedMesh(geo.geometry(),new T.MeshBasicMaterial({side:T.DoubleSide}),count*2);
  const centers=[[2.7,21],[-4.8,12],[9,9],[-11,3],[16.4,-9],[21.7,-16],[-26,-18]];
  const rng=random(11536),d=new T.Object3D();
  const states=Array.from({length:count},(_,i)=>{
    const [x,z]=centers[i%centers.length],tone=color([0xe7cb77,0xbdcdb2,0xe0ac69][i%3]);
    inst.setColorAt(i*2,tone);inst.setColorAt(i*2+1,tone);
    return {x:x+rng()*1.7,z:z+rng()*1.7,a:rng()*6.28,sp:.45+rng()*.51,s:.63+rng()*.49};
  });
  inst.frustumCulled=false;inst.name='Mariposas del pastizal';kit.root.add(inst);
  return (time:number)=> {
    states.forEach((o,i)=>{
      const t=time*o.sp+o.a,x=o.x+.66*Math.cos(t)+.32*Math.cos(t*2.7),z=o.z+.63*Math.sin(t);
      const y=ground(x,z)+.78+.24*Math.sin(t*2.9);
      for(let k=0;k<2;k++){
        d.position.set(x,y,z);d.rotation.set(0,-t+(k?Math.PI:0),(k?-1:1)*(.33+.8*Math.abs(Math.sin(time*9.1+o.a))),'YXZ');
        d.scale.set(o.s,o.s,o.s);d.updateMatrix();inst.setMatrixAt(i*2+k,d.matrix);
      }
    });
    inst.instanceMatrix.needsUpdate=true;
  };
}
export function wildlife(kit: Atelier) {
  const birds=condor(kit),small=vizcachas(kit),wings=butterflies(kit);
  return (time:number)=>{birds(time);small(time);wings(time);};
}
