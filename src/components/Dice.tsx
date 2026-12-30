import { t } from '../i18n/t.ts'
import { motion, useReducedMotion } from 'framer-motion'
import type { Dice as DiceValue } from '../engine/types.ts'
import { DICE_MS, pace } from './timing.ts'

/** Which cells of a 3 x 3 grid carry a pip. */
const PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
}

/** Where each face sits on the cube; opposite faces add up to seven. */
const FACES = [
  { value: 1, transform: 'rotateY(0deg)' },
  { value: 6, transform: 'rotateY(180deg)' },
  { value: 3, transform: 'rotateY(90deg)' },
  { value: 4, transform: 'rotateY(-90deg)' },
  { value: 2, transform: 'rotateX(90deg)' },
  { value: 5, transform: 'rotateX(-90deg)' },
]

/** The cube rotation that turns each value towards the viewer. */
const SHOW: Record<number, { x: number; y: number }> = {
  1: { x: 0, y: 0 },
  2: { x: -90, y: 0 },
  3: { x: 0, y: -90 },
  4: { x: 0, y: 90 },
  5: { x: 90, y: 0 },
  6: { x: 0, y: 180 },
}

const EDGE_PX = 52

interface Props {
  dice: DiceValue
  throws: number
  fast: boolean
}

export function Dice({ dice, throws, fast }: Props) {
  return (
    <div
      role="img"
      aria-label={t('Dice show {a} and {b}', { a: dice[0], b: dice[1] })}
      className="flex justify-center gap-9 py-3"
    >
      <Die value={dice[0]} throws={throws} fast={fast} spin={1} />
      <Die value={dice[1]} throws={throws} fast={fast} spin={-1} />
    </div>
  )
}

function Die({ value, throws, fast, spin }: { value: number; throws: number; fast: boolean; spin: 1 | -1 }) {
  const reduced = useReducedMotion()
  const target = SHOW[value] ?? { x: 0, y: 0 }
  // Every throw adds two whole turns, so the cube always tumbles before it settles.
  const turns = throws * 720
  const seconds = reduced ? 0 : pace(DICE_MS, fast) / 1_000

  return (
    <div className="relative" style={{ perspective: 420 }}>
      <span aria-hidden className="absolute top-[78%] left-[6%] h-[40%] w-[115%] rounded-[50%] bg-black/70 blur-[6px]" />
      <motion.div
        key={throws}
        initial={false}
        animate={{ y: [0, -34, 0, -9, 0] }}
        transition={{ duration: throws === 0 ? 0 : seconds, times: [0, 0.35, 0.7, 0.85, 1] }}
      >
        {/* A fixed tilt keeps two sides in view, so a resting die still looks solid. */}
        <div style={{ transformStyle: 'preserve-3d', transform: `rotateX(-20deg) rotateY(${spin * 24}deg)` }}>
          <Cube x={turns + target.x} y={spin * turns + target.y} seconds={seconds} />
        </div>
      </motion.div>
    </div>
  )
}

function Cube({ x, y, seconds }: { x: number; y: number; seconds: number }) {
  return (
    <motion.div
      className="relative"
      style={{ width: EDGE_PX, height: EDGE_PX, transformStyle: 'preserve-3d' }}
      initial={false}
      animate={{ rotateX: x, rotateY: y }}
      transition={{ duration: seconds, ease: [0.2, 0.7, 0.3, 1] }}
    >
      {FACES.map((face) => (
        <span
          key={face.value}
          className="absolute inset-0 grid grid-cols-3 grid-rows-3 rounded-[9px] border border-stone/50 bg-[radial-gradient(circle_at_35%_30%,#fffdf6,#f0e4c4)] p-[7px] shadow-[inset_0_0_8px_rgb(110_106_97/0.45)]"
          style={{
            transform: `${face.transform} translateZ(${EDGE_PX / 2}px)`,
            backfaceVisibility: 'hidden',
          }}
        >
          {Array.from({ length: 9 }, (_, cell) => (
            <span key={cell} className="grid place-items-center">
              {PIPS[face.value]?.includes(cell) && (
                <span className="size-[9px] rounded-full bg-ink shadow-[inset_0_1px_2px_rgb(0_0_0/0.9),0_1px_0_rgb(255_255_255/0.7)]" />
              )}
            </span>
          ))}
        </span>
      ))}
    </motion.div>
  )
}
