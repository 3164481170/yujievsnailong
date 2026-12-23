import { clamp, wavePeriod, type Fighter } from './combat'

type Point = [number, number]
type Canvas = CanvasRenderingContext2D
const ink = '#18122b',
  skin = '#ffc59a',
  yellow = '#ffcc32',
  jacket = '#242331'

// 统一以两脚中点为原点，面向右。关节随招式阶段移动，支撑脚固定。
export function puppet(c: Canvas, f: Fighter) {
  const frog = f.hero === 'naiwa',
    s = f.state,
    n = f.frame,
    m = f.move
  const kick = s === 'light_kick' || s === 'heavy_kick' || (s === 'ultimate' && !frog)
  const heavy = m && m.rank >= 3
  const wind = m ? Math.sin(Math.PI * clamp(n / m.startup, 0, 1)) : 0
  const extend = m
    ? clamp((n - m.startup + 3) / 3, 0, 1) *
      clamp(1 - (n - m.startup - m.active + 1) / (m.recovery * 0.64), 0, 1)
    : 0
  const laugh = f.laughing ? extend : 0
  const beat = Math.sin(((n - (m?.startup ?? 0)) * 2 * Math.PI) / wavePeriod)
  const walk = s === 'walk' ? Math.sin((n * Math.PI) / 12) : 0
  const jump = s === 'jump',
    win = s === 'win',
    guard = s === 'block'
  const down = s === 'knockdown',
    hit = s === 'hit' ? clamp(1 - n / 18, 0, 1) : 0
  const squat = s === 'crouch' || (guard && f.low)
  const lean =
    (heavy ? -23 : -10) * wind +
    (kick ? -23 : heavy ? 45 : 17) * extend * Number(!f.laughing) -
    hit * 42 +
    laugh * (8 - 12 * beat)
  const bob = squat
    ? frog
      ? 82
      : 104
    : jump
      ? 10
      : guard
        ? 14
        : wind * 15 + Math.abs(walk) * 8 + laugh * (12 + 12 * beat) + Math.sin(n * 0.09) * 3
  const hip: Point = [lean * 0.35, (frog ? -88 : -138) + bob * 0.64]
  const torso: Point = [lean, (frog ? -127 : -208) + (frog && squat ? 33 : bob)]
  const [x, y] = torso
  const glove = frog ? '#8a7945' : skin
  function oval(a: number, b: number, w: number, h: number, color: string, line = 4, angle = 0) {
    c.beginPath()
    c.ellipse(a, b, w, h, angle, 0, Math.PI * 2)
    if (w > 14 && h > 10) {
      const fill = c.createRadialGradient(a + w * 0.3, b - h * 0.45, 0, a, b, Math.max(w, h))
      fill.addColorStop(0, color)
      fill.addColorStop(0.53, color)
      fill.addColorStop(
        1,
        color === yellow
          ? '#e58913'
          : color === skin
            ? '#d88361'
            : color === jacket
              ? '#10101b'
              : color === '#fff6d9'
                ? '#e6ba80'
                : color === '#8a7945'
                  ? '#493b23'
                  : color,
      )
      c.fillStyle = fill
    } else c.fillStyle = color
    c.fill()
    if (line) {
      c.lineWidth = line
      c.strokeStyle = ink
      c.stroke()
    }
  }
  function line(points: Point[], width: number, color: string) {
    c.beginPath()
    for (const [a, b] of points) c.lineTo(a, b)
    c.lineWidth = width
    c.strokeStyle = color
    c.stroke()
  }
  function limb(a: Point, b: Point, d: Point, w: number, fill: string) {
    line([a, b, d], w + 8, ink)
    line([a, b, d], w, fill)
    line(
      [
        [b[0], b[1] - w / 4],
        [d[0], d[1] - w / 4],
      ],
      w / 5,
      '#ffffff26',
    )
  }
  c.save()
  c.lineCap = c.lineJoin = 'round'
  if (down) {
    c.translate(144, -82 - Math.max(0, 25 - n) * Math.abs(Math.sin(n * 0.25)))
    c.rotate(-Math.PI / 2)
  }
  for (const side of [-1, 1]) {
    const target = kick && side === 1 && m ? extend : 0
    const stride = (frog ? 49 : 56) + walk * 29
    const step = Math.max(0, side * Math.cos((n * Math.PI) / 12)) * (s === 'walk' ? 25 : 0)
    const foot: Point = [
      side * stride * (1 - target) + target * ((m?.reach ?? 0) - 29),
      -16 - step - (jump ? (side === 1 ? 72 : 36) : 0) - (side === 1 && kick ? wind * 55 : 0),
    ]
    foot[1] += ((s === 'light_kick' ? -153 : s === 'ultimate' ? -197 : -173) - foot[1]) * target
    const knee: Point = [
      (hip[0] + foot[0]) / 2 + 21 + side * (squat ? 42 : 9),
      (hip[1] + foot[1]) / 2 - 33 * target - (jump ? 34 : 0),
    ]
    limb(hip, knee, foot, frog ? 33 : 43, frog ? '#e9a52b' : '#242332')
    oval(foot[0] + 6, foot[1], 33, 15, frog ? glove : '#271e31', 4, -target * 1.15)
    if (!frog && !target)
      line(
        [
          [foot[0] - 20, foot[1] + 10],
          [foot[0] + 30, foot[1] + 10],
        ],
        5,
        '#eee5ce',
      )
  }
  function arm(front: boolean) {
    const side = front ? -1 : 1
    const shoulder: Point = [x + side * (frog ? 63 : 41), y - (frog ? 8 : 33)]
    let hand: Point = [
      x + (front ? (frog ? 49 : 60) : frog ? 113 : 94) - walk * side * 23,
      y - (front ? (frog ? 30 : 66) : frog ? 48 : 38) + side * walk * 11,
    ]
    let elbow: Point = [x + (front ? -62 : 61), y + 23]
    if (guard) {
      hand = [x + (front ? 46 : 87), y - (frog ? 76 : 101)]
      elbow = [x + (front ? 32 : 75), y - 7]
    } else if (f.laughing) {
      hand = [x + (front ? -4 : 48), y + 40 + laugh * beat * 7]
      elbow = [x + side * 91, y + 39]
    } else if (win || jump || hit || down) {
      hand = [x + side * (win ? 75 : 99), y + (win ? -121 : jump ? -74 : 29)]
      elbow = [x + side * 93, y - (win ? 62 : 9)]
    } else if (m && !kick && front === !!heavy) {
      hand[0] += (m.reach - 17 - hand[0]) * extend - wind * 28
      hand[1] += ((heavy ? -215 : -192) - hand[1]) * extend
      elbow = [
        (shoulder[0] + hand[0]) / 2 - wind * 37,
        (shoulder[1] + hand[1]) / 2 + 46 * (1 - extend),
      ]
    } else if (kick) {
      hand[0] += (front ? -111 : -35) * extend
      hand[1] += 34 * extend
    }
    limb(shoulder, elbow, hand, frog ? 38 : 32, frog ? jacket : '#f4eeee')
    oval(...hand, frog ? 24 : 20, frog ? 22 : 19, glove)
    line(
      [
        [hand[0] - 8, hand[1] - 8],
        [hand[0] + 5, hand[1] - 10],
      ],
      4,
      '#fff6c290',
    )
  }
  const bothVisible = f.laughing || (frog && guard)
  if (!bothVisible) arm(false)
  if (frog) {
    oval(x - 25, y - 32, 77, 79, jacket)
    oval(x + 3, y + 14, 93, squat ? 65 : 76, yellow)
    oval(x + 30, y + 16, 62, squat ? 44 : 53, '#fff6d9', 0, -0.22)
    oval(x - 4, y - 27, 97, 58, jacket, 4, -0.16)
    const h = y - (squat ? 54 : 95) - laugh * (5 + 8 * beat)
    oval(x + 14, h, 65, 67, yellow, 4, -0.26)
    line(
      [
        [x - 74, y - 71],
        [x + 10, y - 34],
        [x + 66, y - 56],
      ],
      16,
      ink,
    )
    for (const side of [-1, 1])
      line(
        [
          [x + 20 + side * 13, y - 33],
          [x + 23 + side * 16, y + 7],
        ],
        4,
        '#484352',
      )
    for (const side of [-1, 1]) {
      const a = x + 43 + side * 25
      if (laugh > 0.3 || hit || down)
        line(
          [
            [a - 10, h - 9],
            [a, h - 15],
            [a + 8, h - 10],
          ],
          5,
          ink,
        )
      else {
        const width = side > 0 ? 9 : 16
        oval(a, h - 10, width, 16, '#90bc38', 3)
        oval(a + 3, h - 10, width * 0.53, 11, ink, 0)
        oval(a + 1, h - 16, 3, 4, 'white', 0)
        line(
          [
            [a - width, h - 29 - side * 6],
            [a + width, h - 29 + side * 6],
          ],
          5,
          '#dd9417',
        )
      }
    }
    if (laugh > 0.3 || win) {
      oval(x + 37, h + 22, 30, win ? 13 : 17 + beat * 6, '#501d35', 4)
      oval(x + 37, h + 28, 17, 6, '#fc7380', 0)
    } else
      line(
        [
          [x + 17, h + 14],
          [x + 32, h + 21],
          [x + 61, h + 20],
        ],
        4,
        '#6b361a',
      )
    if (bothVisible) arm(false)
  } else {
    oval(x, y, 62, 84, '#bb263c', 5, -lean / 160)
    for (const [a, b] of [
      [-30, -39],
      [24, -26],
      [-17, 9],
      [33, 26],
      [-10, 53],
    ]) {
      oval(x + a - 11, y + b + 7, 12, 5, '#57a772', 0, -0.7)
      for (let i = 0; i < 5; i++)
        oval(x + a + 8 * Math.cos(i * 1.257), y + b + 8 * Math.sin(i * 1.257), 7, 6, '#ff9295', 0)
      oval(x + a, y + b, 5, 5, '#ffe078', 0)
    }
    line(
      [
        [x + 6, y - 67],
        [x + 17, y + 66],
      ],
      5,
      '#ffb340',
    )
    const h = y - 96
    oval(x - 5, h - 34, 40, 23, ink, 4, 0.14)
    oval(x, h - 6, 46, 49, '#292034')
    oval(x + 10, h + 4, 40, 44, skin)
    oval(x - 4, h - 37, 43, 13, '#292034', 3, 0.04)
    line(
      [
        [x - 36, h - 32],
        [x - 15, h - 44],
        [x + 24, h - 45],
      ],
      4,
      '#504758',
    )
    oval(x - 27, h + 6, 10, 13, skin, 2)
    for (const a of [7, 34]) {
      line(
        [
          [x + a - 8, h - 10],
          [x + a + 5, h - 7],
        ],
        5,
        ink,
      )
      if (hit || down)
        line(
          [
            [x + a - 6, h + 2],
            [x + a + 4, h + 2],
          ],
          3,
          ink,
        )
      else oval(x + a + 1, h + 2, 3, 5, ink, 0)
    }
    line(
      [
        [x + 13, h + 24],
        [x + 32, h + (win ? 18 : 24)],
      ],
      5,
      '#9a3342',
    )
    oval(x - 5, h + 16, 8, 4, '#ff9980', 0)
  }
  arm(true)
  c.restore()
}
