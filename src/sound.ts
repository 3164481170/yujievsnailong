import { asset } from './path'
import { laugh, moves, type Effect, type Hero } from './combat'

// 只轮换老板选定的独立短音，01/05 较长，整段播完，不截成半句。
const words = [1, 5, 7].map((i) => 'naiwa-jp-' + String(i).padStart(2, '0'))
const clips = ['yujie-daipai-sfx', 'naiwa-laugh-sfx', ...words]
export class Mixer {
  ctx?: AudioContext
  master?: GainNode
  muted = false
  voices = new Map<Hero, AudioBufferSourceNode>()
  laughVoice?: AudioBufferSourceNode
  samples = new Map<string, AudioBuffer>()
  index = 0
  unlock() {
    if (!this.ctx) {
      const ctx = (this.ctx = new AudioContext())
      this.master = ctx.createGain()
      this.master.connect(ctx.destination)
      this.volume()
      for (const id of clips) {
        fetch(asset('audio/' + id.split('-')[0] + '/' + id + '.wav'))
          .then((r) => r.arrayBuffer())
          .then((b) => ctx.decodeAudioData(b))
          .then((b) => this.samples.set(id, b))
          .catch(console.warn)
      }
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume()
  }
  volume() {
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.64
  }
  stop(hero: Hero) {
    this.voices.get(hero)?.stop()
    this.voices.delete(hero)
  }
  stopLaugh() {
    this.laughVoice?.stop()
    this.laughVoice = undefined
  }
  clear() {
    this.stop('yujie')
    this.stop('naiwa')
    this.stopLaugh()
  }
  resumeLaugh(frame: number) {
    const elapsed = (frame - laugh.startup) / 60
    if (elapsed < 0) return
    this.speakLaugh(elapsed)
  }
  playBuffer(id: string, limit: number, offset: number) {
    const b = this.samples.get(id)
    if (!b || !this.ctx) return
    const duration = Math.min(b.duration - offset, limit)
    if (duration <= 0) return
    const src = this.ctx.createBufferSource()
    src.buffer = b
    const amp = this.ctx.createGain(),
      now = this.ctx.currentTime
    amp.gain.setValueAtTime(0.94, now + Math.max(0, duration - 0.04))
    amp.gain.linearRampToValueAtTime(0, now + duration)
    src.connect(amp).connect(this.master!)
    src.start(now, offset, duration)
    return src
  }
  say(hero: Hero, id: string, limit = 4, offset = 0) {
    if (!this.samples.get(id) || !this.ctx) return
    this.stop(hero)
    const src = this.playBuffer(id, limit, offset)
    if (src) this.voices.set(hero, src)
  }
  speakLaugh(offset = 0) {
    const b = this.samples.get('naiwa-laugh-sfx')
    if (!b || !this.ctx) return
    this.stopLaugh()
    const src = this.playBuffer('naiwa-laugh-sfx', b.duration, offset)
    if (src) this.laughVoice = src
  }
  burst(start: number, end: number, duration: number, level: number, noise = false) {
    const ctx = this.ctx
    if (!ctx) return
    const now = ctx.currentTime,
      g = ctx.createGain()
    g.gain.setValueAtTime(0.001, now)
    g.gain.exponentialRampToValueAtTime(level, now + 0.008)
    g.gain.exponentialRampToValueAtTime(0.001, now + duration)
    g.connect(this.master!)
    let freq: AudioParam, src: AudioScheduledSourceNode
    if (noise) {
      const b = ctx.createBuffer(1, Math.ceil(duration * ctx.sampleRate), ctx.sampleRate)
      const d = b.getChannelData(0)
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
      const filter = ctx.createBiquadFilter(),
        s = ctx.createBufferSource()
      filter.type = 'bandpass'
      s.buffer = b
      s.connect(filter).connect(g)
      freq = filter.frequency
      src = s
    } else {
      const s = ctx.createOscillator()
      s.connect(g)
      freq = s.frequency
      src = s
    }
    freq.setValueAtTime(start, now)
    freq.exponentialRampToValueAtTime(end, now + duration)
    src.start()
    src.stop(now + duration)
  }
  play(e: Effect, h: Hero) {
    const heavy = e.move && moves[e.move].rank >= 3
    switch (e.cue) {
      case 'attack':
        this.burst(500, 2700, 0.21, 0.42, true)
        if (h === 'yujie') this.say(h, 'yujie-daipai-sfx')
        else if (e.move === 'ultimate') this.stop(h)
        else this.say(h, words[this.index++ % words.length])
        break
      case 'interrupt':
        this.stop(h)
        if (h === 'naiwa') this.stopLaugh()
        break
      case 'impact':
        this.burst(heavy ? 145 : 212, 43, heavy ? 0.36 : 0.18, 0.95)
        this.burst(5000, 166, 0.18, 0.9, true)
        break
      case 'guard':
        this.burst(1200, 620, 0.21, 0.35)
        this.burst(4000, 1200, 0.16, 0.65, true)
        break
      case 'ko':
        this.burst(150, 23, 1.1, 1)
        this.burst(3000, 40, 1.3, 1, true)
        break
      case 'laugh':
        this.resumeLaugh(laugh.startup)
        break
      case 'super':
        this.burst(60, 940, 0.55, 0.6)
        break
      case 'fight':
        this.burst(750, 575, 0.52, 0.45)
        break
      case 'dust':
        this.burst(350, 77, 0.13, 0.3, true)
    }
  }
}
