import { t } from '../i18n/t.ts'
import { toBills } from '../engine/money.ts'
import { BillPile } from './Bill.tsx'
import { RollingMoney } from './RollingMoney.tsx'

/** Your cash, laid out by value in a lined drawer. */
export function MoneyTray({ cash }: { cash: number }) {
  return (
    <section>
      <h2 className="mb-2 flex items-baseline justify-between gap-3 px-0.5">
        <span className="font-display text-base text-mist italic">{t('Your money')}</span>
        <span className="font-display text-[1.7rem] leading-none font-semibold text-ivory">
          <RollingMoney value={cash} />
        </span>
      </h2>
      <ul className="cash-drawer grid grid-cols-3 gap-1.5 rounded-xl p-1.5">
        {toBills(cash).map((stack) => (
          <BillPile key={stack.value} {...stack} />
        ))}
      </ul>
    </section>
  )
}
