import * as T from 'three'
import {random} from './world-land'

// Two seamless, seeded surface paintings. The broad dry-brush strokes remain
// visible at a distance; quartz flecks and grasses only resolve close to Toki.
function paint(granite:boolean) {
  const size=256, bytes=new Uint8Array(size*size*4), rng=random(granite?223:487)
  const grid=Float32Array.from({length:64},()=>rng())
  const value=(x:number,y:number)=>{
    const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy
    const cell=(i:number,j:number)=>grid[(i&7)+8*(j&7)]
    const a=fx*fx*(3-2*fx),b=fy*fy*(3-2*fy)
    return (cell(ix,iy)*(1-a)+cell(ix+1,iy)*a)*(1-b)+(cell(ix,iy+1)*(1-a)+cell(ix+1,iy+1)*a)*b
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size,v=y/size,p=(y*size+x)*4
    const wash=value(u*8,v*8)*19+value(u*32,v*32)*10
    const stria=granite?Math.pow(.5+.5*Math.sin(2*Math.PI*(v*5+u*2+value(u*8,v*8)*1.5)),14)*20:0
    const c=203+wash+rng()*12+stria
    bytes[p]=Math.min(255,c+2);bytes[p+1]=Math.min(255,c+1);bytes[p+2]=Math.min(255,c);bytes[p+3]=255
  }
  const dab=(x:number,y:number,brightness:number)=>{
    const p=4*((Math.round(x)&255)+size*(Math.round(y)&255))
    for(let i=0;i<3;i++)bytes[p+i]=Math.min(255,Math.max(0,bytes[p+i]+brightness))
  }
  for(let k=0;k<(granite?2600:1500);k++) {
    const x=rng()*size,y=rng()*size,angle=granite?rng()*2.2:rng()*.8-1.6
    const n=1+Math.floor(rng()**2*(granite?5:6)),c=rng()<.45?13:-16
    for(let j=0;j<n;j++){dab(x+j*Math.cos(angle),y+j*Math.sin(angle),c);if(j&&rng()<.35)dab(x+j*Math.cos(angle),y+j*Math.sin(angle)+1,c*.55)}
  }
  const tex=new T.DataTexture(bytes,size,size)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true
  tex.anisotropy=4;tex.needsUpdate=true
  return tex
}
export function dressSurfaces(root:T.Group) {
  const earth=paint(false),stone=paint(true)
  root.traverse(o=>{
    if(!(o instanceof T.Mesh)||!(o.material instanceof T.MeshLambertMaterial))return
    const isLand=o.name==='Pastizal y senderos de tierra'
    if(!isLand&&!/bóveda de granito|· (rock|slab)$|Cordones de las Sierras/.test(o.name))return
    const g=o.geometry as T.BufferGeometry, pos=g.getAttribute('position'),normal=g.getAttribute('normal'),uv=new Float32Array(pos.count*2)
    const scale=isLand?.31:o.name.startsWith('Cordones')?.10:.56
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
      const side=!isLand&&Math.abs(normal.getY(i))<.56
      uv[2*i]=(side&&Math.abs(normal.getX(i))>Math.abs(normal.getZ(i))?z:x)*scale
      uv[2*i+1]=(side?y:z)*scale
    }
    g.setAttribute('uv',new T.BufferAttribute(uv,2))
    o.material.map=isLand?earth:stone
    o.material.needsUpdate=true
  })
}
