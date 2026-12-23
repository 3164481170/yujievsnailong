export const moves = {
  light_punch: {
    startup: 5,
    active: 4,
    recovery: 9,
    damage: 5,
    push: 4,
    stun: 16,
    gain: 10,
    reach: 153,
    dash: 12,
    stop: 4,
    rank: 1,
  },
  light_kick: {
    startup: 7,
    active: 5,
    recovery: 12,
    damage: 7,
    push: 5,
    stun: 18,
    gain: 13,
    reach: 184,
    dash: 20,
    stop: 4,
    rank: 2,
  },
  heavy_punch: {
    startup: 11,
    active: 5,
    recovery: 19,
    damage: 13,
    push: 10,
    stun: 24,
    gain: 19,
    reach: 201,
    dash: 31,
    stop: 8,
    rank: 3,
  },
  heavy_kick: {
    startup: 15,
    active: 6,
    recovery: 22,
    damage: 16,
    push: 14,
    stun: 27,
    gain: 22,
    reach: 210,
    dash: 42,
    stop: 8,
    rank: 3,
  },
  ultimate: {
    startup: 12,
    active: 16,
    recovery: 32,
    damage: 34,
    push: 23,
    stun: 46,
    gain: 0,
    reach: 409 * 0.5,
    dash: 65,
    stop: 14,
    rank: 4,
  },
}
// 大脚踹脚尖最远仍到起点前方 591 px。将腿长差额均摊到未命中的有效帧。
const kickAdvance = (591 - moves.ultimate.dash - moves.ultimate.reach) / moves.ultimate.active
export type Move = keyof typeof moves
export type Pose =
  | Exclude<Move, 'ultimate'>
  | 'idle'
  | 'walk'
  | 'jump'
  | 'crouch'
  | 'block'
  | 'hit'
  | 'knockdown'
  | 'win'
export type Hero = 'yujie' | 'naiwa'
export const names = { yujie: '雨姐', naiwa: '奶蛙' }
export const specials = { yujie: '大脚踹', naiwa: '捧腹大笑' }
export const wavePeriod = 18
export const laugh = {
  ...moves.ultimate,
  dash: 0,
  active: 6 * wavePeriod,
  // naiwa-laugh-sfx.wav 长 3.531 秒（约 212 帧）。笑声在起手第 12 帧开始，
  // 收招设为 104 帧，使 12 + 108 + 104 = 224 帧覆盖整段大笑后再结束。
  recovery: 104,
  reach: 396,
  damage: 3,
  push: 3.5,
  stun: 6,
  stop: 0,
}
export type Wave = { x: number; y: number; radius: number; index: number }
// 扫过上一帧到本帧之间的圆环，波前到达受击框才算命中。
function crosses(wave: Wave, b: Box) {
  const dx = Math.abs(wave.x - b.x - b.w / 2)
  const dy = Math.abs(wave.y - b.y - b.h / 2)
  const near = Math.hypot(Math.max(0, dx - b.w / 2), Math.max(0, dy - b.h / 2))
  const far = Math.hypot(dx + b.w / 2, dy + b.h / 2)
  return near <= wave.radius && far >= wave.radius - laugh.reach / wavePeriod
}
export type Input = { dir: number; up: boolean; down: boolean; attack?: Move }
export const neutral = (): Input => ({ dir: 0, up: false, down: false })
export type Box = { x: number; y: number; w: number; h: number }
export const floor = 606
export const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x))
export class Fighter {
  hero: Hero
  x: number
  face: number
  y = 0
  vy = 0
  vx = 0
  hp = 100
  trail = 100
  energy = 0
  state: Pose | 'ultimate' = 'idle'
  frame = 0
  stun = 0
  invincible = 0
  low = false
  guarding = false
  connected = false
  combo = 0
  displayHits = 0
  hitTimer = 0
  buffer?: Move
  ttl = 0
  constructor(hero: Hero, p: number) {
    this.hero = hero
    this.x = p ? 928 : 352
    this.face = p ? -1 : 1
  }
  change(state: Fighter['state']) {
    if (this.state !== state) {
      this.frame = 0
      this.state = state
    }
  }
  get move() {
    if (this.laughing) return laugh
    return this.state in moves ? moves[this.state as Move] : undefined
  }
  get laughing() {
    return this.hero === 'naiwa' && this.state === 'ultimate'
  }
  get wave(): Wave | undefined {
    const age = this.frame - laugh.startup
    if (!this.laughing || age < 0 || age >= laugh.active) return
    return {
      x: this.x,
      y: floor - 190,
      index: Math.floor(age / wavePeriod),
      radius: (((age % wavePeriod) + 1) * laugh.reach) / wavePeriod,
    }
  }
  get pushbox(): Box {
    return { x: this.x - 69, y: floor - this.y - 210, w: 138, h: 210 }
  }
  get hurtbox(): Box {
    const h = (this.hero === 'yujie' ? 338 : 280) * (this.low ? 0.66 : this.y ? 0.83 : 1)
    return { x: this.x - 64, y: floor - this.y - h, w: 128, h }
  }
  get hitbox(): Box | undefined {
    const m = this.move
    if (this.laughing || !m || this.frame < m.startup || this.frame >= m.startup + m.active) return
    const big = m.rank === 4
    return {
      x: this.x + (this.face < 0 ? -m.reach : 0),
      y: floor - this.y - (big ? 325 : 262),
      w: m.reach,
      h: big ? 295 : 117,
    }
  }
}
type Cue = 'attack' | 'impact' | 'guard' | 'dust' | 'ko' | 'laugh' | 'interrupt' | 'super' | 'fight'
export type Effect = { cue: Cue; p: number; x: number; y: number; move?: Move }
function overlaps(a: Box, b: Box) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
}

