import { t } from '../i18n/t.ts'
import { Check, Copy, Crown, Minus, Plus, Share2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { MAX_PLAYERS, MIN_PLAYERS } from '../engine/constants.ts'
import { inviteLink, leaveTable, setJailRent, setRivals, setStartingCash, startOnline, useOnlineStore } from '../online/onlineStore.ts'
import type { TableInfo } from '../online/protocol.ts'
import { BoxLid } from './BoxLid.tsx'
import { Button } from './Button.tsx'
import { JailRentSwitch } from './JailRentSwitch.tsx'
import { LanguageSwitch } from './LanguageSwitch.tsx'
import { MoverIcon } from './MoverIcon.tsx'
import { StartingCash } from './StartingCash.tsx'
import { money, playerColor } from './theme.ts'

/** Who's at the table, and how to get the others there. */
export function Lobby({ table }: { table: TableInfo }) {
  const reconnecting = useOnlineStore((online) => online.reconnecting)
  const { seats, you, host } = table
  const hosting = you === host
  const rivals = seats.filter((seat) => seat.computer).length
  const [cash, setCash] = useState(table.cash)
  const enough = seats.length >= MIN_PLAYERS

  return (
    <BoxLid>
      <section className="onyx rounded-lg px-6 py-8 sm:px-10">
        <LanguageSwitch />
        <h1 className="text-center font-display text-4xl leading-tight font-semibold text-ivory">
          {hosting ? t('Invite your friends') : t("You're at the table")}
        </h1>
        <Invitation code={table.code} />

        <h2 className="mt-6 mb-1.5 font-medium">
          {t('Players, {count} of {max}', { count: seats.length, max: MAX_PLAYERS })}
        </h2>
        <ul aria-live="polite" className="divide-y divide-bone/15 rounded-md border border-bone/40">
          {seats.map((seat, index) => (
            <li key={index} className={`flex h-13 items-center gap-3 px-3 ${seat.online ? '' : 'opacity-50'}`}>
              <MoverIcon fleet={seat.fleet} tier={1} color={playerColor(index)} className="w-10 shrink-0" />
              <span className="min-w-0 flex-1 truncate font-medium">{seat.name}</span>
              <span className="flex items-center gap-1.5 text-sm text-mist">
                {index === host && <Crown className="size-4 text-bone" aria-hidden />}
                {[index === you && t('You'), index === host && t('Host'), seat.computer && t('Computer'), !seat.online && t('Reconnecting')]
                  .filter(Boolean)
                  .join(', ')}
              </span>
            </li>
          ))}
        </ul>

        {hosting && (
          <div className="mt-4 flex items-center justify-between gap-3">
            <span>{t('Computer rivals')}</span>
            <span className="flex items-center gap-3">
              <Button aria-label={t('One fewer')} disabled={rivals === 0} onClick={() => setRivals(rivals - 1)}>
                <Minus className="size-4" aria-hidden />
              </Button>
              <span className="w-4 text-center text-lg font-semibold">{rivals}</span>
              <Button aria-label={t('One more')} disabled={seats.length >= MAX_PLAYERS} onClick={() => setRivals(rivals + 1)}>
                <Plus className="size-4" aria-hidden />
              </Button>
            </span>
          </div>
        )}

        {hosting ? (
          <>
            <StartingCash value={cash} onChange={setCash} onSettled={(amount) => amount !== table.cash && setStartingCash(amount)} />
            <JailRentSwitch on={table.jailRent} onChange={setJailRent} />
          </>
        ) : (
          <>
            <p className="mt-4 flex items-baseline justify-between">
              {t('Starting cash')}
              <span className="font-display text-xl text-ivory">{money(table.cash)}</span>
            </p>
            <p className="mt-2 flex items-baseline justify-between gap-3">
              {t('Collect rent while in Kharrouba')}
              <span className="text-ivory">{table.jailRent ? t('Yes') : t('No')}</span>
            </p>
          </>
        )}

        {hosting ? (
          <Button variant="primary" className="mt-6 w-full py-3 text-lg!" disabled={!enough || reconnecting} onClick={startOnline}>
            {enough ? t('Start game') : t('Waiting for a friend to join…')}
          </Button>
        ) : (
          <p role="status" className="mt-6 text-center text-ivory">
            {t('Waiting for {name} to start the game…', { name: seats[host]?.name ?? t('the host') })}
          </p>
        )}
        <Button className="mt-2.5 w-full" onClick={leaveTable}>
          {t('Leave the table')}
        </Button>
        {reconnecting && <p role="status" className="mt-3 text-center text-sm text-[#ffb4a3]">{t('Connection lost. Reconnecting…')}</p>}
      </section>
    </BoxLid>
  )
}

const LOCAL = /^(localhost|127\.|\[::1\])/
const HOME = /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)|\.local$/

function Invitation({ code }: { code: string }) {
  const link = inviteLink(code)
  const field = useRef<HTMLInputElement>(null)
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      setTimeout(() => setCopied(false), 2_000)
    } catch {
      // Not allowed outside https and localhost, so leave it selected for copying by hand.
      field.current?.select()
    }
  }

  return (
    <div className="mt-5">
      <label className="block font-medium">
        {t('Send this link')}
        <input
          ref={field}
          readOnly
          value={link}
          onFocus={(event) => event.target.select()}
          className="mt-1 w-full rounded-md border border-bone/60 bg-onyx-deep px-3 py-2 text-sm"
        />
      </label>
      <div className="mt-2 flex gap-2 [&>button]:flex-1">
        <Button onClick={() => void copy()}>
          {copied ? <Check className="mr-1.5 inline size-4" aria-hidden /> : <Copy className="mr-1.5 inline size-4" aria-hidden />}
          {copied ? t('Copied') : t('Copy link')}
        </Button>
        {'share' in navigator && (
          <Button onClick={() => void navigator.share({ url: link }).catch(() => {})}>
            <Share2 className="mr-1.5 inline size-4" aria-hidden />
            {t('Share')}
          </Button>
        )}
      </div>
      {LOCAL.test(location.hostname) && (
        <p role="note" className="mt-2 text-sm leading-snug text-[#ffd9a0]">
          {t('This address only works on this computer. For a link friends can open, stop the game and run')}{' '}
          <code className="font-semibold">npm run share</code>.
        </p>
      )}
      {HOME.test(location.hostname) && (
        <p role="note" className="mt-2 text-sm leading-snug text-[#ffd9a0]">
          {t('This link works for people on the same Wi-Fi as you.')}
        </p>
      )}
    </div>
  )
}
