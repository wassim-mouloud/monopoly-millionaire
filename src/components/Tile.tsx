import { t, tr } from '../i18n/t.ts'
import { ArrowLeft } from 'lucide-react'
import { BOARD } from '../engine/board.ts'
import { isFrench } from '../i18n/language.ts'
import type { GameState, PropertySpace, Space } from '../engine/types.ts'
import { Buildings } from './Buildings.tsx'
import { ChanceMark } from './ChanceMark.tsx'
import { CellArt, ParkingArt } from './CornerArt.tsx'
import { Diamond } from './Diamond.tsx'
import { FortuneBadge } from './FortuneBadge.tsx'
import { Officer } from './Officer.tsx'
import { picture, slotFor } from './pictures.ts'
import { PropertyArt } from './PropertyArt.tsx'
import type { Side } from './geometry.ts'
import { tileRect } from './geometry.ts'
import { useViewStore } from './scene/viewStore.ts'
import { seatName } from './seats.ts'
import { GROUP_COLORS, money, playerColor } from './theme.ts'

/** Flex direction that keeps the color bar on the edge facing the table's center. */
const LAYOUT: Record<Side, string> = {
  BOTTOM: 'flex-col',
  TOP: 'flex-col-reverse',
  LEFT: 'flex-row-reverse',
  RIGHT: 'flex-row',
}

/** The owner's marker runs along the outer edge. */
const OWNER_EDGE: Record<Side, string> = {
  BOTTOM: 'inset-x-0 bottom-0 h-[12%]',
  TOP: 'inset-x-0 top-0 h-[12%]',
  LEFT: 'inset-y-0 left-0 w-[12%]',
  RIGHT: 'inset-y-0 right-0 w-[12%]',
}

interface Props {
  game: GameState
  index: number
  onInspect: (index: number) => void
}

