// All audio is synthesized locally. No samples, downloads or autoplay on entry.
export class Soundscape {
  private ctx?: AudioContext
  private master?: GainNode
  private interval?: number
  private step = 0
  private volume = .55
  private enabled = true
  private awake = false
  set(on:boolean, volume:number) {
    this.enabled = on
    this.volume = volume
    this.master?.gain.setTargetAtTime(on && this.awake ? volume * .68 : 0, this.ctx!.currentTime, .14)
  }
  async wake() {
    this.awake = true
    if (!this.enabled) return
    try {
      if (!this.ctx) {
        this.ctx = new AudioContext()
        this.master = this.ctx.createGain()
        this.master.gain.value = 0
        this.master.connect(this.ctx.destination)
        const n = this.ctx.sampleRate * 4, buf = this.ctx.createBuffer(1,n,this.ctx.sampleRate)
        const data = buf.getChannelData(0)
        let last = 0
        for(let i=0;i<n;i++) { last = (last+(Math.random()*2-1)*.025)/1.025; data[i]=last*(.55+.18*Math.sin(i/n*Math.PI*2)) }
        const noise = this.ctx.createBufferSource(), low = this.ctx.createBiquadFilter()
        low.type='lowpass'; low.frequency.value=980; noise.buffer=buf; noise.loop=true
        noise.connect(low).connect(this.master); noise.start()
        this.interval = window.setInterval(()=> {
          if(!this.enabled || document.hidden || !this.awake) return
          const notes=[220,329.63,392,293.66,246.94,329.63,440,392,196,293.66,349.23,293.66]
          this.tone(notes[this.step++%notes.length],2.7,.045)
        },1950)
      }
      if (this.ctx.state==='suspended') await this.ctx.resume()
      this.set(this.enabled,this.volume)
    } catch { /* Audio may be unavailable; exploration still works. */ }
  }
  sleep(){ this.awake=false; this.set(this.enabled,this.volume) }
  private tone(hz:number,duration:number,level:number,delay=0) {
    if(!this.ctx || !this.master || !this.enabled) return
    const t=this.ctx.currentTime+delay, osc=this.ctx.createOscillator(), amp=this.ctx.createGain()
    osc.type='sine'; osc.frequency.value=hz
    amp.gain.setValueAtTime(.0001,t);amp.gain.exponentialRampToValueAtTime(level,t+.045)
    amp.gain.exponentialRampToValueAtTime(.0001,t+duration)
    osc.connect(amp).connect(this.master);osc.start(t);osc.stop(t+duration+.01)
    osc.onended=()=>{osc.disconnect();amp.disconnect()}
  }
  echo(i:number) { [0,5,7,12].forEach((v,n)=>this.tone(261.6*2**((i*2+v)/12),1.9,.13,n*.16)) }
  rune(i:number) {const f=[293.66,392,493.88][i];if(f){this.tone(f,.86,.21);this.tone(f*2,.41,.035)}}
  bark(){
    if(!this.ctx || !this.master || !this.enabled) return
    const ctx=this.ctx,t=ctx.currentTime,osc=ctx.createOscillator(),f=ctx.createBiquadFilter(),amp=ctx.createGain()
    osc.type='sawtooth';osc.frequency.setValueAtTime(175,t);osc.frequency.exponentialRampToValueAtTime(295,t+.035);osc.frequency.exponentialRampToValueAtTime(95,t+.19)
    f.type='bandpass';f.Q.value=1.6;f.frequency.setValueAtTime(1100,t);f.frequency.exponentialRampToValueAtTime(480,t+.19)
    amp.gain.setValueAtTime(.0001,t);amp.gain.linearRampToValueAtTime(.34,t+.025);amp.gain.exponentialRampToValueAtTime(.0001,t+.21)
    osc.connect(f).connect(amp).connect(this.master);osc.start(t);osc.stop(t+.22);osc.onended=()=>{osc.disconnect();f.disconnect();amp.disconnect()}
  }
  dispose(){clearInterval(this.interval);void this.ctx?.close()}
}
