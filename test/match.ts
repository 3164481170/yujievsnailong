import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { frameFile, frameFiles } from '../src/frames.ts'
import {
  Match,
  moves,
  neutral,
  laugh,
  wavePeriod,
  type Move,
  type Input,
  type Hero,
} from '../src/combat.ts'

function duel(hero: Hero = 'yujie') {
  const g = new Match(hero, false)
  advance(g, 100)
  g.fighters[0].x = 500
  g.fighters[1].x = 665
  return g
}

test('正式帧清单不重不漏，均为 1280 × 960 RGBA PNG', () => {
  assert.equal(new Set(frameFiles).size, 92)
  assert.equal(frameFiles.filter((file) => file.includes('/yujie/')).length, 43)
  assert.equal(frameFiles.filter((file) => file.includes('/naiwa/')).length, 49)
  for (const file of frameFiles) {
    const bytes = readFileSync(new URL('../public/assets/' + file, import.meta.url))
    assert.equal(bytes.toString('hex', 0, 8), '89504e470d0a1a0a', file)
    assert.equal(bytes.readUInt32BE(16), 1280, file)
    assert.equal(bytes.readUInt32BE(20), 960, file)
    assert.equal(bytes[25], 6, file)
  }
})

test('普通攻击有效期对应伸拳或伸脚，换边只镜像不换图', () => {
  const impact = {
    light_punch: 'light_punch_03',
    heavy_punch: 'light_punch_02',
    light_kick: 'light_kick_01',
    heavy_kick: 'heavy_kick_01',
  }
  for (const fighter of duel().fighters) {
    for (const attack of Object.keys(impact) as (keyof typeof impact)[]) {
      fighter.change(attack)
      const move = moves[attack]
      const name = fighter.hero === 'naiwa' ? impact[attack] : attack + '_02'
      for (let frame = 0; frame < move.startup + move.active + move.recovery; frame++) {
        fighter.frame = frame
        const file = frameFile(fighter)
        assert.ok(frameFiles.includes(file))
        assert.equal(file.endsWith('/' + name + '.png'), !!fighter.hitbox)
        fighter.face *= -1
        assert.equal(frameFile(fighter), file)
      }
    }
  }
})

test('大脚踹两段有效图和大笑六轮逐帧对齐，打断立即切换', () => {
  const [yujie, naiwa] = duel().fighters
  yujie.change('ultimate')
  naiwa.change('ultimate')
  for (const [frame, index] of [
    [0, 1],
    [11, 1],
    [12, 2],
    [19, 2],
    [20, 3],
    [27, 3],
    [28, 4],
  ]) {
    yujie.frame = frame
    assert.equal(frameFile(yujie), `fighters-v2/yujie/big_kick_0${index}.png`)
  }
  const total = laugh.startup + laugh.active + laugh.recovery
  for (let frame = 0; frame < total; frame++) {
    naiwa.frame = frame
    const name =
      frame < 12
        ? `start_0${1 + Math.floor(frame / 6)}`
        : frame < 120
          ? `loop_0${1 + Math.floor(((frame - 12) % 18) / 3)}`
          : `end_0${frame < 120 + laugh.recovery / 2 ? 1 : 2}`
    assert.equal(frameFile(naiwa), `fighters-v2/naiwa/laugh_${name}.png`)
  }
  naiwa.frame = 45
  naiwa.stun = 6
  naiwa.change('hit')
  assert.equal(frameFile(naiwa), 'fighters-v2/naiwa/hit_01.png')
})