export function Tile({ game, index, onInspect }: Props) {
  const space = BOARD[index] as Space
  const { left, top, width, height } = tileRect(index)
  const box = {
    className: 'absolute overflow-hidden bg-onyx-raised/80 text-cream outline-1 -outline-offset-[0.5px] outline-bone/55',
    style: { left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` },
  }
  if (space.kind !== 'PROPERTY') {
    return (
      <div {...box}>
        <SpecialFace space={space} />
      </div>
    )
  }
  return (
    <button
      type="button"
      onClick={() => onInspect(index)}
      aria-label={describe(game, index, space)}
      className={`${box.className} block text-left hover:bg-[#26262b] focus-visible:z-10`}
      style={box.style}
    >
      <PropertyFace game={game} index={index} space={space} />
    </button>
  )
}

export function describe(game: GameState, index: number, space: PropertySpace): string {
  const property = game.properties[index]
  const owner = property?.owner != null ? game.players[property.owner]?.name : null
  const status = owner ? t('owned by {name}', { name: owner }) : t('unowned, {price}', { price: money(space.price) })
  return t('{label}. Show title deed', { label: `${space.name}, ${status}${property?.mortgaged ? `, ${t('mortgaged')}` : ''}` })
}

function PropertyFace({ game, index, space }: { game: GameState; index: number; space: PropertySpace }) {
  const { side } = tileRect(index)
  const spotlight = useViewStore((view) => view.spotlight)
  const property = game.properties[index]
  const upright = side === 'BOTTOM' || side === 'TOP'
  return (
    <span className={`flex h-full w-full ${LAYOUT[side]} ${spotlight !== null && property?.owner !== spotlight ? 'opacity-20' : property?.mortgaged ? 'opacity-45' : ''}`}>
      <span
        className={`flex shrink-0 items-center justify-center shadow-[inset_0_1px_2px_rgb(255_255_255/0.45),0_0_3px_rgb(0_0_0/0.6)] ${upright ? 'h-[21%] w-full' : 'h-full w-[21%]'}`}
        style={{ backgroundColor: GROUP_COLORS[space.group] }}
      >
        <Buildings
          count={property?.buildings ?? 0}
          className={upright ? 'h-[78%]' : 'flex-col [&>svg]:h-auto [&>svg]:w-[2.1cqw] [&>svg]:shrink-0'}
        />
      </span>
      <span
        className={`flex min-h-0 min-w-0 flex-1 items-center justify-between px-[4%] ${upright ? (side === 'TOP' ? 'flex-col-reverse pt-[22%] pb-[5%]' : 'flex-col pt-[5%] pb-[22%]') : side === 'LEFT' ? 'flex-row-reverse pl-[13%]' : 'flex-row pr-[13%]'}`}
      >
        <span
          className={`hidden min-w-0 flex-col leading-[1.05] font-medium @min-[560px]:flex ${upright ? 'items-center text-[1.28cqw] text-center' : `w-[64%] shrink-0 px-[2%] text-[1.12cqw] ${side === 'LEFT' ? 'items-end text-right' : 'items-start'}`}`}
        >
          {space.name}
          {!upright && <Price space={space} />}
        </span>
        <span
          className={`relative grid min-h-0 place-items-center overflow-hidden rounded-[2px] @max-[560px]:h-full @max-[560px]:w-full ${upright ? 'my-[4%] w-full flex-1' : 'h-[88%] flex-1'}`}
        >
          <PropertyArt index={index} className="absolute inset-0 h-full w-full" />
          {property?.fortuneCard != null && <FortuneBadge className="absolute! right-[5%] bottom-[7%] w-[24%]" />}
        </span>
        {upright && <Price space={space} />}
      </span>
      {property?.owner != null && (
        <span
          className={`absolute grid place-items-center overflow-hidden text-[1.3cqw] leading-none font-semibold whitespace-nowrap text-ink ${OWNER_EDGE[side]}`}
          style={{ backgroundColor: playerColor(property.owner) }}
        >
          <span className={`hidden @min-[560px]:block ${upright ? '' : `[writing-mode:vertical-rl] ${side === 'LEFT' ? 'rotate-180' : ''}`}`}>{seatName(game, property.owner)}</span>
        </span>
      )}
    </span>
  )
}

function Price({ space }: { space: PropertySpace }) {
  return (
    <span className="hidden text-[1.25cqw] leading-tight text-ivory @min-[560px]:block">
      {money(space.price)}
    </span>
  )
}

const LABEL = 'hidden text-center text-[1.2cqw] leading-[1.05] font-medium @min-[560px]:block'

function SpecialFace({ space }: { space: Exclude<Space, PropertySpace> }) {
  const face = 'flex h-full w-full flex-col items-center justify-center gap-[5%] p-[4%]'
  const photo = picture(slotFor.space(space))
  if (photo) return <img src={photo} alt={tr(space.name)} className="size-full object-cover" />
  switch (space.kind) {
    case 'GO':
      return (
        <div className={`${face} satin text-ink`}>
          <span className="text-[1.15cqw] leading-none font-medium">M150k · 200k · 250k</span>
          <span className={`font-display leading-none font-bold ${isFrench() ? 'text-[2.5cqw]' : 'text-[5.6cqw]'}`}>{t('GO')}</span>
          <ArrowLeft className="h-auto w-[4.5cqw]" strokeWidth={2.5} aria-hidden />
        </div>
      )
    case 'JAIL':
      return (
        <div className={face}>
          <CellArt className="min-h-0 w-[72%] flex-1" />
          <span className={LABEL}>{t('Kharrouba / Just Visiting')}</span>
        </div>
      )
    case 'FREE_PARKING':
      return (
        <div className={face}>
          <ParkingArt className="min-h-0 w-[72%] flex-1" />
          <span className={LABEL}>{t('Free Parking')}</span>
        </div>
      )
    case 'GO_TO_JAIL':
      return (
        <div className={face}>
          <Officer className="min-h-0 w-[72%] flex-1" />
          <span className={LABEL}>{t('Go To Kharrouba')}</span>
        </div>
      )
    case 'CARD':
      return (
        <div className={`${face} bg-onyx-deep`}>
          {space.deck === 'CHANCE' ? (
            <ChanceMark ring className="h-auto w-[5.8cqw] shrink-0" />
          ) : (
            <Diamond className="h-auto w-[6.2cqw] shrink-0" />
          )}
          <span className={LABEL}>{tr(space.name)}</span>
        </div>
      )
  }
}
