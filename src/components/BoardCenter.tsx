import type { ReactNode } from 'react'
import { BRAND } from '../brand.ts'
import { Bill } from './Bill.tsx'
import { Diamond } from './Diamond.tsx'
import { BANK_SPOTS, DIAMOND_Z, SPAN } from './geometry.ts'
import { picture } from './pictures.ts'

const at = (x: number, z: number) => ({ left: `${50 + (x / SPAN) * 100}%`, top: `${50 + (z / SPAN) * 100}%` })
const PLACED = 'absolute -translate-1/2'

/** The middle of the drawn board: the diamond, the bank's money around it, and the dice. */
export function BoardCenter({ children }: { children: ReactNode }) {
  const photo = picture('board-center')
  return (
    <>
      {photo ? (
        <img src={photo} alt="" className="absolute inset-[15.7%] size-[68.6%] object-cover" />
      ) : (
        <>
          <span className={PLACED} style={at(0, DIAMOND_Z + 0.2)}>
            <Diamond className="w-[26cqw]" />
          </span>
          <p className={`${PLACED} font-display text-[5cqw] leading-none font-semibold whitespace-nowrap text-ivory italic`} style={at(0, 1.2)}>
            {BRAND.first} {BRAND.second}
          </p>
        </>
      )}
      <div aria-hidden>
        {BANK_SPOTS.map(({ value, x, z, turn }) => (
          <span key={value} className={`${PLACED} w-[11cqw]`} style={{ ...at(x, z), rotate: `${-turn}rad` }}>
            {[0, 1, 2, 3].map((n) => (
              <span
                key={n}
                className={`block shadow-[0_1px_2px_rgb(0_0_0/0.6)] ${n === 0 ? '' : 'absolute inset-x-0 top-0'}`}
                style={{ translate: `0 ${n * -0.28}cqw`, rotate: `${((n * 5) % 4) - 1.5}deg` }}
              >
                <Bill value={value} />
              </span>
            ))}
          </span>
        ))}
      </div>
      <div className={PLACED} style={at(0, 1.95)}>
        {children}
      </div>
    </>
  )
}
