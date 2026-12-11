import { registerHooks } from 'node:module'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Scene } from 'three'
// Resolve extensionless TypeScript imports the same way as the browser build.
registerHooks({resolve(specifier,context,next) {
  if(specifier.startsWith('./') && context.parentURL?.endsWith('.ts') && !/\.\w+$/.test(specifier)) return next(specifier+'.ts',context)
  return next(specifier,context)
}})
const {createWorld, SPAWN, SITES}=await import('../src/world.ts')
const {createToki}=await import('../src/toki.ts')

test('el mundo tiene un camino continuo desde la aparición hasta cada eco',()=>{
  const scene=new Scene(),world=createWorld(scene),visited=new Set(),queue=[[SPAWN.x,SPAWN.z]]
  assert.equal(SITES.length,3)
  assert.equal(world.passable(SPAWN.x,SPAWN.z),true)
  visited.add(`${SPAWN.x},${SPAWN.z}`)
  for(let i=0;i<queue.length;i++){
    const [x,z]=queue[i]
    for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const xx=x+a,zz=z+b,k=`${xx},${zz}`
      if(visited.has(k)||!world.passable(xx,zz)||!world.passable(x+a*.5,z+b*.5))continue
      visited.add(k);queue.push([xx,zz])
    }
    assert.ok(queue.length<50000,'El valle debe tener límites transitables')
  }
  for(const s of SITES) {
    assert.ok(world.passable(s.x,s.z),s.name)
    assert.ok(Number.isFinite(world.height(s.x,s.z)))
    assert.ok(queue.some(([x,z])=>Math.hypot(s.x-x,s.z-z)<1.5),`Sendero interrumpido: ${s.name}`)
  }
  assert.ok(!world.passable(1000,1000))
  for(const t of [0,.016,30,300])world.update(t,.016)
})
test('Toki conserva una malla finita al caminar, correr, saltar y ladrar',()=>{
  const dog=createToki()
  for(const [t,s,j,b] of [[0,0,false,0],[1,.5,false,0],[2,1,false,0],[3,.7,true,0],[4,0,false,1]]){
    dog.animate(t,s,j,b)
    dog.root.updateMatrixWorld(true)
    const bounds=new Box3().setFromObject(dog.root)
    assert.ok(bounds.max.y>1 && bounds.max.y<2)
    assert.ok([...bounds.min.toArray(),...bounds.max.toArray()].every(Number.isFinite))
  }
})
