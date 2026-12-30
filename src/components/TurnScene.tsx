import { motion } from 'framer-motion'
import type { HTMLMotionProps } from 'framer-motion'
import type { ReactNode } from 'react'
import { BOARD } from '../engine/board.ts'
import type { Player } from '../engine/types.ts'
import type { Fleet } from '../fleets.ts'
import { t, tr } from '../i18n/t.ts'
import { ChanceMark } from './ChanceMark.tsx'
import { CellArt, ParkingArt } from './CornerArt.tsx'
import { Diamond } from './Diamond.tsx'
import { Officer } from './Officer.tsx'
import { picture, slotFor } from './pictures.ts'
import { PropertyArt } from './PropertyArt.tsx'
import { GROUP_COLORS, playerColor } from './theme.ts'

const FILL = 'absolute inset-0 h-full w-full'

/** A picture of any space on the board, wide enough for a banner. */
function SpaceArt({ index }: { index: number }) {
  const space = BOARD[index]
  if (!space) return null
  if (space.kind === 'PROPERTY') return <PropertyArt index={index} className={FILL} />
  const photo = picture(slotFor.space(space))
  if (photo) return <img src={photo} alt="" className={`${FILL} object-cover`} />
  if (space.kind === 'FREE_PARKING') return <ParkingArt wide className={FILL} />
  if (space.kind === 'JAIL') return <CellArt wide className={FILL} />
  if (space.kind === 'GO') {
    return (
      <span className={`${FILL} satin grid place-items-center pb-3 font-display text-6xl leading-none font-bold text-ink`}>{t('GO')}</span>
    )
  }
  return (
    <span className={`${FILL} grid place-items-center bg-[radial-gradient(circle_at_50%_40%,#34343a,#0a0a0c_72%)] pb-3`}>
      {space.kind === 'GO_TO_JAIL' ? (
        <Officer className="h-24" />
      ) : space.kind === 'CARD' && space.deck === 'CHANCE' ? (
        <ChanceMark ring className="size-22" />
      ) : (
        <Diamond className="w-24" />
      )}
    </span>
  )
}

interface Props {
  player: Player
  fleet: Fleet
  title: string
  note?: string | undefined
  /** The space to picture; where the player stands, unless they're on their way elsewhere. */
  at?: number
  /** How the mover behaves: waiting, shaking with the dice, or driving in. */
  pose?: 'IDLE' | 'ROLLING' | 'MOVING'
  Mover: (props: { fleet: Fleet; tier: Player['tier']; color: string; className?: string }) => ReactNode
}

const POSES: Record<NonNullable<Props['pose']>, Pick<HTMLMotionProps<'span'>, 'animate' | 'transition'>> = {
  IDLE: { animate: { x: 0, y: [0, -3, 0] }, transition: { y: { duration: 2.6, repeat: Infinity, ease: 'easeInOut' } } },
  ROLLING: { animate: { x: 0, rotate: [0, -4, 4, -3, 3, 0] }, transition: { duration: 0.5, repeat: Infinity } },
  MOVING: { animate: { x: 0, y: [0, -5, 0] }, transition: { x: { duration: 0.9, ease: 'easeOut' }, y: { duration: 0.32, repeat: Infinity } } },
}

/** Whose moment it is, told with a picture: their mover in front of the place they're at. */
export function TurnScene({ player, fleet, title, note, at = player.position, pose = 'IDLE', Mover }: Props) {
  const space = BOARD[at]
  const color = playerColor(player.id)
  return (
    <div>
      <div className={`relative -mx-3.5 -mt-3.5 overflow-hidden short:h-26 ${player.inJail ? 'h-32' : 'h-40'}`}>
        <motion.div key={at} className={FILL} initial={{ opacity: 0, scale: 1.12 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7, ease: 'easeOut' }}>
          <SpaceArt index={at} />
        </motion.div>
        <span aria-hidden className={`${FILL} bg-linear-to-t from-onyx-deep/85 via-transparent to-onyx-deep/35`} />
        {space && (
          <span className="absolute top-2.5 left-2.5 flex max-w-[90%] items-center gap-1.5 rounded-full bg-onyx-deep/80 px-2.5 py-1 text-xs font-medium text-ivory ring-1 ring-ivory/25">
            {space.kind === 'PROPERTY' && <span className="size-2.5 shrink-0 rounded-[3px]" style={{ backgroundColor: GROUP_COLORS[space.group] }} />}
            <span className="truncate">{player.inJail && space.kind === 'JAIL' ? 'Kharrouba' : tr(space.name)}</span>
          </span>
        )}
        <span aria-hidden className="absolute inset-x-0 bottom-0 h-1" style={{ backgroundColor: color }} />
        <motion.span
          aria-hidden
          key={pose}
          className="absolute right-4 bottom-1.5 block w-24 drop-shadow-[0_4px_5px_rgb(0_0_0/0.65)] short:w-20"
          initial={pose === 'MOVING' ? { x: -170 } : false}
          {...POSES[pose]}
        >
          <Mover fleet={fleet} tier={player.tier} color={color} className="w-full" />
        </motion.span>
      </div>
      <h2 className="mt-3 font-display text-2xl leading-tight text-balance text-ivory">{title}</h2>
      {note && <p className="mt-0.5 text-sm leading-snug text-balance text-mist">{note}</p>}
    </div>
  )
}