class CPU {
  delay = 0
  dir = 0
  guard = 0
  read(me: Fighter, rival: Fighter): Input {
    const i = neutral(),
      d = Math.abs(me.x - rival.x)
    if (me.stun) {
      this.guard = 14
      this.delay = 0
      return i
    }
    if (this.guard > 0) {
      this.guard--
      i.dir = -me.face
      return i
    }
    if (me.move) return i
    if (--this.delay <= 0) {
      this.delay = 7 + Math.floor(Math.random() * 11)
      const r = Math.random()
      this.dir = 0
      if (me.energy >= 100 && d < (me.hero === 'naiwa' ? laugh.reach - 45 : 545))
        i.attack = 'ultimate'
      else if (rival.move && d < 290 && r < 0.46) this.guard = 15
      else if (d > 257) {
        this.dir = me.face
        if (d > 420 && r < 0.09) i.up = true
      } else if (r < 0.62) {
        const options: Move[] =
          d < 210
            ? ['light_punch', 'light_kick', 'heavy_kick', 'heavy_punch']
            : ['heavy_punch', 'heavy_kick']
        i.attack = options[Math.floor(Math.random() * options.length)]
      } else this.dir = r < 0.84 ? me.face : -me.face
    }
    i.dir = this.dir
    return i
  }
}

