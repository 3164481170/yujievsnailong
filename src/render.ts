import { stage, sprites, ui } from './assets'
import {
  Fighter,
  Match,
  clamp,
  floor,
  moves,
  names,
  specials,
  type Hero,
  type Pose,
  type Box,
} from './combat'
const c = document.querySelector('canvas')!.getContext('2d')!
const pink = '#ff205d',
  cyan = '#13dfff',
  gold = '#ffda24',
  ink = '#0b0516'
const colors = [pink, cyan]
let rand = 1
function seeded() {
  rand = (rand * 16807) % 2147483647
  return rand / 2147483647
}
function rect(x: number, y: number, w: number, h: number, color: string | CanvasGradient) {
  c.fillStyle = color
  c.fillRect(x, y, w, h)
}
function label(
  str: string,
  x: number,
  y: number,
  size: number,
  color = '#fff',
  stroke = 0,
  font = 'Anton',
  outline = ink,
) {
  c.font = size + 'px "' + font + '"'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineJoin = 'round'
  if (stroke) {
    c.strokeStyle = outline
    c.lineWidth = stroke
    c.strokeText(str, x, y)
  }
  c.fillStyle = color
  c.fillText(str, x, y)
}
function brush(w: number, h: number, color: string) {
  c.fillStyle = color
  for (let i = 0; i < 70; i++) {
    const y = (seeded() - 0.5) * h
    const left = -w * (0.37 + seeded() * 0.21),
      right = w * (0.39 + seeded() * 0.2)
    c.beginPath()
    c.moveTo(left, y)
    c.lineTo(w * 0.3, y - h * 0.08)
    c.lineTo(right, y - 3)
    c.lineTo(-w * 0.3, y + h * 0.085)
    c.fill()
  }
  for (let i = 0; i < 65; i++)
    c.fillRect((seeded() - 0.5) * w * 1.19, (seeded() - 0.5) * h * 1.24, seeded() * 16, seeded() * 3)
}
function shadow(x: number, y: number, w: number) {
  c.save()
  c.translate(x, y)
  c.scale(w, 23)
  const g = c.createRadialGradient(0, 0, 0.18, 0, 0, 1)
  g.addColorStop(0, '#06010bec')
  g.addColorStop(1, '#08031500')
  rect(-1, -1, 2, 2, g)
  c.restore()
}
const brushFont = 'Ma Shan Zheng'
function logo() {
  c.save()
  c.translate(640, 142)
  c.scale(0.86, 0.86)
  c.rotate(-0.066)
  c.transform(1, 0, -0.15, 1, 0, 0)
  for (let p = 0; p < 2; p++) {
    c.save()
    c.translate(p ? 224 : -224, 0)
    brush(435, 113, colors[p])
    brush(340, 148, ink)
    const str = p ? '奶蛙' : '雨姐'
    label(str, 0, 12, 178, ink, 19, brushFont, ink)
    label(str, 0, 5, 178, colors[p], 13, brushFont, ink)
    label(str, 0, -2, 178, 'white', 6, brushFont, 'white')
    c.restore()
  }
  c.save()
  c.rotate(-0.075)
  c.beginPath()
  c.moveTo(55, -139)
  c.lineTo(-61, 20)
  c.lineTo(-8, 12)
  c.lineTo(-58, 137)
  c.lineTo(62, -27)
  c.lineTo(15, -15)
  c.closePath()
  c.fillStyle = gold
  c.strokeStyle = ink
  c.lineWidth = 10
  c.stroke()
  c.fill()
  label('VS', 0, 10, 124, '#f0510c', 21)
  label('VS', 0, 2, 124, gold, 11)
  c.restore()
  c.restore()
}
function nameplate(p: number, hero: Hero, tag: string) {
  c.save()
  c.translate(p ? 1070 : 210, 618)
  c.rotate(-0.065)
  c.transform(1, 0, -0.13, 1, 0, 0)
  c.save()
  c.translate(0, 9)
  brush(307, 66, colors[p])
  c.restore()
  brush(304, 62, ink)
  rect(-111, -23, 70, 43, colors[p])
  label(tag, -76, 1, 29, p ? ink : 'white')
  label(names[hero], 42, 0, 64, 'white', 2, brushFont, 'white')
  c.restore()
}
let backdrop: HTMLCanvasElement | undefined
function titleStage() {
  if (!backdrop) {
    c.drawImage(stage, 0, 0, 1280, 720)
    rect(0, 0, 1280, 720, '#08011852')
    for (let p = 0; p < 2; p++) {
      c.save()
      if (p) {
        c.translate(1280, 0)
        c.scale(-1, 1)
      }
      const g = c.createLinearGradient(0, 0, 460, 0)
      g.addColorStop(0, p ? '#00498abb' : '#a6003abb')
      g.addColorStop(1, 'transparent')
      rect(0, 0, 460, 720, g)
      for (let y = 0; y < 720; y += 10)
        for (let x = y % 20 ? 0 : 5; x < 240; x += 10) {
          c.fillStyle = '#06021766'
          c.beginPath()
          c.arc(x, y, 4 * (1 - x / 240), 0, 7)
          c.fill()
        }
      for (let i = 0; i < 100; i++) {
        const y = seeded() * 840 - 60,
          x = seeded() * 375
        c.fillStyle = colors[p]
        c.globalAlpha = seeded() * 0.68
        c.beginPath()
        c.moveTo(0, y)
        c.lineTo(x, y + ((376 - y) * x) / 620)
        c.lineTo(0, y + seeded() ** 4 * 23)
        c.fill()
      }
      c.restore()
    }
    const v = c.createLinearGradient(0, 0, 0, 720)
    v.addColorStop(0, '#07011f99')
    v.addColorStop(0.48, 'transparent')
    v.addColorStop(1, '#090218cb')
    rect(0, 0, 1280, 720, v)
    rand = 8
    logo()
    backdrop = document.createElement('canvas')
    backdrop.width = 1280
    backdrop.height = 720
    backdrop.getContext('2d')!.drawImage(c.canvas, 0, 0)
  }
  c.drawImage(backdrop, 0, 0)
}
// Cache the blurred neon rim. Breathing animates the cached layer as a whole.
const portraits = new Map<string, HTMLCanvasElement>()
function portrait(hero: Hero, p: number) {
  const key = hero + p
  const cached = portraits.get(key)
  if (cached) return cached
  const { img } = sprites[hero].idle
  const out = document.createElement('canvas')
  out.width = img.width + 112
  out.height = img.height + 112
  const layer = out.getContext('2d')!
  layer.shadowColor = colors[p]
  layer.shadowBlur = 32
  layer.drawImage(img, 56, 56)
  layer.shadowBlur = 5
  for (let i = 0; i < 6; i++) {
    layer.shadowOffsetX = 3 * Math.cos((i * Math.PI) / 3)
    layer.shadowOffsetY = 3 * Math.sin((i * Math.PI) / 3)
    layer.drawImage(img, 56, 56)
  }
  portraits.set(key, out)
  return out
}
export function title(first: Hero, solo: boolean, t: number) {
  rand = 12
  titleStage()
  rand = 8
  for (let p = 0; p < 2; p++) {
    const hero = p ? (first === 'yujie' ? 'naiwa' : 'yujie') : first
    const img = portrait(hero, p)
    const x = p ? 1070 : 210,
      y = 653
    shadow(x, y, 213)
    c.save()
    c.translate(x, y)
    const scale = hero === 'yujie' ? 1.01 : 1.16
    c.scale((hero === 'yujie') === !p ? scale : -scale, scale * (1 + 0.008 * Math.sin(t * 3 + p)))
    c.drawImage(img, -img.width / 2, 56 - img.height)
    c.restore()
    nameplate(p, hero, p ? (solo ? 'CPU' : '2P') : '1P')
  }

  for (let i = 0; i < 88; i++) {
    const p = seeded() > 0.5,
      x = seeded() * 460,
      y = (seeded() * 720 + 720 - ((t * 60) % 720)) % 720
    c.save()
    c.translate(p ? 1280 - x : x, y)
    c.rotate(p ? 0.8 : -0.8)
    c.shadowBlur = 7
    c.shadowColor = p ? cyan : pink
    rect(0, 0, seeded() * 11, 2, p ? '#aafaff' : '#ff9144')
    c.restore()
  }
}
type Particle = {
  x: number
  y: number
  vx: number
  vy: number
  color: string
  life: number
  dust: boolean
}
let particles: Particle[] = [],
  shake = 0,
  zoom = 1
