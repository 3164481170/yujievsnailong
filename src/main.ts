import './style.css'
import { preload } from './assets'
import { Match, names, neutral, type Hero, type Move } from './combat'
import { animate, draw, resetView, title } from './render'
import { Mixer } from './sound'

const el = (id: string) => document.getElementById(id)!
const sound = new Mixer()
const held = new Set<string>()
let game: Match | undefined,
  first: Hero = 'yujie',
  solo = true,
  debug = false,
  ready = false
let pending: (Move | undefined)[] = []
const actions: Move[] = ['light_punch', 'heavy_punch', 'light_kick', 'heavy_kick', 'ultimate']
const attacks = [
  ['KeyJ', 'KeyK', 'KeyU', 'KeyI', 'KeyL'],
  [
    'KeyN',
    'KeyM',
    'Comma',
    'Period',
    'Slash',
    'Numpad1',
    'Numpad2',
    'Numpad4',
    'Numpad5',
    'Numpad3',
    'Digit1',
    'Digit2',
    'Digit4',
    'Digit5',
    'Digit3',
  ],
]
const directions = [
  ['KeyA', 'KeyD', 'KeyW', 'KeyS'],
  ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'],
]
function inputs() {
  const result = directions.map(([l, r, u, d], p) => ({
    ...neutral(),
    dir: Number(held.has(r)) - Number(held.has(l)),
    up: held.has(u),
    down: held.has(d),
    attack: pending[p],
  }))
  pending = []
  return result
}
function clear() {
  held.clear()
  pending = []
  sound.clear()
}
function select(ai: boolean) {
  solo = ai
  el('single').classList.toggle('selected', ai)
  el('double').classList.toggle('selected', !ai)
}
function swap() {
  first = first === 'yujie' ? 'naiwa' : 'yujie'
}
function start(ai: boolean) {
  if (!ready) return
  select(ai)
  clear()
  resetView()
  game = new Match(first, ai)
  el('overlay').hidden = el('menu').hidden = el('menuHints').hidden = true
  el('gameHints').hidden = false
  sound.burst(190, 720, 0.28, 0.4)
}
function home() {
  clear()
  game = undefined
  el('overlay').hidden = el('gameHints').hidden = true
  el('menu').hidden = el('menuHints').hidden = false
}
function dialog(help = false) {
  clear()
  const result = game?.phase === 'result'
  el('overlay').hidden = false
  el('controls').hidden = !help
  el('resume').hidden = !!result && !help
  el('resume').innerText = help ? '返回' : '继续对战'
  el('home').hidden = el('restart').hidden = !game
  document.querySelector('h2')!.innerText = help
    ? '键位说明'
    : game && result
      ? names[game.fighters[game.winner].hero] + ' 获胜　' + game.wins.join(' - ')
      : '对战暂停'
}
function resume() {
  if (game?.phase === 'result') {
    dialog()
    return
  }
  const laughing = game?.fighters.find((f) => f.laughing)
  if (laughing) sound.resumeLaugh(laughing.frame)
  el('overlay').hidden = true
}
function togglePause() {
  if (!el('overlay').hidden) resume()
  else if (game) dialog()
}
document.addEventListener('pointerdown', () => sound.unlock())
el('single').onclick = () => start(true)
el('double').onclick = () => start(false)
el('single').onpointerenter = () => select(true)
el('double').onpointerenter = () => select(false)
el('switch').onclick = swap
el('help').onclick = () => dialog(true)
el('pause').onclick = togglePause
el('resume').onclick = resume
el('restart').onclick = el('again').onclick = () => start(solo)
el('home').onclick = home
el('sound').onclick = () => {
  sound.muted = !sound.muted
  sound.volume()
  el('sound').querySelector('span')!.textContent = sound.muted ? '音效关' : '音效开'
  el('sound')
    .querySelector('use')!
    .setAttribute('href', sound.muted ? '#mute' : '#volume')
}
el('full').onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen()
window.addEventListener('blur', () => {
  clear()
  if (game && el('overlay').hidden) dialog()
})
window.addEventListener('keyup', (e) => held.delete(e.code))
window.addEventListener('keydown', (e) => {
  if (!ready || e.altKey || e.metaKey || e.ctrlKey) return
  sound.unlock()
  const k = e.code
  if (['F1', 'Tab', 'Enter', 'Slash', 'Space', ...directions[1]].includes(k)) e.preventDefault()
  if (e.repeat) return
  if (!el('overlay').hidden) {
    if (k === 'Escape') resume()
    if (k === 'Enter') el('resume').hidden ? start(solo) : resume()
    return
  }
  if (!game) {
    if (k === 'ArrowUp' || k === 'ArrowDown') select(!solo)
    if (k === 'Enter' || k === 'Space') start(solo)
    if (k === 'Tab') swap()
    return
  }
  if (k === 'Escape' || k === 'KeyP') togglePause()
  if (k === 'F1') debug = !debug
  held.add(k)
  attacks.forEach((keys, p) => {
    const idx = keys.indexOf(k)
    if (idx >= 0) pending[p] = actions[idx % 5]
  })
})
const tick = 1000 / 60
let previous = performance.now(),
  acc = 0,
  clock = 0
function loop(now: number) {
  acc += Math.min(120, now - previous)
  previous = now
  while (acc >= tick) {
    acc -= tick
    if (!el('overlay').hidden) continue
    clock += 1 / 60
    if (game) {
      game.step(inputs())
      animate(game)
      for (const e of game.events) sound.play(e, game.fighters[e.p].hero)
      if (game.phase === 'result') dialog()
    }
  }
  if (game) draw(game, debug)
  else title(first, solo, clock)
  requestAnimationFrame(loop)
}
preload()
  .then(() => {
    ready = true
    el('loading').hidden = true
    home()
    requestAnimationFrame(loop)
  })
  .catch((error) => {
    console.error(error)
    el('loading').textContent = '素材加载失败，请刷新重试'
  })
