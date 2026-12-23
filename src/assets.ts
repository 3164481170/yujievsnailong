import { asset } from './path'
import { frameFile, frameFiles } from './frames'
import type { Fighter } from './combat'

const frames = new Map<string, ImageBitmap>()

async function load(file: string) {
  const image = new Image()
  image.src = asset(file)
  await image.decode()
  return image
}

async function loadFrames() {
  const queue = frameFiles.slice()
  async function worker() {
    while (queue.length) {
      const file = queue.pop()!
      const image = await load(file)
      const bitmap = await createImageBitmap(image, {
        resizeWidth: 640,
        resizeHeight: 480,
        resizeQuality: 'high',
      })
      frames.set(file, bitmap)
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker))
}

export function drawFrame(context: CanvasRenderingContext2D, fighter: Fighter) {
  const file = frameFile(fighter)
  const bitmap = frames.get(file)!
  const smallWalk = fighter.hero === 'naiwa' && fighter.state === 'walk'
  const scale = smallWalk ? 580 / 476 : 1
  const flip = file.endsWith('/knockdown_01.png') || file.endsWith('/naiwa/knockdown_03.png')
  context.save()
  if (file.endsWith('/laugh_loop_03.png')) context.translate(13, 0)
  if (file.endsWith('/laugh_loop_05.png')) context.translate(-3, 0)
  context.scale(flip ? -scale : scale, scale)
  context.drawImage(bitmap, -288, -440)
  context.restore()
}

export let stage: HTMLImageElement, ui: HTMLImageElement
export async function preload() {
  ;[stage, ui] = await Promise.all([
    load('stage/arena_background.webp'),
    load('ui/ui_sheet.webp'),
    loadFrames(),
    document.fonts.load('80px "Ma Shan Zheng"', '雨姐奶蛙'),
    document.fonts.load('80px Anton'),
  ])
}