function advance(g: Match, n: number, p1: Partial<Input> = {}, p2: Partial<Input> = {}) {
  for (let j = 0; j < n; j++)
    g.step([
      { ...neutral(), ...p1 },
      { ...neutral(), ...p2 },
    ])
}
for (const hero of ['yujie', 'naiwa'] as const) {
  for (const attack of Object.keys(moves) as Move[]) {
    if (hero === 'naiwa' && attack === 'ultimate') continue
    test(hero + ' ' + attack + ' frame data, hitstop, single contact', () => {
      const g = duel(hero),
        [a, b] = g.fighters,
        m = moves[attack]
      if (attack === 'ultimate') a.energy = 100
      advance(g, 1, { attack })
      if (attack === 'ultimate') {
        assert.equal(g.flash, 26)
        advance(g, 26)
      }
      advance(g, m.startup - 1)
      assert.equal(b.hp, 100)
      assert.equal(a.hitbox, undefined)
      advance(g, 1)
      assert.ok(a.hitbox)
      assert.equal(b.hp, 100 - m.damage)
      assert.equal(b.stun, m.stun)
      assert.equal(g.freeze, m.stop)
      assert.equal(a.energy, m.gain)
      advance(g, m.stop)
      assert.equal(b.stun, m.stun)
      advance(g, m.active)
      assert.equal(a.hitbox, undefined)
      advance(g, m.recovery)
      assert.equal(a.state, 'idle')
      assert.equal(b.hp, 100 - m.damage)
    })
  }
}
test('大脚踹左右脚尖对齐样帧，末帧最远仍为 591 px，命中后停冲', () => {
  for (const face of [-1, 1]) {
    for (const distance of [590, 592]) {
      const g = duel(),
        [a, b] = g.fighters
      const start = face === 1 ? 280 : 1000
      a.x = start
      b.x = start + face * (distance + b.hurtbox.w / 2)
      a.energy = 100
      advance(g, 1, { attack: 'ultimate' })
      advance(g, 26 + moves.ultimate.startup - 1)
      for (let frame = 0; frame < moves.ultimate.active; frame++) {
        assert.equal(b.hp, 100)
        advance(g, 1)
        const box = a.hitbox!
        const toe = face === 1 ? box.x + box.w : box.x
        assert.ok(Math.abs((toe - a.x) * face - 409 / 2) < 1e-6)
        if (frame === moves.ultimate.active - 1)
          assert.ok(Math.abs((toe - start) * face - 591) < 1e-6)
      }
      assert.equal(b.hp, distance === 590 ? 66 : 100)
    }
    const g = duel(),
      [a, b] = g.fighters
    b.x = a.x + face * 300
    a.energy = 100
    advance(g, 1, { attack: 'ultimate' })
    advance(g, 26 + moves.ultimate.startup)
    assert.equal(b.hp, 66)
    const contact = a.x
    advance(g, moves.ultimate.stop + moves.ultimate.active - 1)
    assert.equal(a.x, contact)
  }
})
test('standing and crouching guard reduce damage', () => {
  for (const down of [true, false]) {
    const g = duel()
    advance(g, 1, { attack: 'heavy_punch' })
    advance(g, 11, {}, { dir: 1, down })
    assert.equal(g.fighters[1].state, 'block')
    assert.equal(g.fighters[1].hp, 98)
    assert.equal(g.fighters[1].low, down)
  }
})
test('confirmed light punch chains into kick then heavy punch', () => {
  const g = duel(),
    [a, b] = g.fighters
  advance(g, 1, { attack: 'light_punch' })
  advance(g, 5)
  advance(g, 1, { attack: 'light_kick' })
  advance(g, 14)
  assert.equal(a.displayHits, 2)
  advance(g, 1, { attack: 'heavy_punch' })
  advance(g, 19)
  assert.equal(a.displayHits, 3)
  assert.equal(b.hp, 75)
})
test('pushboxes separate on the ground, face flips after a cross-up', () => {
  const g = duel(),
    [a, b] = g.fighters
  advance(g, 100, { dir: 1 }, { dir: -1 })
  assert.equal(b.x - a.x, 138)
  advance(g, 1, { up: true })
  advance(g, 44, { dir: 1 })
  assert.equal(a.face, -1)
  assert.ok(a.x - b.x >= 138)
})
test('no meter, no ultimate', () => {
  const g = duel()
  advance(g, 1, { attack: 'ultimate' })
  assert.equal(g.flash, 0)
  assert.equal(g.fighters[0].state, 'idle')
})
test('timeout draw, KO, second win, result', () => {
  const g = duel()
  g.time = 1
  advance(g, 266)
  assert.deepEqual(g.wins, [0, 0])
  for (let n = 1; n <= 2; n++) {
    g.fighters[1].hp = 1
    g.fighters[1].x = g.fighters[0].x + 172
    advance(g, 1, { attack: 'light_punch' })
    advance(g, 5)
    assert.equal(g.fighters[1].state, 'knockdown')
    assert.ok(g.events.some((e) => e.cue === 'interrupt' && e.p === 1))
    assert.equal(g.fighters[0].state, 'light_punch')
    advance(g, 22)
    assert.equal(g.fighters[0].state, 'win')
    assert.equal(g.wins[0], n)
    advance(g, 247)
  }
  assert.equal(g.phase, 'result')
})
test('AI uses a charged ultimate in range', () => {
  const g = duel()
  g.solo = true
  g.fighters[1].energy = 100
  advance(g, 1)
  assert.equal(g.fighters[1].state, 'ultimate')
  assert.equal(g.caster, 1)
  advance(g, 26 + laugh.startup + 4)
  assert.equal(g.fighters[0].hp, 97)
  assert.equal(g.fighters[1].x, 665)
  assert.ok(g.fighters[0].vx < 0)
})
function startLaugh(g: Match) {
  const [a] = g.fighters
  a.energy = 100
  advance(g, 1, { attack: 'ultimate' })
  assert.equal(a.energy, 0)
  assert.equal(g.flash, 26)
  advance(g, 26 + laugh.startup - 1)
  assert.equal(a.wave, undefined)
  advance(g, 1)
  assert.ok(g.events.some((e) => e.cue === 'laugh'))
}
test('捧腹大笑原地发出六圈，触及才命中，逐圈增伤并震退，收招停声', () => {
  const g = duel('naiwa'),
    [a, b] = g.fighters
  startLaugh(g)
  const hits = []
  for (let frame = 0; frame < laugh.active; frame++) {
    assert.equal(a.x, 500)
    assert.equal(a.y, 0)
    assert.equal(a.hitbox, undefined)
    assert.equal(a.wave?.index, Math.floor(frame / wavePeriod))
    if (frame < 4) assert.equal(b.hp, 100)
    const hp = b.hp
    advance(g, 1, { dir: 1, up: true })
    if (hp !== b.hp) {
      hits.push(hp - b.hp)
      assert.ok(b.vx > 0)
      assert.equal(b.state, 'hit')
    }
  }
  assert.deepEqual(hits, [3, 4, 5, 6, 7, 8])
  assert.equal(a.wave, undefined)
  assert.ok(!g.events.some((e) => e.cue === 'interrupt' && e.p === 0))
  advance(g, laugh.recovery - 1)
  assert.equal(a.state, 'ultimate')
  assert.ok(!g.events.some((e) => e.cue === 'interrupt' && e.p === 0))
  advance(g, 1)
  assert.ok(g.events.some((e) => e.cue === 'interrupt' && e.p === 0))
  assert.equal(a.state, 'idle')
})
test('大招时长覆盖完整大笑音频，收招后才停声', () => {
  const wav = readFileSync(new URL('../public/assets/audio/naiwa/naiwa-laugh-sfx.wav', import.meta.url))
  const rate = wav.readUInt32LE(24)
  const blockAlign = wav.readUInt16LE(32)
  let offset = 12,
    dataSize = 0
  while (offset + 8 <= wav.length) {
    const id = wav.toString('ascii', offset, offset + 4),
      size = wav.readUInt32LE(offset + 4)
    if (id === 'data') {
      dataSize = size
      break
    }
    offset += 8 + size + (size % 2)
  }
  const soundFrames = Math.ceil((dataSize / blockAlign / rate) * 60)
  assert.equal(laugh.recovery, soundFrames - laugh.active)
  assert.equal(laugh.startup + laugh.active + laugh.recovery, laugh.startup + soundFrames)
})
test('圈外不受伤，晚进入范围按当前波次结算，蹲防每圈只掉一点', () => {
  const g = duel('naiwa'),
    [, b] = g.fighters
  b.x = 970
  startLaugh(g)
  advance(g, wavePeriod * 3)
  assert.equal(b.hp, 100)
  b.x = 680
  advance(g, wavePeriod)
  assert.equal(b.hp, 94)
  advance(g, wavePeriod * 2, {}, { dir: 1, down: true })
  assert.equal(b.hp, 92)
})
test('挤压不移动施法者，首波硬直结束后可反击，打断音波和笑声', () => {
  const g = duel('naiwa'),
    [a, b] = g.fighters
  b.x = 638
  startLaugh(g)
  advance(g, 3, {}, { dir: -1 })
  assert.equal(a.x, 500)
  assert.equal(b.hp, 97)
  advance(g, laugh.stun, {}, { attack: 'light_punch' })
  advance(g, moves.light_punch.startup)
  assert.equal(a.state, 'hit')
  assert.ok(g.events.some((e) => e.cue === 'interrupt' && e.p === 0))
  advance(g, 140)
  assert.equal(b.hp, 97)
})
test('大笑击倒和超时均立即收波、双方停声', () => {
  for (const ko of [true, false]) {
    const g = duel('naiwa'),
      [a, b] = g.fighters
    startLaugh(g)
    if (ko) b.hp = 3
    else g.time = 4
    advance(g, 4)
    assert.equal(g.phase, 'end')
    assert.equal(a.wave, undefined)
    for (const p of [0, 1]) assert.ok(g.events.some((e) => e.cue === 'interrupt' && e.p === p))
    assert.equal(b.state, 'knockdown')
  }
})
test('起手被抢攻不会发出笑声，也不会返还能量', () => {
  const g = duel('naiwa'),
    [a, b] = g.fighters
  a.energy = 100
  advance(g, 1, { attack: 'ultimate' }, { attack: 'light_punch' })
  advance(g, 26 + moves.light_punch.startup)
  assert.equal(a.state, 'hit')
  assert.ok(a.energy < 10)
  for (let j = 0; j < 160; j++) {
    advance(g, 1)
    assert.ok(!g.events.some((e) => e.cue === 'laugh'))
  }
  assert.equal(b.hp, 100)
})
test('同时命中时即使奶蛙先受击，本帧已有的音波仍按本圈伤害结算', () => {
  const g = duel(),
    [a, b] = g.fighters
  b.change('ultimate')
  b.frame = laugh.startup + 2 * wavePeriod + 3
  a.change('light_punch')
  a.frame = moves.light_punch.startup - 1
  advance(g, 1)
  assert.deepEqual([a.hp, b.hp], [95, 95])
  assert.equal(b.wave, undefined)
  assert.equal(a.state, 'hit')
})
test('simultaneous strikes trade without side advantage', () => {
  const g = duel()
  advance(g, 1, { attack: 'light_punch' }, { attack: 'light_punch' })
  advance(g, 5)
  assert.deepEqual(
    g.fighters.map((f) => f.hp),
    [95, 95],
  )
})
