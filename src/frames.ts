import { laugh, moves, wavePeriod, type Fighter, type Hero } from './combat.ts'

const common = {
  idle: 4,
  walk: 6,
  jump: 3,
  crouch: 2,
  block: 2,
  crouch_block: 2,
  hit: 2,
  knockdown: 3,
  win: 3,
  light_punch: 3,
  heavy_punch: 3,
  light_kick: 3,
  heavy_kick: 3,
}
const sequences = {
  yujie: { ...common, big_kick: 4 },
  naiwa: { ...common, laugh_start: 2, laugh_loop: 6, laugh_end: 2 },
}

const naiwaOrder: Record<string, string[]> = {
  idle: ['idle_01', 'idle_02', 'walk_01', 'idle_04'],
  walk: ['idle_03', 'walk_02', 'walk_03', 'walk_04', 'walk_05', 'walk_06'],
  light_punch: ['light_punch_01', 'light_punch_03', 'heavy_punch_01'],
  heavy_punch: ['heavy_punch_02', 'light_punch_02', 'light_kick_02'],
  light_kick: ['heavy_punch_03', 'light_kick_01', 'heavy_kick_02'],
  heavy_kick: ['light_kick_03', 'heavy_kick_01', 'heavy_kick_03'],
}

function path(hero: Hero, action: string, index: number) {
  const override = hero === 'naiwa' ? naiwaOrder[action]?.[index] : undefined
  const name = override ?? `${action}_${String(index + 1).padStart(2, '0')}`
  return `fighters-v2/${hero}/${name}.png`
}

export const frameFiles = (Object.keys(sequences) as Hero[]).flatMap((hero) =>
  Object.entries(sequences[hero]).flatMap(([action, count]) =>
    Array.from({ length: count }, (_, index) => path(hero, action, index)),
  ),
)

export function frameFile(fighter: Fighter) {
  const { hero, state, frame, vy, low, stun } = fighter
  switch (state) {
    case 'idle':
      return path(hero, state, Math.floor(frame / 12) % common.idle)
    case 'walk': {
      const step = Math.floor(frame / 5) % common.walk
      return path(hero, state, fighter.guarding ? common.walk - 1 - step : step)
    }
    case 'jump':
      return path(hero, state, vy > 12 ? 0 : vy < -12 ? 2 : 1)
    case 'crouch':
      return path(hero, state, frame < 4 ? 0 : 1)
    case 'block':
      return path(hero, low ? 'crouch_block' : state, stun > 0 ? 1 : 0)
    case 'hit':
      return path(hero, state, frame < stun ? 0 : 1)
    case 'knockdown':
      return path(hero, state, frame < 7 ? 0 : fighter.y || frame < 14 ? 1 : 2)
    case 'win':
      return path(hero, state, Math.min(2, Math.floor(frame / 12)))
    case 'ultimate': {
      if (hero === 'yujie') {
        const age = frame - moves.ultimate.startup
        const active = moves.ultimate.active
        return path(hero, 'big_kick', age < 0 ? 0 : age < active / 2 ? 1 : age < active ? 2 : 3)
      }
      const age = frame - laugh.startup
      if (age < 0) return path(hero, 'laugh_start', frame < laugh.startup / 2 ? 0 : 1)
      if (age < laugh.active) {
        const index = Math.floor(((age % wavePeriod) * sequences.naiwa.laugh_loop) / wavePeriod)
        return path(hero, 'laugh_loop', index)
      }
      return path(hero, 'laugh_end', age - laugh.active < laugh.recovery / 2 ? 0 : 1)
    }
    default: {
      const move = moves[state]
      const age = frame - move.startup
      return path(hero, state, age < 0 ? 0 : age < move.active ? 1 : 2)
    }
  }
}
