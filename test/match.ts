import test from 'node:test'
import assert from 'node:assert/strict'
import { Match, moves, neutral, type Move, type Input, type Hero } from '../src/combat.ts'

function duel(hero: Hero = 'yujie') {
  const g = new Match(hero, false)
  advance(g, 100)
  g.fighters[0].x = 500
  g.fighters[1].x = 665
  return g
}
function advance(g: Match, n: number, p1: Partial<Input> = {}, p2: Partial<Input> = {}) {
  for (let j = 0; j < n; j++)
    g.step([
      { ...neutral(), ...p1 },
      { ...neutral(), ...p2 },
    ])
}
for (const hero of ['yujie', 'naiwa'] as const) {
  for (const attack of Object.keys(moves) as Move[]) {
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
  advance(g, 38)
  assert.equal(g.fighters[0].hp, 66)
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
