import { asset } from './path'
async function load(file: string) {
  const i = new Image()
  i.src = asset(file)
  await i.decode()
  return i
}
export let stage: HTMLImageElement, ui: HTMLImageElement
export async function preload() {
  ;[stage, ui] = await Promise.all([
    load('stage/arena_background.webp'),
    load('ui/ui_sheet.webp'),
    document.fonts.load('80px "Ma Shan Zheng"', '雨姐奶蛙'),
    document.fonts.load('80px Anton'),
  ])
}
