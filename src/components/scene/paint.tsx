import { CarFront, CircleHelp, Gem, Grid2x2X, Siren } from 'lucide-react'
import type { ReactElement } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { CanvasTexture, SRGBColorSpace } from 'three'
import type { Texture } from 'three'
import { BRAND } from '../../brand.ts'
import { BOARD } from '../../engine/board.ts'
import type { BillStack } from '../../engine/money.ts'
import type { DeckName, PropertySpace, Space } from '../../engine/types.ts'
import { INKS } from '../Bill.tsx'
import { Emblem } from '../Emblem.tsx'
import { SPAN, tilePoint, tileRect } from '../geometry.ts'
import { picture, slotFor } from '../pictures.ts'
import { PropertyArt } from '../PropertyArt.tsx'
import { GROUP_COLORS, money } from '../theme.ts'

/* Everything printed on the board, cards and money is painted here, once, as textures. */

const GOLD = '#d4af37'
const PALE_GOLD = '#f3dc8c'
const CREAM = '#fbf5e3'
const INK = '#17150f'
const DISPLAY = '"Bodoni Moda Variable", Didot, serif'
const SANS = '"Jost Variable", "Century Gothic", sans-serif'

type Ctx = CanvasRenderingContext2D

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('A picture could not be read'))
    image.src = url
  })
}

