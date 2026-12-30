import { t } from '../i18n/t.ts'
import { AnimatePresence, motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { getActivePlayer, getPlayer } from '../engine/rules.ts'
import type { Dice, GameAction, GameState, PlayerId } from '../engine/types.ts'
import { HeroButton } from './HeroButton.tsx'
import { DICE_MS, pace } from './timing.ts'

interface Props {
  game: GameState
  me: PlayerId
  dice: Dice
  throws: number
  fast: boolean
  dispatch: (action: GameAction) => void
}

const Line = ({ children }: { children: ReactNode }) => (
  <p className="flex h-full items-center justify-center font-display text-lg text-mist italic">{children}</p>
)

/** Sits on the board right under the dice: the button to throw them, then what they add up to. */
export function RollConsole({ game, me, dice, throws, fast, dispatch }: Props) {
  const active = getPlayer(game, getActivePlayer(game))
  const mine = active.id === me
  const thrown = game.phase === 'ROLLING' || game.phase === 'MOVING'

  let key: string = 'nothing'
  let content: ReactNode = null
  if (thrown) {
    key = `total-${throws}`
    content = (
      <motion.p
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: game.phase === 'ROLLING' ? pace(DICE_MS, fast) / 1_000 : 0, duration: 0.3 }}
        className="flex h-full items-center justify-center gap-3 font-display text-ivory"
      >
        <span className="text-lg text-mist">
          {dice[0]} + {dice[1]}
        </span>
        <span className="text-4xl leading-none font-semibold">{dice[0] + dice[1]}</span>
        {dice[0] === dice[1] && <span className="text-lg italic">{t('Double!')}</span>}
      </motion.p>
    )
  } else if (game.phase === 'PRE_ROLL') {
    key = `roll-${active.id}`
    content = mine ? (
      <HeroButton onClick={() => dispatch({ type: 'ROLL_DICE' })}>{active.inJail ? t('Roll for a double') : t('Roll dice')}</HeroButton>
    ) : (
      <Line>{t('{name} to roll', { name: active.name })}</Line>
    )
  } else if (game.phase === 'TURN_END' && mine) {
    key = 'end'
    content = <HeroButton onClick={() => dispatch({ type: 'END_TURN' })}>{game.extraRoll ? t('Continue') : t('End turn')}</HeroButton>
  }

  return (
    <div className="h-14 w-full max-w-72 lg:h-[min(7cqw,3.5rem)] lg:w-[29cqw]">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={key} className="h-full" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.14 }}>
          {content}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