export class Match {
  fighters: Fighter[]
  solo: boolean
  cpu = new CPU()
  wins = [0, 0]
  round = 1
  time = 99 * 60
  phase: 'intro' | 'fight' | 'end' | 'result' = 'intro'
  ticks = 0
  freeze = 0
  flash = 0
  caster = 0
  winner = -1
  events: Effect[] = []
  constructor(first: Hero, solo: boolean) {
    this.solo = solo
    this.fighters = [new Fighter(first, 0), new Fighter(first === 'yujie' ? 'naiwa' : 'yujie', 1)]
  }
  emit(cue: Cue, p: number, move?: Move, x = this.fighters[p].x, y = floor) {
    this.events.push({ cue, p, move, x, y })
  }
  step(inputs: Input[]) {
    this.events = []
    if (this.phase === 'result') return
    for (const f of this.fighters) f.trail = Math.max(f.hp, f.trail - 0.46)
    if (this.phase === 'fight') {
      if (this.solo && !this.flash && !this.freeze)
        inputs[1] = this.cpu.read(this.fighters[1], this.fighters[0])
      inputs.forEach((input, p) => {
        if (input.attack) {
          this.fighters[p].buffer = input.attack
          this.fighters[p].ttl = 7
        }
      })
    }
    if (this.flash > 0) {
      this.flash--
      return
    }
    if (this.freeze > 0) {
      this.freeze--
      return
    }
    this.ticks++
    if (this.phase === 'intro') {
      if (this.ticks === 66) this.emit('fight', 0)
      if (this.ticks >= 100) {
        this.phase = 'fight'
        this.ticks = 0
      }
      return
    }
    if (this.phase === 'end') {
      this.fighters.forEach((f, p) => {
        f.frame++
        this.physics(f, p)
        if (p === this.winner && this.ticks === 18) f.change('win')
        if (f.state === 'knockdown') {
          // Leave room for the full horizontal sprite even at the stage wall.
          f.x += (clamp(f.x, 197, 1083) - f.x) * 0.32
        }
      })
      this.separate(138 + Math.min(116, this.ticks * 7))
      if (this.ticks >= 165) {
        if (this.wins.includes(2)) {
          this.phase = 'result'
          return
        }
        this.fighters = this.fighters.map((f, p) => new Fighter(f.hero, p))
        this.time = 99 * 60
        this.round++
        this.ticks = 0
        this.phase = 'intro'
        this.cpu = new CPU()
      }
      return
    }
    this.time--
    this.fighters.forEach((f, p) => this.update(f, p, inputs[p]))
    this.separate()
    // Record both contacts before applying damage so equal-frame attacks can trade.
    const contacts = this.fighters.map((f, p) => {
      const target = this.fighters[1 - p],
        box = f.hitbox,
        wave = f.wave
      if (
        !f.connected &&
        target.invincible <= 0 &&
        target.state !== 'knockdown' &&
        (wave ? crosses(wave, target.hurtbox) : box && overlaps(box, target.hurtbox))
      )
        return { move: f.state as Move, wave }
    })
    contacts.forEach((contact, p) => {
      if (contact) this.strike(p, contact.move, contact.wave)
    })
    const [a, b] = this.fighters
    if (!this.time || !a.hp || !b.hp) {
      this.winner = a.hp === b.hp ? -1 : a.hp > b.hp ? 0 : 1
      if (this.winner >= 0) this.wins[this.winner]++
      this.phase = 'end'
      this.ticks = 0
      this.flash = 0
      this.fighters.forEach((f, p) => {
        // Hold the finishing attack through hitstop before switching to the win pose.
        if (this.winner !== p) f.change(this.winner < 0 && f.hp ? 'idle' : 'knockdown')
        else if (!f.move || f.laughing) f.change('win')
        f.low = false
        f.hitTimer = 0
        this.emit('interrupt', p)
      })
      if (!a.hp || !b.hp) this.emit('ko', 0)
    }
  }
  physics(f: Fighter, p: number) {
    f.x += f.vx
    f.vx *= 0.83
    if (f.y || f.vy) {
      f.y += f.vy
      f.vy -= 1.04
      if (f.y <= 0) {
        f.y = f.vy = 0
        this.emit('dust', p)
      }
    }
    f.x = clamp(f.x, 100, 1180)
  }
  separate(width = 138) {
    const [a, b] = this.fighters
    if (width > 138 ? Math.abs(a.x - b.x) < width : overlaps(a.pushbox, b.pushbox)) {
      const margin = width > 138 ? 100 + Math.min(97, this.ticks * 6) : 100
      const mid = clamp((a.x + b.x) / 2, margin + width / 2, 1280 - margin - width / 2)
      const sign = a.x === b.x ? a.face : Math.sign(b.x - a.x)
      if (a.laughing || b.laughing) {
        const [fixed, other] = a.laughing ? [a, b] : [b, a]
        const gap = (a.laughing ? sign : -sign) * width
        const next = fixed.x + gap
        other.x = next < margin || next > 1280 - margin ? fixed.x - gap : next
      } else {
        a.x = mid - (width / 2) * sign
        b.x = mid + (width / 2) * sign
      }
    }
    if (a.x !== b.x) {
      a.face = Math.sign(b.x - a.x)
      b.face = -a.face
    }
  }
  update(f: Fighter, p: number, i: Input) {
    f.frame++
    f.hitTimer--
    if (f.invincible > 0) f.invincible--
    if (--f.ttl < 0) f.buffer = undefined
    this.physics(f, p)
    if (f.stun > 0) {
      if (--f.stun) return
      if (f.state === 'knockdown') f.invincible = 14
      f.combo = 0
      f.change('idle')
    }
    const m = f.move
    if (m) {
      if (f.laughing) {
        const age = f.frame - laugh.startup
        if (age === 0) this.emit('laugh', p, 'ultimate')
        if (age >= 0 && age < laugh.active && age % wavePeriod === 0) f.connected = false
      }
      const cancel =
        f.connected &&
        f.buffer &&
        moves[f.buffer].rank > m.rank &&
        f.frame >= m.startup + m.active &&
        (f.buffer !== 'ultimate' || f.energy === 100)
      if (!cancel && f.frame < m.startup + m.active + m.recovery) {
        if (f.frame >= m.startup - 3 && f.frame < m.startup) f.x += (f.face * m.dash) / 3
        if (f.state === 'ultimate' && f.hitbox && !f.connected) f.x += f.face * kickAdvance
        f.x = clamp(f.x, 100, 1180)
        return
      }
      // 大笑声覆盖整段收招，收招结束才停声。
      if (f.laughing) this.emit('interrupt', p)
      f.change('idle')
    }
    f.guarding = f.low = false
    if (f.y) {
      f.change('jump')
      f.x = clamp(f.x + i.dir * 8.2, 100, 1180)
      return
    }
    const attack = f.buffer
    if (attack && (attack !== 'ultimate' || f.energy === 100)) {
      f.change(attack)
      f.buffer = undefined
      f.connected = false
      if (attack === 'ultimate') {
        if (f.laughing) f.vx = 0
        f.energy = 0
        this.flash = 26
        this.caster = p
        this.emit('super', p, attack)
      }
      this.emit('attack', p, attack)
    } else if (i.up) {
      f.vy = 23
      f.change('jump')
      this.emit('dust', p)
    } else {
      f.low = i.down
      f.guarding = i.dir === -f.face
      const rival = this.fighters[1 - p]
      const threatened =
        rival.move && Math.abs(f.x - rival.x) < (rival.laughing ? laugh.reach + 64 : 370)
      f.change(
        f.guarding && (threatened || i.down)
          ? 'block'
          : i.down
            ? 'crouch'
            : i.dir
              ? 'walk'
              : 'idle',
      )
      if (f.state === 'walk') f.x = clamp(f.x + i.dir * (f.guarding ? 4.1 : 6.2), 100, 1180)
    }
  }
  strike(p: number, move: Move, wave?: Wave) {
    const f = this.fighters[p],
      t = this.fighters[1 - p],
      m = wave ? { ...laugh, damage: laugh.damage + wave.index } : moves[move],
      knockdown = move === 'ultimate' && !wave,
      guard = t.guarding
    f.connected = true
    t.hp = Math.max(0, t.hp - (guard ? Math.ceil(m.damage * 0.12) : m.damage))
    t.vx = f.face * m.push * (guard ? 0.5 : 1)
    t.stun = guard ? Math.ceil(m.stun * 0.57) : m.stun
    t.change(guard ? 'block' : knockdown ? 'knockdown' : 'hit')
    t.frame = 0
    if (!guard) {
      t.low = false
      t.buffer = undefined
      f.displayHits = ++t.combo
      f.hitTimer = 48
      if (knockdown) t.vy = 10
      this.emit('interrupt', 1 - p)
    }
    f.energy = Math.min(100, f.energy + (guard ? Math.ceil(m.gain * 0.55) : m.gain))
    t.energy = Math.min(100, t.energy + (guard ? 5 : Math.ceil(m.damage * 0.84)))
    this.freeze = Math.max(this.freeze, guard && !wave ? 3 : m.stop)
    this.emit(
      guard ? 'guard' : 'impact',
      p,
      move,
      t.x - f.face * 51,
      floor - t.y - (t.low ? 137 : 206),
    )
  }
}
