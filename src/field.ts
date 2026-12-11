import { icon, type Icon } from './icons'

export const echoes:{name:string,place:string,clue:string,discovery:string,icon:Icon}[]=[
  {name:'El eco del agua',place:'El vado del río',clue:'Seguí el sendero hasta las piedras que cruzan el río.',discovery:'Entre dos piedras del vado, el río devolvió el ladrido de Toki como una campana de agua.',icon:'wave'},
  {name:'El eco del viento',place:'El mirador del cóndor',clue:'Subí al mirador y buscá la señal bajo el vuelo del cóndor.',discovery:'En lo alto de la sierra, el viento sostuvo una nota tan larga como el vuelo del cóndor.',icon:'wind'},
  {name:'El eco de la piedra',place:'La cueva de los ecos',clue:'Entrá en la cueva y llamá a la última piedra.',discovery:'La roca respondió desde el fondo de la cueva. Por primera vez, los tres ecos sonaron juntos.',icon:'crystal'}
]
// Topography vignette: an original relief engraving, not a geographical chart.
export const mapArt=`<svg class="map-art" viewBox="0 0 480 106" aria-label="Sendero ilustrado: río, mirador y cueva" role="img"><defs><pattern id="grid" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M18 0H0V18" fill="none" stroke="#b3c9b0" stroke-opacity=".09"/></pattern></defs><rect width="480" height="106" fill="url(#grid)"/><g fill="none" stroke="#9eaa8b" stroke-width="1" opacity=".58"><path d="m-20 66 44-40 20 21 9-9 24 26m-62-23 10-12 9 10 5-2M65 70l26-29 17 20m59-7 32-37 16 22 17-11 38 41m-83-37 9-6 6 6 3-3m61 32 17-19 18 21m44 2 31-41 19 21 11-8 39 38m-82-23 13-16 7 11 7-1"/><path d="M-5 80q40-20 76-5t76 1m165-3q32-8 68 3t110-4" opacity=".5"/></g><path d="M10 105C96 77 30 88 100 69s2-25 46-42 22-18 20-30" fill="none" stroke="#8ac4c3" opacity=".45" stroke-width="3"/><path d="M92 76Q124 90 156 61T224 38Q265 33 287 61t99 9" fill="none" stroke="#ddc991" stroke-dasharray="3 5"/><g fill="#e2c481" stroke="#162b30" stroke-width="2">${[[92,76],[224,38],[386,70]].map(([x,y])=>`<path d="m${x} ${y-5} 5 5-5 5-5-5z"/>`).join('')}</g></svg>`
export function journal(tab:string,progress:number) {
  if(tab==='fauna')return `<p class="lead">Dos habitantes del monte que podés encontrar en tu recorrido.</p>
    <article class="entry"><div class="plate">${icon('wind')}</div><div><span class="overline">AVE · ALTURAS</span><h3>Cóndor andino</h3><p>Planea sobre la quebrada con las alas abiertas. Buscá su silueta desde el mirador.</p><i>Vultur gryphus</i></div></article>
    <article class="entry"><div class="plate">${icon('paw')}</div><div><span class="overline">MAMÍFERO · MONTE</span><h3>Vizcacha</h3><p>Al caer la tarde sale de su refugio. Mirá con atención entre las piedras y los pastos.</p><i>Lagostomus maximus</i></div></article>`
  return `${mapArt}<div class="journal-meta"><span class="overline">CUADERNO DE EXPLORACIÓN</span><span>${progress} / 3 ecos</span></div>
    ${echoes.map((e,i)=>`<article class="entry ${i<progress?'found':''}"><div class="plate">${icon(i<progress?'check':e.icon)}</div><div><span class="overline">0${i+1} &nbsp; / &nbsp; ${i<progress?'DESCUBIERTO':e.place.toUpperCase()}</span><h3>${e.name}</h3><p>${i<progress?e.discovery:e.clue}</p></div></article>`).join('')}`
}
export const controls=`
  <div class="control-list">${[
    ['Mover a Toki','W A S D','o flechas'],['Correr','Mayús','mientras te movés'],['Saltar','Espacio',''],['Ladrar / despertar un eco','E','junto a una señal'],['Girar la cámara','Arrastrar','sobre el paisaje'],['Pausar','Esc','']
  ].map(([label,key,note])=>`<div><span>${label}</span><aside>${note?`<small>${note}</small>`:''}<kbd>${key}</kbd></aside></div>`).join('')}</div>
  <p class="touch-note">${icon('gamepad')} En pantalla táctil, mové la palanca con el pulgar izquierdo y girá la cámara con el derecho.</p>`
