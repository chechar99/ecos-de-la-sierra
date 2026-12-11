import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { readSave, saveGame, readPrefs, savePrefs } from '../src/state.ts'

let data
beforeEach(() => {
  data = new Map()
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  }})
})
test('recupera un eco, la posición y la orientación tras volver del menú', () => {
  const game = { progress: 1, position: { x: 1, z: -5, yaw: .22 } }
  assert.equal(readSave(), null)
  assert.equal(saveGame(game), true)
  assert.deepEqual(readSave(), game)
})
test('un progreso completo sigue siendo una partida para exploración libre', () => {
  saveGame({ progress: 3 }); assert.equal(readSave().progress, 3)
})
test('ignora datos corruptos y recupera ecos aunque la posición no sea válida', () => {
  data.set('toki.sierra.adventure.v1', '{')
  assert.equal(readSave(), null)
  for (const progress of [-1, 4, .5, '2']) {
    saveGame({ progress }); assert.equal(readSave(), null)
  }
  saveGame({ progress: 2, position: { x: 1, z: 'NaN', yaw: 0 } })
  assert.deepEqual(readSave(), { progress: 2, position: undefined })
})
test('las preferencias sobreviven al reinicio sin alterar la partida', () => {
  const settings = { volume: 0, sound: false, quality: 'media' }
  saveGame({ progress: 1 });savePrefs(settings)
  assert.deepEqual(readPrefs(), settings)
  assert.equal(readSave().progress, 1)
})
test('no falla si el navegador bloquea el almacenamiento', () => {
  const fail=()=>{throw new Error('Storage disabled')}
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:fail,setItem:fail}})
  assert.equal(readSave(), null)
  assert.equal(readPrefs().quality, 'alta')
  assert.equal(saveGame({progress:0}), false)
})
