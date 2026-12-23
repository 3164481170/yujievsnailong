import type { Hero, Pose } from './combat'
import { asset } from './path'
async function load(file: string) {
  const i = new Image()
  i.src = asset(file)
  await i.decode()
  return i
}
// x anchor, optional crop x/width, optional source-sheet y/height.
// Keep the same scale across poses, including crouch and knockdown.
type Cuts = Record<Pose, [number, number?, number?, number?, number?]>
const cuts: Record<Hero, Cuts> = {
  yujie: {
    idle: [108],
    walk: [130],
    jump: [132],
    crouch: [108],
    block: [101],
    win: [94, 96, 183],
    light_punch: [123],
    light_kick: [109, 32, 328],
    heavy_kick: [138],
    hit: [152, 0, 276],
    heavy_punch: [174, 362, 421, 654, 409],
    knockdown: [230, 730, 465, 1463, 147],
  },
  naiwa: {
    idle: [114],
    walk: [135],
    jump: [157],
    crouch: [136],
    block: [133],
    win: [164, 3, 313],
    light_punch: [233, 0, 363],
    heavy_punch: [259, 388, 403, 665, 336],
    heavy_kick: [222, 12, 362],
    light_kick: [245, 806, 403, 649, 291],
    hit: [155, 0, 326],
    knockdown: [216, 782, 424, 1253, 254],
  },
}
export const sprites = { yujie: {}, naiwa: {} } as Record<
  Hero,
  Record<Pose, { img: HTMLCanvasElement; anchor: number }>
>
export let stage: HTMLImageElement, ui: HTMLImageElement
async function prepare(hero: Hero) {
  const sheet = await load('characters/' + hero + '_sprite_sheet.webp')
  await Promise.all(
    (Object.keys(cuts[hero]) as Pose[]).map(async (pose) => {
      const [anchor, sx = 0, w, sy, h] = cuts[hero][pose]
      const raw = sy ? sheet : await load('characters/' + hero + '/' + pose + '.png')
      const img = document.createElement('canvas')
      img.width = w ?? raw.width
      img.height = h ?? raw.height
      const c = img.getContext('2d')!
      c.drawImage(raw, -sx, -(sy ?? 0))
      if (sy) {
        const pixels = c.getImageData(0, 0, img.width, img.height)
        const d = pixels.data
        for (let j = 0; j < d.length; j += 4) {
          const rb = Math.max(d[j], d[j + 2]),
            green = d[j + 1] - rb
          d[j + 3] = 255 - (green - 20) * 3.65
          d[j + 1] = Math.min(d[j + 1], rb + 14)
        }
        c.putImageData(pixels, 0, 0)
      }
      if (hero === 'yujie' && pose === 'light_punch') c.clearRect(306, 350, 30, 73)
      sprites[hero][pose] = { img, anchor }
    }),
  )
}
export async function preload() {
  ;[stage, ui] = await Promise.all([
    load('stage/arena_background.webp'),
    load('ui/ui_sheet.webp'),
    prepare('yujie'),
    prepare('naiwa'),
    document.fonts.load('80px "Ma Shan Zheng"', '雨姐奶蛙'),
    document.fonts.load('80px Anton'),
  ])
}