export function resetView() {
  particles = []
  shake = 0
  zoom = 1
}
export function animate(match: Match) {
  shake = Math.max(0, shake - 0.85)
  zoom +=
    (1 + clamp((760 - Math.abs(match.fighters[0].x - match.fighters[1].x)) / 4200, 0, 0.135) - zoom) *
    0.07
  particles = particles.filter((a) => --a.life > 0)
  for (const a of particles) {
    a.x += a.vx
    a.y += a.vy
    a.vx *= 0.91
    a.vy += a.dust ? -0.04 : 0.65
  }
  for (const e of match.events) {
    if (e.cue === 'ko') shake = 16
    if (e.cue !== 'guard' && e.cue !== 'impact' && e.cue !== 'dust') continue
    const dust = e.cue === 'dust',
      blue = e.cue === 'guard'
    if (!dust) shake = blue ? 3 : moves[e.move!].stop * 1.15
    for (let i = 0; i < (dust ? 16 : 36); i++) {
      const angle = Math.random() * Math.PI * 2,
        speed = Math.random() * (dust ? 7 : 20) + 2
      particles.push({
        x: e.x,
        y: e.y,
        vx: Math.cos(angle) * speed,
        vy: dust ? -Math.random() * 2 : Math.sin(angle) * speed - 3,
        life: 8 + Math.random() * 15,
        color: blue ? cyan : i % 2 ? gold : '#ff7820',
        dust,
      })
    }
  }
}
function fx() {
  c.save()
  c.globalCompositeOperation = 'lighter'
  for (const a of particles) {
    c.globalAlpha = Math.min(1, a.life / 10)
    if (a.dust) {
      c.beginPath()
      c.arc(a.x, a.y, 25 - a.life, 0, 7)
      c.fillStyle = '#ffe0cf33'
      c.fill()
    } else {
      c.lineWidth = 4
      c.strokeStyle = a.color
      c.beginPath()
      c.moveTo(a.x, a.y)
      c.lineTo(a.x - a.vx * 2, a.y - a.vy * 2)
      c.stroke()
      rect(a.x, a.y, 4, 4, '#fff')
    }
  }
  c.restore()
}
function box(b: Box, color: string) {
  rect(b.x, b.y, b.w, b.h, color + '30')
  c.lineWidth = 2
  c.strokeStyle = color
  c.strokeRect(b.x, b.y, b.w, b.h)
}
function fighter(f: Fighter, t: number, portrait = false) {
  const superMove = f.state === 'ultimate',
    frog = f.hero === 'naiwa',
    m = f.move
  const pose: Pose = f.state === 'ultimate' ? (frog ? 'heavy_punch' : 'heavy_kick') : f.state
  const wind = m && f.frame < m.startup
  const entry: Pose = wind ? (superMove && !frog ? 'win' : 'idle') : pose
  const { img, anchor } = sprites[f.hero][entry]
  c.save()
  c.translate(f.x, floor - f.y)
  c.scale(portrait ? 1 : f.face, 1)
  if (f.state === 'idle') c.scale(1, 1 + Math.sin(t * 3 + f.x) * 0.011)
  if (f.state === 'walk') {
    c.scale(1, 1 + Math.sin(f.frame * 0.48) * 0.022)
    c.rotate(0.03 * Math.sin(f.frame * 0.48))
  }
  if (f.state === 'block' && f.low) c.scale(1, 0.67)
  if (f.state === 'hit') {
    c.rotate(-0.14 * Math.max(0, 1 - f.frame / 13))
    if (f.frame <= 3) c.filter = 'brightness(3.6) saturate(0)'
  }
  if (f.state === 'knockdown')
    c.translate(0, -Math.abs(Math.sin(f.frame * 0.23)) * Math.max(0, 35 - f.frame * 1.3))
  if (wind) {
    c.rotate(-0.095)
    c.scale(0.98, 0.94)
  }
  if (m && !wind) {
    const stretch = clamp(1 - (f.frame - m.startup - m.active) / 10, 0, 1)
    c.scale(
      1 + stretch * (superMove ? (frog ? 0.35 : 0.84) : 0.14),
      1 + stretch * (superMove ? 0.16 : 0),
    )
    if (superMove && stretch > 0) {
      c.save()
      c.globalCompositeOperation = 'lighter'
      c.globalAlpha = stretch
      if (frog) c.drawImage(ui, 632, 810, 438, 523, -251, -465, 516, 491)
      c.strokeStyle = frog ? '#69ff32' : '#ff9e24'
      c.lineWidth = 10
      c.beginPath()
      c.ellipse(110, -161, 74, 191, 0, -1.7, 1.7)
      c.stroke()
      c.restore()
    }
  }
  if (frog) c.scale(-1, 1)
  const scale = frog ? 0.79 : 0.76
  c.scale(scale, scale)
  if (superMove && f.hitbox) {
    c.shadowColor = frog ? '#65ff12' : '#ff6313'
    c.shadowBlur = 30
    for (let i = 3; i > 0; i--) {
      c.globalAlpha = 0.26 / i
      c.drawImage(img, -anchor + (frog ? 1 : -1) * 55 * i, -img.height)
    }
    c.globalAlpha = 1
  }
  c.drawImage(img, -anchor, -img.height)
  c.restore()
}
function hud(g: Match) {
  for (let p = 0; p < 2; p++) {
    const f = g.fighters[p],
      color = colors[p]
    c.save()
    if (p) {
      c.translate(1280, 0)
      c.scale(-1, 1)
    }
    c.transform(1, 0, 0.21, 1, 0, 0)
    rect(25, 31, 530, 38, '#f8eafa')
    rect(27, 33, 526, 34, ink)
    rect(31, 37, 518, 26, '#302035')
    rect(31, 37, 5.18 * f.trail, 26, '#fa3d35')
    const fill = c.createLinearGradient(0, 37, 0, 63)
    fill.addColorStop(0, '#fffda1')
    fill.addColorStop(0.5, '#ffdd29')
    fill.addColorStop(1, '#ffa614')
    rect(31, 37, 5.18 * f.hp, 26, fill)
    for (let i = 1; i < 10; i++) rect(31 + 51.8 * i, 37, 2, 26, '#18001e42')
    c.restore()
    const dir = p ? -1 : 1,
      x = p ? 1235 : 45
    rect(x, 79, dir * 63, 32, ink)
    label(p ? (g.solo ? 'CPU' : '2P') : '1P', x + dir * 32, 96, 22, color)
    label(names[f.hero], x + dir * 117, 95, 40, 'white', 6, brushFont)
    for (let j = 0; j < 2; j++) {
      c.save()
      c.translate(x + dir * (507 - j * 33), 92)
      c.rotate(Math.PI / 4)
      rect(-11, -11, 22, 22, ink)
      rect(-8, -8, 16, 16, j < g.wins[p] ? gold : '#635867')
      c.restore()
    }
    rect(x, 657, dir * 362, 28, ink)
    rect(x + dir * 4, 661, dir * 354, 20, '#3c3149')
    rect(x + dir * 4, 661, dir * 3.54 * f.energy, 20, f.energy === 100 ? gold : color)
    for (let j = 1; j < 10; j++) rect(x + dir * (4 + 35.4 * j), 661, dir * 3, 20, ink)
    label(
      f.energy === 100 ? 'MAX  ' + (p ? '/' : 'L') : 'POWER',
      x + dir * 44,
      639,
      25,
      f.energy === 100 ? gold : '#fff',
      5,
    )
    label(f.energy + '%', x + dir * 331, 639, 22, 'white', 4)
    if (f.hitTimer > 0 && f.displayHits > 1)
      label(f.displayHits + ' HITS!', x + dir * 116, 198, 54, gold, 10)
  }
  c.save()
  c.translate(640, 68)
  c.rotate(Math.PI / 4)
  rect(-47, -47, 94, 94, gold)
  rect(-44, -44, 88, 88, ink)
  c.restore()
  label(String(Math.ceil(g.time / 60)).padStart(2, '0'), 640, 70, 57, g.time <= 600 ? pink : 'white')
}
export function draw(g: Match, t: number, debug: boolean) {
  const [a, b] = g.fighters
  c.save()
  const margin = 640 * (zoom - 1)
  c.translate(640 + clamp((640 - (a.x + b.x) / 2) * 0.39, -margin, margin), 360)
  c.scale(zoom, zoom)
  c.translate(-640, -360)
  if (shake) c.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake)
  c.drawImage(stage, -10, -7, 1300, 734)
  rect(-10, -7, 1300, 734, '#08011c22')
  for (const f of g.fighters) shadow(f.x, floor, 144 - f.y * 0.21)
  for (const f of g.fighters) if (!f.move) fighter(f, t)
  for (const f of g.fighters) if (f.move) fighter(f, t)
  fx()
  if (debug)
    for (const f of g.fighters) {
      box(f.pushbox, '#35baff')
      box(f.hurtbox, '#59ff55')
      if (f.hitbox) box(f.hitbox, '#ff2849')
      label(f.state + ' ' + f.frame, f.x, floor - f.y - 365, 21, 'white', 4)
    }
  c.restore()
  hud(g)
  if (g.flash) {
    const f = g.fighters[g.caster]
    rect(0, 0, 1280, 720, '#070214de')
    c.save()
    c.translate(640, 360)
    c.rotate(-0.08)
    rand = 5
    brush(1220, 210, f.hero === 'naiwa' ? '#48c814' : pink)
    c.translate(-270, 470)
    c.scale(2, 2)
    c.translate(-f.x, -floor)
    fighter(f, t, true)
    c.restore()
    label(specials[f.hero], 853, 355, 137, gold, 15, brushFont)
  }
  const intro = g.phase === 'intro',
    end = g.phase === 'end' && g.ticks >= 10
  if (intro && g.ticks < 66) label('ROUND ' + g.round, 640, 331, 111, gold, 15)
  if ((intro && g.ticks >= 66) || (end && g.ticks < 56 && g.time > 0)) {
    c.save()
    c.globalCompositeOperation = 'screen'
    c.drawImage(ui, intro ? 30 : 939, 470, 852, 430, 330, 183, 620, 318)
    c.restore()
  } else if (end) {
    label(
      g.ticks < 56 ? 'TIME UP' : g.winner < 0 ? 'DRAW' : names[g.fighters[g.winner].hero] + ' 胜',
      640,
      300,
      105,
      gold,
      15,
      g.ticks >= 56 && g.winner >= 0 ? brushFont : 'Anton',
    )
  }
}