/** Turns one of the game's drawn components into an image. */
async function drawn(element: ReactElement, width: number, height: number): Promise<HTMLImageElement> {
  await Promise.resolve()
  const host = document.createElement('div')
  const root = createRoot(host)
  flushSync(() => root.render(element))
  const svg = host.querySelector('svg')
  if (!svg) throw new Error('Nothing was drawn')
  svg.setAttribute('width', String(width))
  svg.setAttribute('height', String(height))
  const source = new XMLSerializer().serializeToString(svg)
  root.unmount()
  return loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(source)}`)
}

/** A photo from src/art if it's there and readable. */
async function photo(slot: string): Promise<HTMLImageElement | null> {
  const url = picture(slot)
  return url ? loadImage(url).catch(() => null) : null
}

function canvas(width: number, height: number): [HTMLCanvasElement, Ctx] {
  const element = document.createElement('canvas')
  element.width = width
  element.height = height
  const ctx = element.getContext('2d')
  if (!ctx) throw new Error('No 2D canvas')
  return [element, ctx]
}

function toTexture(element: HTMLCanvasElement): Texture {
  const texture = new CanvasTexture(element)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 16
  return texture
}

/** Fills a box with an image, cropping what doesn't fit. */
function cover(ctx: Ctx, image: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const scale = Math.max(w / image.width, h / image.height)
  const cropW = w / scale
  const cropH = h / scale
  ctx.drawImage(image, (image.width - cropW) / 2, (image.height - cropH) / 2, cropW, cropH, x, y, w, h)
}

function wrap(ctx: Ctx, text: string, width: number): string[] {
  const lines: string[] = []
  for (const word of text.split(' ')) {
    const last = lines.at(-1)
    if (last !== undefined && ctx.measureText(`${last} ${word}`).width <= width) lines[lines.length - 1] = `${last} ${word}`
    else lines.push(word)
  }
  return lines
}

/** Centered lines of text; `y` is the middle of the block. Sizes are in pixels. */
function write(ctx: Ctx, text: string, x: number, y: number, width: number, size: number, font: string, color: string) {
  ctx.font = font.replace('$', `${size}px`)
  ctx.fillStyle = color
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const lines = wrap(ctx, text, width)
  lines.forEach((line, n) => ctx.fillText(line, x, y + (n - (lines.length - 1) / 2) * size * 1.08))
}

const goldSheen = (ctx: Ctx, w: number, h: number) => {
  const sheen = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2)
  for (const [at, color] of [[0, '#f7e29a'], [0.35, '#d4af37'], [0.6, '#f3dc8c'], [1, '#a87c1c']] as const) {
    sheen.addColorStop(at, color)
  }
  return sheen
}

const ICONS = {
  JAIL: Grid2x2X,
  FREE_PARKING: CarFront,
  GO_TO_JAIL: Siren,
  CHANCE: CircleHelp,
  LIFESTYLE: Gem,
} as const

const icon = (name: keyof typeof ICONS, color: string) => {
  const Icon = ICONS[name]
  return drawn(<Icon color={color} strokeWidth={1.6} />, 256, 256)
}

const fontsReady = () =>
  Promise.all([`700 40px ${DISPLAY}`, `italic 400 40px ${DISPLAY}`, `500 40px ${SANS}`].map((font) => document.fonts.load(font)))

/** `u` is one tile in pixels; the origin is the middle of the tile and the rim is down. */
async function paintProperty(ctx: Ctx, u: number, index: number, space: PropertySpace): Promise<() => void> {
  const art = (await photo(slotFor.property(space.name))) ?? (await drawn(<PropertyArt index={index} />, 1_000, 700))
  return () => {
    ctx.fillStyle = '#141417'
    ctx.fillRect(-u / 2, -0.8 * u, u, 1.6 * u)
    ctx.fillStyle = GROUP_COLORS[space.group]
    ctx.fillRect(-u / 2, -0.8 * u, u, 0.34 * u)
    ctx.fillStyle = GOLD
    ctx.fillRect(-u / 2, -0.46 * u, u, 0.012 * u)
    write(ctx, space.name, 0, -0.31 * u, 0.94 * u, 0.13 * u, `500 $ ${SANS}`, CREAM)
    cover(ctx, art, -u / 2, -0.16 * u, u, 0.7 * u)
    ctx.fillStyle = GOLD
    ctx.fillRect(-u / 2, -0.166 * u, u, 0.012 * u)
    ctx.fillRect(-u / 2, 0.534 * u, u, 0.012 * u)
    write(ctx, money(space.price), 0, 0.63 * u, u, 0.135 * u, `500 $ ${SANS}`, PALE_GOLD)
  }
}

async function paintSpecial(ctx: Ctx, u: number, space: Exclude<Space, PropertySpace>): Promise<() => void> {
  const w = (space.kind === 'CARD' ? 1 : 1.6) * u
  const h = 1.6 * u
  const own = await photo(slotFor.space(space))
  if (own) return () => cover(ctx, own, -w / 2, -h / 2, w, h)
  if (space.kind === 'GO') {
    return () => {
      ctx.fillStyle = goldSheen(ctx, w, h)
      ctx.fillRect(-w / 2, -h / 2, w, h)
      write(ctx, 'Collect your salary', 0, -0.56 * u, 1.5 * u, 0.13 * u, `500 $ ${SANS}`, INK)
      write(ctx, 'GO', 0, -0.08 * u, w, 0.78 * u, `700 $ ${DISPLAY}`, INK)
      ctx.strokeStyle = INK
      ctx.lineWidth = 0.055 * u
      ctx.beginPath()
      ctx.moveTo(0.5 * u, 0.5 * u)
      ctx.lineTo(-0.5 * u, 0.5 * u)
      ctx.moveTo(-0.3 * u, 0.34 * u)
      ctx.lineTo(-0.5 * u, 0.5 * u)
      ctx.lineTo(-0.3 * u, 0.66 * u)
      ctx.stroke()
    }
  }
  const image = await icon(space.kind === 'CARD' ? space.deck : space.kind, GOLD)
  const size = (space.kind === 'CARD' ? 0.62 : 0.72) * u
  return () => {
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, h * 0.7)
    glow.addColorStop(0, '#26241d')
    glow.addColorStop(1, '#08080a')
    ctx.fillStyle = glow
    ctx.fillRect(-w / 2, -h / 2, w, h)
    ctx.drawImage(image, -size / 2, -0.2 * u - size / 2, size, size)
    const label = space.kind === 'JAIL' ? 'Jail / Just Visiting' : space.name
    write(ctx, label, 0, 0.42 * u, w * 0.9, 0.15 * u, `500 $ ${SANS}`, CREAM)
  }
}

/** Where the two decks lie, and where the big M stands. */
export const DECK_SPOTS: Record<DeckName, { x: number; z: number; turn: number }> = {
  CHANCE: { x: -2.35, z: 1.35, turn: 0.35 },
  LIFESTYLE: { x: 2.35, z: 1.35, turn: -0.35 },
}
export const CARD_SIZE = { w: 1, h: 1.4 }

export async function boardTexture(size: number): Promise<Texture> {
  await fontsReady()
  const [element, ctx] = canvas(size, size)
  const u = size / SPAN
  ctx.fillStyle = '#0b0b0d'
  ctx.fillRect(0, 0, size, size)

  const center = await photo('board-center')
  if (center) {
    cover(ctx, center, 1.6 * u, 1.6 * u, 7 * u, 7 * u)
  } else {
    ctx.save()
    ctx.translate(size / 2, size / 2)
    const glow = ctx.createRadialGradient(0, -0.6 * u, 0, 0, 0, 4.6 * u)
    glow.addColorStop(0, '#2d2818')
    glow.addColorStop(0.55, '#131215')
    glow.addColorStop(1, '#070708')
    ctx.fillStyle = glow
    ctx.fillRect(-3.5 * u, -3.5 * u, 7 * u, 7 * u)
    // Fine rays fanning out from the M.
    ctx.strokeStyle = 'rgb(212 175 55 / 0.13)'
    ctx.lineWidth = 0.012 * u
    ctx.beginPath()
    ctx.rect(-3.3 * u, -3.3 * u, 6.6 * u, 6.6 * u)
    ctx.save()
    ctx.clip()
    ctx.beginPath()
    for (let n = 0; n < 72; n++) {
      const angle = (n / 72) * Math.PI * 2
      ctx.moveTo(Math.cos(angle) * 1.9 * u, -1.2 * u + Math.sin(angle) * 1.9 * u)
      ctx.lineTo(Math.cos(angle) * 7 * u, -1.2 * u + Math.sin(angle) * 7 * u)
    }
    ctx.stroke()
    ctx.restore()
    ctx.strokeStyle = GOLD
    ctx.lineWidth = 0.03 * u
    ctx.strokeRect(-3.3 * u, -3.3 * u, 6.6 * u, 6.6 * u)
    ctx.lineWidth = 0.01 * u
    ctx.strokeRect(-3.2 * u, -3.2 * u, 6.4 * u, 6.4 * u)
    write(ctx, `${BRAND.first} ${BRAND.second}`, 0, 0.42 * u, 6 * u, 0.62 * u, `italic 500 $ ${DISPLAY}`, PALE_GOLD)
    for (const { x, z, turn } of Object.values(DECK_SPOTS)) {
      ctx.save()
      ctx.translate(x * u, z * u)
      ctx.rotate(-turn)
      ctx.strokeRect(-0.58 * u, -0.78 * u, 1.16 * u, 1.56 * u)
      ctx.restore()
    }
    ctx.restore()
  }

  const tiles = await Promise.all(
    BOARD.map((space, index) =>
      space.kind === 'PROPERTY' ? paintProperty(ctx, u, index, space) : paintSpecial(ctx, u, space),
    ),
  )
  tiles.forEach((paint, index) => {
    const { x, z, turn } = tilePoint(index)
    const w = (tileRect(index).corner ? 1.6 : 1) * u
    ctx.save()
    ctx.translate((x + SPAN / 2) * u, (z + SPAN / 2) * u)
    ctx.rotate(-turn)
    ctx.beginPath()
    ctx.rect(-w / 2, -0.8 * u, w, 1.6 * u)
    ctx.clip()
    paint()
    ctx.strokeStyle = GOLD
    ctx.lineWidth = 0.035 * u
    ctx.strokeRect(-w / 2, -0.8 * u, w, 1.6 * u)
    ctx.restore()
  })
  return toTexture(element)
}

const CARD_W = 500
const CARD_H = 700

export async function cardBack(kind: DeckName | 'FORTUNE'): Promise<Texture> {
  await fontsReady()
  const own = (await photo(slotFor.cardBack(kind))) ?? (await photo('card-back'))
  const [element, ctx] = canvas(CARD_W, CARD_H)
  if (own) {
    cover(ctx, own, 0, 0, CARD_W, CARD_H)
    return toTexture(element)
  }
  const mark = kind === 'FORTUNE' ? await drawn(<Emblem />, 480, 368) : await icon(kind, PALE_GOLD)
  ctx.fillStyle = '#0a0a0c'
  ctx.fillRect(0, 0, CARD_W, CARD_H)
  ctx.strokeStyle = 'rgb(212 175 55 / 0.22)'
  ctx.lineWidth = 3
  ctx.beginPath()
  for (let n = -CARD_H; n < CARD_W; n += 26) {
    ctx.moveTo(n, 0)
    ctx.lineTo(n + CARD_H, CARD_H)
  }
  ctx.stroke()
  ctx.strokeStyle = GOLD
  ctx.lineWidth = 12
  ctx.strokeRect(24, 24, CARD_W - 48, CARD_H - 48)
  ctx.fillStyle = '#0a0a0c'
  ctx.beginPath()
  ctx.arc(CARD_W / 2, 310, 165, 0, Math.PI * 2)
  ctx.fill()
  ctx.lineWidth = 5
  ctx.stroke()
  const w = 210
  const h = (w * mark.height) / mark.width
  ctx.drawImage(mark, (CARD_W - w) / 2, 310 - h / 2, w, h)
  const label = { FORTUNE: 'Fortune', CHANCE: 'Chance', LIFESTYLE: 'Lifestyle' }[kind]
  write(ctx, label, CARD_W / 2, 570, CARD_W, 74, `600 $ ${DISPLAY}`, PALE_GOLD)
  return toTexture(element)
}

export async function cardFront(title: string, text: string): Promise<Texture> {
  await fontsReady()
  const own = await photo(slotFor.cardFront(title))
  const [element, ctx] = canvas(CARD_W, CARD_H)
  if (own) {
    cover(ctx, own, 0, 0, CARD_W, CARD_H)
    return toTexture(element)
  }
  ctx.fillStyle = CREAM
  ctx.fillRect(0, 0, CARD_W, CARD_H)
  ctx.strokeStyle = '#8c6d1a'
  ctx.lineWidth = 6
  ctx.strokeRect(24, 24, CARD_W - 48, CARD_H - 48)
  write(ctx, title, CARD_W / 2, 170, 400, 62, `700 $ ${DISPLAY}`, INK)
  write(ctx, text, CARD_W / 2, 430, 400, 40, `500 $ ${SANS}`, INK)
  return toTexture(element)
}

export async function billTexture(value: BillStack['value']): Promise<Texture> {
  await fontsReady()
  const [w, h] = [512, 256]
  const own = await photo(slotFor.bill(value))
  const [element, ctx] = canvas(w, h)
  if (own) {
    cover(ctx, own, 0, 0, w, h)
    return toTexture(element)
  }
  const { paper, ink } = INKS[value]
  const emblem = await drawn(<Emblem />, 240, 184)
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = ink
  ctx.lineWidth = 6
  ctx.strokeRect(14, 14, w - 28, h - 28)
  ctx.lineWidth = 2
  for (let n = 0; n < 9; n++) {
    ctx.beginPath()
    ctx.ellipse(w / 2, h / 2, 118, 46, (n * Math.PI) / 9, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.fillStyle = paper
  ctx.beginPath()
  ctx.arc(w / 2, h / 2, 58, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.drawImage(emblem, w / 2 - 39, h / 2 - 30, 78, 60)
  const label = String(value / 1_000)
  write(ctx, label, 72, 60, 200, 62, `700 $ ${DISPLAY}`, ink)
  write(ctx, label, w - 72, h - 56, 200, 62, `700 $ ${DISPLAY}`, ink)
  return toTexture(element)
}

/** Repeatable noise from 0 to 1. */
const hash = (x: number, y: number) => {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43_758.5453
  return value - Math.floor(value)
}

function noise(x: number, y: number): number {
  const [ix, iy] = [Math.floor(x), Math.floor(y)]
  const smooth = (t: number) => t * t * (3 - 2 * t)
  const [fx, fy] = [smooth(x - ix), smooth(y - iy)]
  const top = hash(ix, iy) * (1 - fx) + hash(ix + 1, iy) * fx
  const bottom = hash(ix, iy + 1) * (1 - fx) + hash(ix + 1, iy + 1) * fx
  return top * (1 - fy) + bottom * fy
}

/** Walnut planks, with long wavering grain and dark seams. */
export function woodTexture(): Texture {
  const size = 1024
  const plank = size / 4
  const [element, ctx] = canvas(size, size)
  const image = ctx.createImageData(size, size)
  for (let y = 0; y < size; y++) {
    const board = Math.floor(y / plank)
    const seam = Math.min(y % plank, plank - (y % plank))
    for (let x = 0; x < size; x++) {
      const bend = noise(x / 260 + board * 17, y / 90) * 26
      const rings = 0.5 + 0.5 * Math.sin((y + bend) * 0.2 + noise(x / 340, y / 24 + board * 9) * 5)
      const pores = noise(x / 34, y * 0.9 + board * 31)
      const tone = 0.52 + hash(board, 3) * 0.22 + rings * 0.16 + (pores - 0.5) * 0.2
      const shade = tone * (seam < 2 ? 0.3 : 1)
      const at = (y * size + x) * 4
      image.data[at] = 92 * shade
      image.data[at + 1] = 60 * shade
      image.data[at + 2] = 41 * shade
      image.data[at + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
  return toTexture(element)
}
