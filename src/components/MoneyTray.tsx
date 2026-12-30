import { toBills } from '../engine/money.ts'
import { BillPile } from './Bill.tsx'
import { exactMoney } from './theme.ts'

/** Your cash as paper money, sorted into six piles. */
export function MoneyTray({ cash }: { cash: number }) {
  return (
    <section>
      <h2 className="mb-1 flex items-baseline justify-between font-display text-lg text-gold-light">
        Your money
        <span className="font-sans text-base font-semibold">{exactMoney(cash)}</span>
      </h2>
      <ul className="grid grid-cols-3 gap-x-3 gap-y-1.5 rounded-md bg-onyx-deep/70 px-3 pt-1 pb-2 shadow-[inset_0_2px_8px_rgb(0_0_0/0.9)] ring-1 ring-gold/25">
        {toBills(cash).map((stack) => (
          <BillPile key={stack.value} {...stack} />
        ))}
      </ul>
    </section>
  )
}
