export type Position={x:number,z:number,yaw:number}
export type Save={progress:number, position?:Position}
export type Preferences={sound:boolean, volume:number, quality:'alta'|'media'}
const SAVE='toki.sierra.adventure.v1', PREF='toki.sierra.settings.v1'
function read(key:string): Record<string,unknown> | null {
  try {const value=JSON.parse(localStorage.getItem(key) ?? 'null'); return value && typeof value==='object' ? value : null } catch {return null}
}
function write(key:string, value:unknown) {try {localStorage.setItem(key,JSON.stringify(value));return true} catch{return false}}
export function readSave():Save|null {
  const s=read(SAVE)
  if(!s || typeof s.progress!=='number' || !Number.isInteger(s.progress) || s.progress<0 || s.progress>3) return null
  const p=s.position as Position|undefined
  const position=p && [p.x,p.z,p.yaw].every(v=>typeof v==='number' && Number.isFinite(v)) ? {x:p.x,z:p.z,yaw:p.yaw}:undefined
  return {progress:s.progress,position}
}
export const saveGame=(s:Save)=>write(SAVE,s)
export function readPrefs():Preferences {
  const p=read(PREF)
  return {sound:p?.sound!==false,volume:typeof p?.volume==='number' && Number.isFinite(p.volume) ? Math.min(1,Math.max(0,p.volume)):.55,quality:p?.quality==='media'?'media':'alta'}
}
export const savePrefs=(p:Preferences)=>write(PREF,p)
