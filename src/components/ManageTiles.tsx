import { t } from '../i18n/t.ts'
import { ChevronRight } from 'lucide-react'
import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { PROPERTY_INDEXES, propertyAt } from '../engine/board.ts'
import { HOTEL_LEVEL } from '../engine/constants.ts'
import { ownedBy } from '../engine/rules.ts'
import type { GameState, PlayerId } from '../engine/types.ts'
import { Buildings } from './Buildings.tsx'
import { buildStatus, colorProgress, sellStatus, tradeStatus, tradeTargets } from './holdings.ts'
import { PropertyArt } from './PropertyArt.tsx'
import { GROUP_COLORS } from './theme.ts'

const [CHEAPEST = 0] = PROPERTY_INDEXES
const DEAREST = PROPERTY_INDEXES.at(-1) ?? CHEAPEST

interface Props {
  game: GameState
  me: PlayerId
  onBuild: () => void
  onTrade: () => void
  onSell: () => void
}

/** Build and Trade as two small pictures of what they'd do for you right now. */
export function ManageTiles({ game, me, onBuild, onTrade, onSell }: Props) {
  const site = colorProgress(game, me)[0]?.group[0] ?? DEAREST
  const owned = ownedBy(game, me)
  const mine = owned.at(-1) ?? CHEAPEST
  const theirs = tradeTargets(game, me)[0]?.index ?? DEAREST

  return (
    <div className="mt-3 grid grid-cols-2 gap-2.5">
      <Tile title={t('Build')} {...buildStatus(game, me)} onClick={onBuild}>
        <PropertyArt index={site} className="absolute inset-0 h-full w-full opacity-70" />
        <span className="absolute inset-0 bg-linear-to-t from-onyx via-transparent to-transparent" />
        <motion.span
          className="absolute inset-x-0 bottom-1 flex items-end justify-center gap-1"
          variants={{ rest: { y: 0 }, hover: { y: -3 } }}
        >
          <Buildings count={1} className="h-6" />
          <Buildings count={HOTEL_LEVEL} className="h-10" />
          <Buildings count={1} className="h-6" />
        </motion.span>
      </Tile>
      <Tile title={t('Trade')} {...tradeStatus(game, me)} onClick={onTrade}>
        <MiniDeed index={mine} from={{ x: -17, rotate: -9 }} to={{ x: -24, rotate: -13 }} />
        <MiniDeed index={theirs} from={{ x: 17, rotate: 9 }} to={{ x: 24, rotate: 13 }} />
      </Tile>
      {owned.length > 0 && (
        <button
          type="button"
          onClick={onSell}
          className="col-span-2 flex items-center gap-3 overflow-hidden rounded-lg bg-onyx pr-2.5 text-left ring-1 ring-bone/30 transition-shadow hover:ring-ivory/80"
        >
          <span aria-hidden className="relative block h-13 w-20 shrink-0 overflow-hidden short:h-11">
            <PropertyArt index={mine} className="absolute inset-0 h-full w-full" />
            <span className="absolute inset-x-0 top-0 block h-1.5" style={{ backgroundColor: GROUP_COLORS[propertyAt(mine).group] }} />
            <span className="absolute inset-0 bg-linear-to-r from-transparent to-onyx" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-display text-lg leading-tight text-ivory short:text-base">{t('Sell')}</span>
            <span className="block text-xs leading-snug text-mist">{sellStatus(game, me)}</span>
          </span>
          <ChevronRight className="size-4 shrink-0 text-bone" aria-hidden />
        </button>
      )}
    </div>
  )
}

interface TileProps {
  title: string
  text: string
  ready: boolean
  onClick: () => void
  children: ReactNode
}

function Tile({ title, text, ready, onClick, children }: TileProps) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      initial="rest"
      animate="rest"
      whileHover="hover"
      whileFocus="hover"
      whileTap={{ scale: 0.97 }}
      className={`flex min-w-0 flex-col overflow-hidden rounded-lg bg-onyx text-left ring-1 transition-shadow hover:ring-ivory/80 ${ready ? 'ring-ivory/70' : 'ring-bone/30'}`}
    >
      <span aria-hidden className="relative block h-20 w-full overflow-hidden bg-onyx-raised short:h-14">
        {children}
      </span>
      <span className="block w-full flex-1 border-t border-bone/20 px-2 pt-1.5 pb-2">
        <span className="block font-display text-lg leading-tight text-ivory short:text-base">{title}</span>
        <span className={`block text-xs leading-snug text-balance ${ready ? 'text-ivory' : 'text-mist'}`}>{text}</span>
      </span>
    </motion.button>
  )
}

type Pose = {
  x: number
  rotate: number
}

function MiniDeed({ index, from, to }: { index: number; from: Pose; to: Pose }) {
  return (
    <motion.span
      className="absolute top-2.5 left-1/2 -ml-6 block h-16 w-12 overflow-hidden rounded-[3px] bg-cream p-[3px] shadow-[0_3px_8px_rgb(0_0_0/0.6)] short:top-1.5 short:h-12 short:w-10 short:-ml-5"
      variants={{ rest: from, hover: to }}
    >
      <span className="block h-2" style={{ backgroundColor: GROUP_COLORS[propertyAt(index).group] }} />
      <PropertyArt index={index} className="mt-[2px] block h-8 w-full short:h-6" />
      <span className="mx-auto mt-1 block h-px w-6 bg-ink/50" />
      <span className="mx-auto mt-1 block h-px w-4 bg-ink/50" />
    </motion.span>
  )
}
