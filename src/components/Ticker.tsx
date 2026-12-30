import { t } from '../i18n/t.ts'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowUpRight, Banknote, Dices, DoorOpen, Gavel, Handshake, Home, KeyRound, Landmark, Layers, Lock, Medal, Sparkles, TrendingUp, UserX,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { historyLine } from '../i18n/lines.ts'
import type { GameState } from '../engine/types.ts'
import { readHistory } from './history.ts'
import type { HistoryKind } from './history.ts'
import { playerColor } from './theme.ts'

const SHOWN = 30

const ICONS: Record<HistoryKind, LucideIcon> = {
  ROLL: Dices,
  BUY: KeyRound,
  PAY: ArrowUpRight,
  EARN: Banknote,
  BUILD: Home,
  CARD: Layers,
  AUCTION: Gavel,
  DEAL: Handshake,
  JAIL: Lock,
  FREE: DoorOpen,
  UPGRADE: TrendingUp,
  BANK: Landmark,
  WIN: Medal,
  OUT: UserX,
  OTHER: Sparkles,
}

/** Which cells of a 3 x 3 grid carry a pip. */
const PIPS: Record<number, readonly number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }

const MiniDie = ({ value }: { value: number }) => (
  <svg viewBox="0 0 16 16" className="size-4" aria-hidden>
    <rect x=".5" y=".5" width="15" height="15" rx="3.5" fill="#f3ecdd" />
    {PIPS[value]?.map((cell) => <circle key={cell} cx={4 + (cell % 3) * 4} cy={4 + Math.floor(cell / 3) * 4} r="1.35" fill="#17171a" />)}
  </svg>
)

/** Amounts stand out from the words around them. */
const Words = ({ text }: { text: string }) =>
  text.split(/(M\d[\d,.\u202f]*k?)/).map((part, n) =>
    n % 2 === 1 ? (
      <span key={n} className="font-semibold whitespace-nowrap text-ivory">{part}</span>
    ) : (
      part
    ),
  )

/** The game so far as a timeline, newest first; older moments scroll. */
export function Ticker({ log, players }: { log: GameState['log']; players: GameState['players'] }) {
  const names = players.map((player) => player.name)
  const entries = log.slice(-SHOWN).reverse()
  return (
    <section
      aria-label={t('Activity')}
      className="flex h-36 shrink-0 flex-col overflow-hidden rounded-lg bg-[#0d0d10] ring-1 ring-white/8 lg:h-auto lg:max-h-80 lg:min-h-9 lg:flex-1 lg:basis-0"
    >
      <h2 className="flex shrink-0 items-center gap-3 px-3 pt-2 pb-1 font-display text-base text-ivory italic short:hidden">
        {t('History')}
        <span aria-hidden className="h-px flex-1 bg-linear-to-r from-bone/40 to-transparent" />
      </h2>
      <ol aria-live="polite" aria-relevant="additions" className="history-fade min-h-0 flex-1 overflow-y-auto px-2 pt-1 pb-6 text-[13px] leading-snug">
        {entries.length === 0 && <li className="px-1 text-mist">{t('The table is set. Good luck!')}</li>}
        <AnimatePresence initial={false}>
          {entries.map((entry, n) => (
            <Line key={entry.id} text={entry.text} names={names} newest={n === 0} oldest={n === entries.length - 1} />
          ))}
        </AnimatePresence>
      </ol>
    </section>
  )
}

function Line({ text, names, newest, oldest }: { text: string; names: string[]; newest: boolean; oldest: boolean }) {
  const line = readHistory(text, names)
  const Icon = ICONS[line.kind]
  const color = line.player === null ? '#d8d2c4' : playerColor(line.player)
  const after = line.dice ? historyLine(line.text).replace(/^\S+ \d \+ \d/, '') : ''
  return (
    <motion.li
      initial={{ opacity: 0, height: 0, x: -10 }}
      animate={{ opacity: 1, height: 'auto', x: 0 }}
      transition={{ duration: 0.28, ease: 'easeOut' }}
      className="relative"
    >
      {!oldest && <span aria-hidden className="absolute top-5 -bottom-1.5 left-[16.5px] w-px bg-white/12" />}
      <div className={`relative flex items-start gap-2.5 rounded-md px-1.5 py-1 ${newest ? 'bg-white/[0.06]' : ''}`}>
        <span
          aria-hidden
          className="grid size-[22px] shrink-0 place-items-center rounded-full"
          style={newest ? { backgroundColor: color, color: '#121214' } : { backgroundColor: '#17171b', color, boxShadow: `inset 0 0 0 1px ${color}66` }}
        >
          <Icon className="size-3" strokeWidth={2.25} />
        </span>
        <p className={`min-w-0 flex-1 pt-0.5 ${newest ? 'text-cream' : 'text-mist'}`}>
          {line.player !== null && <span className="font-semibold" style={{ color }}>{names[line.player]} </span>}
          {line.dice ? (
            <>
              {t('rolls')}{' '}
              <span className="inline-flex gap-1 align-[-3px]">
                <MiniDie value={line.dice[0]} />
                <MiniDie value={line.dice[1]} />
              </span>
              <span className="sr-only">{line.dice[0]} + {line.dice[1]}</span>
              {after}
            </>
          ) : (
            <Words text={historyLine(line.text)} />
          )}
        </p>
      </div>
    </motion.li>
  )
}
