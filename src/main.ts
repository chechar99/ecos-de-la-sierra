import '@fontsource/manrope/latin-400.css'
import '@fontsource/manrope/latin-600.css'
import '@fontsource/manrope/latin-700.css'
import '@fontsource/cormorant-garamond/latin-500.css'
import '@fontsource/cormorant-garamond/latin-500-italic.css'
import './style.css'
import {icon, rose, type Icon} from './icons'
import {Soundscape} from './audio'
import {controls,echoes,journal} from './field'
import {readSave,readPrefs,saveGame,savePrefs,type Save} from './state'
import type {createGame} from './game'

const $=<T extends HTMLElement=HTMLElement>(s:string)=>document.querySelector<T>(s)!
const button=(id:string,label:string,k:Icon,extra='')=>`<button class="tool ${extra}" data-action="${id}" title="${label}" aria-label="${label}">${icon(k)}</button>`
const action=(id:string,txt:string,k:Icon,primary=false)=>`<button class="menu-action ${primary?'primary':''}" data-action="${id}">${icon(k)}<span>${txt}</span>${icon('right','chevron')}</button>`
const sound=new Soundscape(), prefs=readPrefs()
sound.set(prefs.sound,prefs.volume)
let save:Save|null=readSave(),game:Awaited<ReturnType<typeof createGame>>|null=null
let playing=false, loading=false, modal='',guideTab='senderos',fromPause=false,saveOK=true
let lastFocus:HTMLElement|null=null, sequence:number[]=[],puzzleMessage='',puzzlePlaying=false,puzzleGeneration=0
const melody=[0,2,1], sectionNames=['Agua','Viento','Piedra']
$('#app').innerHTML=`
<main class="shell" id="shell">
  <div class="key-art" aria-hidden="true"></div><div class="veil"></div><div class="motes" aria-hidden="true">${Array.from({length:18},(_,i)=>`<i style="--x:${(i*41+8)%100}%;--y:${(i*37+44)%86+9}%;--delay:-${i*1.7}s;--size:${i%3+1}px"></i>`).join('')}</div>
  <div id="world" hidden aria-label="Mundo 3D de Toki"></div>
  <header class="masthead">
    <div class="brand" aria-label="Toki Aventuras"><span class="brand-mark"><span></span>${icon('paw')}</span><span class="wordmark">TOKI<small>AVENTURAS</small></span></div>
    <div class="head-tools"><span class="menu-state"><i></i><span id="mode-label">MENÚ PRINCIPAL</span></span><i class="vline"></i>
    ${button('audio','Silenciar sonido','sound')}${button('settings','Ajustes','settings')}${button('full','Pantalla completa','full','fullscreen')}</div>
  </header>
  <section class="title-screen" id="title-screen">
    <div class="headline"><div class="kicker"><b></b> UNA AVENTURA DE TOKI</div>
      <h1>Ecos de la<br><em>Sierra</em></h1>
      <div class="title-flourish" aria-hidden="true"><i></i><b></b><i></i></div>
      <p class="intro">Guiá a Toki entre ríos, cuevas y montañas para despertar los ecos de las sierras de Córdoba.</p>
      <div class="actions">${action('start',save?'Continuar aventura':'Iniciar aventura','play',true)}${action('guide','Diario de campo','book')}</div>
    </div>
    <aside class="location">${rose}<div><span class="overline">TERRITORIO DE EXPLORACIÓN</span><strong>Sierras de Córdoba</strong><small>ARGENTINA <b>◆</b> 31° 37′ S &nbsp;64° 46′ O</small></div></aside>
  </section>
  <footer class="title-footer"><div class="foot-info">${icon('route')}<span>AVENTURA 3D</span><i></i><span>UN JUGADOR</span></div><div class="foot-right"><button data-action="controls">${icon('keys')}Controles</button><i></i><span>V. 1.0</span></div></footer>
  <section id="hud" hidden aria-label="Indicadores de exploración"><div class="quest"><span class="overline" id="quest-count"></span><strong id="quest-title"></strong><small id="quest-distance"></small></div>
    <div class="compass-hud">${icon('compass')}<span id="compass-text">N</span><i></i><b id="pointer">↑</b></div>
    <div class="hud-tools">${button('guide','Diario de campo','book')}${button('pause','Pausar aventura','pause')}</div>
    <div class="interact" hidden id="interact"><kbd>E</kbd> Ladrá para despertar el eco</div>
    <div class="game-help"><kbd>WASD</kbd> Mover <kbd>Espacio</kbd> Saltar <kbd>E</kbd> Ladrar <kbd>Esc</kbd> Pausa</div>
    <div class="touch-controls"><div class="stick" id="stick" aria-label="Palanca de movimiento"><i></i></div><div class="touch-buttons">${button('jump','Saltar','jump')}${button('bark','Ladrar','paw')}</div></div>
  </section>
  <div id="loading" hidden><span class="loader">${icon('paw')}</span><span class="overline">ENTRANDO EN LA SIERRA</span><p>El valle despierta…</p></div>
  <div id="toast" role="status"></div>
  <dialog id="dialog" aria-labelledby="modal-title"></dialog>
</main>`
const dialog=$<HTMLDialogElement>('#dialog')
function refreshSound(){
  const el=$<HTMLButtonElement>('[data-action=audio]'), active=prefs.sound && prefs.volume>0
  el.title=el.ariaLabel=active?'Silenciar sonido':'Activar sonido'; el.innerHTML=icon(active?'sound':'mute')
  el.setAttribute('aria-pressed',String(active));sound.set(prefs.sound,prefs.volume)
}
refreshSound()
function persist(){if(save){const before=saveOK;saveOK=saveGame(save);if(!saveOK&&before)notify('El navegador no permite guardar la partida en este dispositivo.')}}
let toastTimer=0
function notify(text:string){$('#toast').textContent=text;$('#toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=window.setTimeout(()=>$('#toast').classList.remove('visible'),3500)}
function toggleSound(){prefs.sound=!(prefs.sound&&prefs.volume>0);if(prefs.sound&&!prefs.volume)prefs.volume=.55;savePrefs(prefs);refreshSound();if(prefs.sound)void sound.wake();if(modal==='settings')renderModal()}
function settings(){
  return `<div class="setting-row"><div><strong>Sonido del valle</strong><small>Música, ambiente y ladridos</small></div><button class="switch ${prefs.sound?'on':''}" role="switch" aria-label="Sonido del valle" aria-checked="${prefs.sound}" data-action="toggle-sound"><i></i></button></div>
  <div class="setting-row"><label for="volume"><strong>Volumen</strong><small id="volume-label">${Math.round(prefs.volume*100)} %</small></label><input id="volume" type="range" min="0" max="100" value="${Math.round(prefs.volume*100)}"/></div>
  <div class="setting-row"><div><strong>Calidad gráfica</strong><small>Resolución y sombras del mundo 3D</small></div><div class="segments">${(['media','alta'] as const).map(q=>`<button data-action="quality-${q}" aria-pressed="${q===prefs.quality}">${q==='alta'?'Alta':'Media'}</button>`).join('')}</div></div>
  <p class="touch-note">${icon('check')} Las preferencias se guardan en este navegador.</p>`
}
function setModal(which:string){
  if(!modal)lastFocus=document.activeElement instanceof HTMLElement?document.activeElement:null
  if(modal==='puzzle'&&which!=='puzzle'){puzzleGeneration++;puzzlePlaying=false}
  modal=which
  if(game)game.setPaused(true)
  if(!dialog.open)dialog.showModal()
  renderModal()
}
function closeModal(){
  if(['settings','controls','guide'].includes(modal)&&fromPause){fromPause=false;setModal('pause');return}
  if(modal==='reset'){setModal('pause');return}
  puzzleGeneration++;puzzlePlaying=false; modal='';fromPause=false
  if(dialog.open)dialog.close();game?.setPaused(false)
  if(playing)$('#world').focus({preventScroll:true});else lastFocus?.focus({preventScroll:true})
}
function renderModal(){
  const progress=save?.progress??0
  let title='',label='',body=''
  if(modal==='guide'){
    label='BITÁCORA DE TOKI';title='Diario de campo'
    body=`<nav class="tabs" aria-label="Secciones del diario">${[['senderos','Los tres ecos'],['fauna','Fauna serrana']].map(([key,text])=>`<button data-action="tab-${key}" aria-pressed="${guideTab===key}">${text}</button>`).join('')}</nav>${journal(guideTab,progress)}`
  }else if(modal==='controls'){label='MANUAL DE EXPLORACIÓN';title='Controles';body=controls
  }else if(modal==='settings'){label='PREFERENCIAS';title='Ajustes';body=settings()
  }else if(modal==='pause'){
    label='UN ALTO EN EL CAMINO';title='Aventura en pausa'
    body=`<p class="lead">${saveOK?'Tu recorrido está guardado en este dispositivo.':'Tu progreso se conserva solo en esta sesión.'}</p><div class="panel-actions">${action('resume','Seguir explorando','play',true)}${action('guide','Diario de campo','book')}${action('settings','Ajustes','settings')}${action('controls','Controles','keys')}</div><div class="sub-actions"><button data-action="home">Volver a la portada</button><button data-action="reset">Nueva partida</button></div>`
  }else if(modal==='reset'){
    label='NUEVO RECORRIDO';title='¿Volver al inicio?';body=`<p class="lead">Se reemplazará la partida de este navegador. Toki volverá al sendero y los tres ecos quedarán por descubrir.</p><div class="panel-actions">${action('confirm-reset','Empezar de nuevo','reset',true)}${action('pause','Conservar partida','right')}</div>`
  }else if(modal==='discovery'){
    const e=echoes[progress-1];label=`ECO DESPERTADO · 0${progress} / 03`;title=e.name;body=`<div class="discovery-icon">${icon(e.icon)}</div><p class="lead large">${e.discovery}</p><p class="next-clue"><span class="overline">SIGUIENTE PISTA</span>${echoes[progress]?.clue??''}</p>${action('resume','Seguir la huella','arrow',true)}`
  }else if(modal==='puzzle'){
    label='LA CUEVA RESPONDE';title='La voz de la piedra'
    body=`<p class="lead">La cueva canta tres notas. Observá las piedras y repetí su orden para despertar el último eco.</p><div class="runes">${echoes.map((e,i)=>`<button class="rune" data-action="rune-${i}" ${puzzlePlaying?'disabled':''}>${icon(e.icon)}<span>${sectionNames[i]}</span><kbd>${i+1}</kbd></button>`).join('')}</div><div class="sequence" aria-label="Progreso">${[0,1,2].map(n=>`<i class="${sequence.length>n?'filled':''}"></i>`).join('')}</div><p class="puzzle-status" role="status">${puzzleMessage||'Escuchá el llamado de la cueva.'}</p>${action('melody','Repetir el llamado','sound')}`
  }else if(modal==='ending'){
    label='LOS TRES ECOS · AVENTURA COMPLETADA';title='La sierra canta'
    body=`<div class="discovery-icon">${icon('paw')}</div><p class="lead large">Agua, viento y piedra responden a un solo ladrido. Toki levanta las orejas: el valle ha recuperado su voz.</p><div class="panel-actions">${action('resume','Explorar libremente','compass',true)}${action('guide','Ver el diario completo','book')}${action('home','Volver a la portada','right')}</div>`
  }else if(modal==='error'){
    label='MUNDO 3D NO DISPONIBLE';title='No se pudo abrir el valle'
    body=`<p class="lead">El juego necesita WebGL 2. Activá la aceleración gráfica de tu navegador o probá con otro dispositivo. Tu partida no se perdió.</p>${action('retry','Volver a intentar','reset',true)}`
  }
  const focused=dialog.querySelector<HTMLElement>(':focus')?.dataset.action
  dialog.innerHTML=`<div class="panel-head"><span class="kicker"><b></b>${label}</span>${button('close','Cerrar','close')}</div><h2 id="modal-title">${title}</h2><div class="panel-body">${body}</div>`
  if(focused)dialog.querySelector<HTMLButtonElement>(`[data-action="${focused}"]`)?.focus({preventScroll:true})
}
async function start(fresh=false){
  if(loading)return
  if(game){game.dispose();game=null}
  if(dialog.open)dialog.close();modal='';fromPause=false;loading=true;$('#loading').hidden=false
  void sound.wake()
  const session:Save=fresh||!save?{progress:0}:{...save}
  const world=$('#world');world.hidden=false;world.tabIndex=-1
  try{
    const {createGame}=await import('./game')
    game=await createGame(world,{
      hud:({distance,bearing,heading,near})=>{
        const n=session.progress, cardinal=['N','NE','E','SE','S','SO','O','NO']
        $('#quest-count').textContent=n<3?`ECO 0${n+1} / 03`:'TRES ECOS DESPERTADOS'
        $('#quest-title').textContent=n<3?echoes[n].name:'Exploración libre'
        $('#quest-distance').textContent=n<3?`${echoes[n].place} · ${Math.round(distance)} m`:'La sierra ha recuperado su voz.'
        $('#compass-text').textContent=cardinal[(Math.round(heading/45)%8+8)%8]
        $('#pointer').style.transform=`rotate(${bearing-heading}deg)`;$('#pointer').hidden=n>=3;$('#interact').hidden=!near||n>=3
      },
      bark:()=>sound.bark(), echo:(i)=>{
        if(modal||i!==session.progress||!playing)return
        if(i===2){sequence=[];puzzleMessage='';setModal('puzzle');playMelody()}
        else award(i)
      },
      save:p=>{session.position=p;if(playing){save=session;persist()}}, pause:()=>{if(!modal&&playing)setModal('pause')}
    },{...session,quality:prefs.quality})
    save=session;playing=true;persist()
    $('#shell').classList.add('playing');$('#title-screen').hidden=true;$('#hud').hidden=false;world.focus()
    notify(session.progress<3?'Seguí la señal dorada. Ladrá junto a ella para despertar el eco.':'Los tres ecos están despiertos. El valle es tuyo para explorar.')
  }catch(err){
    console.error('No se pudo iniciar el mundo 3D',err);home();setModal('error')
  }finally{loading=false;$('#loading').hidden=true}
}
function award(i:number){
  if(!save||save.progress!==i)return
  save.progress=i+1;game?.setProgress(save.progress);persist();sound.echo(i)
  setModal(i===2?'ending':'discovery')
}
function home(){
  if(game){game.setPaused(true);game.dispose();game=null}
  playing=false;modal='';fromPause=false;puzzleGeneration++;if(dialog.open)dialog.close()
  $('#shell').classList.remove('playing');$('#hud').hidden=true;$('#world').replaceChildren();$('#world').hidden=true;$('#title-screen').hidden=false
  $('[data-action="start"] span').textContent=save?'Continuar aventura':'Iniciar aventura';$('[data-action=start]').focus()
}
function playMelody(){
  const generation=++puzzleGeneration
  sequence=[];puzzlePlaying=true;puzzleMessage='Observá qué piedra se ilumina…';renderModal()
  melody.forEach((v,i)=>{window.setTimeout(()=>{
    if(modal!=='puzzle'||generation!==puzzleGeneration)return
    const r=$(`[data-action=rune-${v}]`);r.classList.add('lit');sound.rune(v)
    $('.puzzle-status').textContent=`La cueva llama: ${sectionNames[v]}.`
    window.setTimeout(()=>r.classList.remove('lit'),650)
  },420+i*950)})
  window.setTimeout(()=>{if(modal==='puzzle'&&generation===puzzleGeneration){puzzlePlaying=false;puzzleMessage='Tu turno: tocá las tres piedras en orden.';renderModal()}},3300)
}
function rune(v:number){
  if(modal!=='puzzle'||puzzlePlaying)return
  sound.rune(v)
  if(v!==melody[sequence.length]){sequence=[];puzzleMessage='El eco se deshizo. Probá otra vez o repetí el llamado.'}
  else{sequence.push(v);puzzleMessage=`${sequence.length} de 3 notas en armonía.`}
  if(sequence.length===3)award(2);else renderModal()
}
async function fullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else notify('Este navegador no admite pantalla completa.')}catch{notify('Pantalla completa no disponible en esta ventana.')}}
document.addEventListener('fullscreenchange',()=>{const el=$('[data-action=full]');el.innerHTML=icon(document.fullscreenElement?'exitfull':'full');el.title=el.ariaLabel=document.fullscreenElement?'Salir de pantalla completa':'Pantalla completa'})
document.addEventListener('click',event=>{
  const el=(event.target as Element)?.closest<HTMLElement>('[data-action]');if(!el)return
  const a=el.dataset.action!
  if(a==='audio'||a==='toggle-sound'){toggleSound();return}
  void sound.wake()
  if(a==='start'||a==='retry'){void start();return}
  if(a==='resume'||a==='close'){closeModal();return}
  if(a==='full'){void fullscreen();return}
  if(a==='home'){home();return}
  if(a==='confirm-reset'){void start(true);return}
  if(a==='jump'){game?.jump();return}
  if(a==='bark'){game?.bark();return}
  if(a==='melody'){playMelody();return}
  if(a.startsWith('rune-')){rune(Number(a.slice(-1)));return}
  if(a.startsWith('quality-')){prefs.quality=a==='quality-alta'?'alta':'media';game?.setQuality(prefs.quality);savePrefs(prefs);renderModal();return}
  if(a.startsWith('tab-')){guideTab=a.slice(4);renderModal();return}
  if(['guide','controls','settings','reset','pause'].includes(a)){fromPause=modal==='pause'&&a!=='reset';if(a==='guide')guideTab='senderos';setModal(a)}
})
dialog.addEventListener('cancel',e=>{e.preventDefault();closeModal()})
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal()}})
document.addEventListener('input',e=>{const el=e.target as HTMLInputElement;if(el.id==='volume'){prefs.volume=Number(el.value)/100;savePrefs(prefs);refreshSound();$('#volume-label').textContent=`${el.value} %`;void sound.wake()}})
document.addEventListener('keydown',e=>{if(modal==='puzzle'&&['1','2','3'].includes(e.key)&&!e.repeat){e.preventDefault();rune(Number(e.key)-1)}})
document.addEventListener('visibilitychange',()=>{if(document.hidden){sound.sleep();if(playing&&!modal)setModal('pause')}})
const stick=$('#stick');let finger:number|null=null
function updateStick(e:PointerEvent){if(finger!==e.pointerId||!game)return;const r=stick.getBoundingClientRect(),radius=r.width*.35,dx=(e.clientX-r.left-r.width/2)/radius,dy=(e.clientY-r.top-r.height/2)/radius,scale=Math.max(1,Math.hypot(dx,dy));stick.style.setProperty('--dx',`${dx/scale*radius}px`);stick.style.setProperty('--dy',`${dy/scale*radius}px`);game.setMove(dx/scale,-dy/scale)}
stick.addEventListener('pointerdown',e=>{if(finger!==null)return;finger=e.pointerId;stick.setPointerCapture(finger);updateStick(e)})
stick.addEventListener('pointermove',updateStick)
stick.addEventListener('lostpointercapture',()=>{finger=null;stick.style.setProperty('--dx','0px');stick.style.setProperty('--dy','0px');game?.setMove(0,0)})
window.addEventListener('pagehide',()=>{if(playing){game?.setPaused(true);persist()}sound.sleep()})
