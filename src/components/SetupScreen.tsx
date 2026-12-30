import { t, tr } from '../i18n/t.ts'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { STARTING_CASH } from '../engine/constants.ts'
import type { PlayerConfig } from '../engine/setup.ts'
import { FLEETS, freshFleet } from '../fleets.ts'
import type { Fleet } from '../fleets.ts'
import { createTable, forgetInvitation, joinTable, returnToSeat, useOnlineStore } from '../online/onlineStore.ts'
import { BoxLid } from './BoxLid.tsx'
import { Button } from './Button.tsx'
import { Emblem, Wordmark } from './Emblem.tsx'
import { JailRentSwitch } from './JailRentSwitch.tsx'
import { LanguageSwitch } from './LanguageSwitch.tsx'
import { MoverIcon } from './MoverIcon.tsx'
import { useViewStore } from './scene/viewStore.ts'
import { StartingCash } from './StartingCash.tsx'
import { MOVER_NAMES, playerColor } from './theme.ts'

const RIVALS = ['Victoria', 'Sterling', 'Margaux']
const FLEET_LABELS = { CARS: 'Cars', MOTOS: 'Motorcycles', BOATS: 'Boats', PLANES: 'Planes' } as const satisfies Record<Fleet, string>

export function SetupScreen({ onStart }: { onStart: (players: PlayerConfig[], fleets: Fleet[], startingCash: number, jailRent: boolean) => void }) {
  const flat = useViewStore((view) => view.flat)
  const [name, setName] = useState('')
  const [rivals, setRivals] = useState(2)
  const [fleet, setFleet] = useState<Fleet>('CARS')
  const [cash, setCash] = useState<number>(STARTING_CASH)
  const [jailRent, setJailRent] = useState(true)
  const [friends, setFriends] = useState(false)
  const { invitation, canReturn, busy, problem } = useOnlineStore()

  const start = () => {
    if (invitation) return joinTable(name, fleet)
    if (friends) return createTable(name, fleet)
    const bots = RIVALS.slice(0, rivals).map((rival) => ({ name: rival, isAI: true }))
    const fleets = [fleet]
    for (const _ of bots) fleets.push(freshFleet(fleets))
    onStart([{ name: name.trim() || t('Player 1'), isAI: false }, ...bots], fleets, cash, jailRent)
  }

  return (
    <BoxLid>
        <form
          className="onyx rounded-lg px-6 py-4 sm:px-10 short:py-2"
          onSubmit={(event) => {
            event.preventDefault()
            start()
          }}
        >
          <LanguageSwitch />
          <Emblem className="mx-auto mb-1.5 w-16 [@media(max-height:860px)]:hidden" />
          <h1 className="text-center font-display text-4xl leading-[0.95] font-semibold text-ivory short:text-3xl">
            <Wordmark />
          </h1>
          <p className="mt-2.5 text-center short:mt-1">
            {invitation ? t("You're invited to a game with friends.") : t('Be the first to hold M1,000,000 in cash.')}
          </p>
          {flat && (
            <p role="note" className="mt-4 rounded-md border border-bone/40 bg-onyx-deep p-3 text-sm leading-snug">
              {t(
                "You'll get the flat board, because 3D is switched off in this browser. For the 3D table, turn on graphics (hardware) acceleration in the browser's System settings, then restart it.",
              )}
            </p>
          )}

          <label className="mt-3 block font-medium">
            {t('Your name')}
            <input
              value={name}
              placeholder={t('Player 1')}
              maxLength={14}
              autoComplete="off"
              onChange={(event) => setName(event.target.value)}
              className="mt-1 w-full rounded-md border border-bone/60 bg-onyx-deep px-3 py-2"
            />
          </label>

          {!invitation && (
            <Choice legend={t('Who are you playing?')}>
              {[false, true].map((option) => (
                <Button
                  key={String(option)}
                  aria-pressed={friends === option}
                  variant={friends === option ? 'primary' : 'secondary'}
                  className="flex-1 text-base!"
                  onClick={() => setFriends(option)}
                >
                  {option ? t('Friends online') : t('The computer')}
                </Button>
              ))}
            </Choice>
          )}

          {!invitation && !friends && (
            <div className="grid gap-x-5 sm:grid-cols-[2fr_3fr]">
          <Choice legend={t('Rivals')}>
            {[1, 2, 3].map((count) => (
              <Button
                key={count}
                aria-pressed={rivals === count}
                variant={rivals === count ? 'primary' : 'secondary'}
                className="flex-1 text-base!"
                onClick={() => setRivals(count)}
              >
                {count}
              </Button>
            ))}
          </Choice>
              <StartingCash value={cash} onChange={setCash} />
            </div>
          )}
          {!invitation && !friends && <JailRentSwitch on={jailRent} onChange={setJailRent} />}

          <Choice legend={t('How will you travel?')} grid>
            {FLEETS.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={fleet === option}
                onClick={() => setFleet(option)}
                className={`flex flex-col rounded-md border px-3 py-2 text-left ${fleet === option ? 'border-ivory bg-onyx-raised ring-1 ring-ivory' : 'border-bone/40 hover:bg-onyx-raised/60'}`}
              >
                <span className="font-medium">{t(FLEET_LABELS[option])}</span>
                <span className="mt-1 flex items-end gap-1.5">
                  <MoverIcon fleet={option} tier={1} color={playerColor(0)} className="w-[24%]" />
                  <MoverIcon fleet={option} tier={3} color={playerColor(0)} className="w-[31%]" />
                  <MoverIcon fleet={option} tier={5} color={playerColor(0)} className="w-[39%]" />
                </span>
              </button>
            ))}
          </Choice>

          <p aria-live="polite" className="mt-2 text-center text-sm text-mist short:hidden">
            {Object.values(MOVER_NAMES[fleet]).map(tr).join(' → ')}
          </p>

          {problem && <p role="alert" className="mt-5 text-center text-[#ffb4a3]">{tr(problem)}</p>}
          <Button type="submit" variant="primary" disabled={busy} className="mt-3 w-full py-3 text-lg!">
            {busy ? t('Connecting…') : invitation ? t('Join the table') : friends ? t('Create a table') : t('Start game')}
          </Button>
          {invitation && (
            <div className="mt-2.5 flex gap-2 [&>button]:flex-1">
              {canReturn && (
                <Button disabled={busy} onClick={returnToSeat}>
                  {t('Return to my seat')}
                </Button>
              )}
              <Button onClick={forgetInvitation}>{t('Play something else')}</Button>
            </div>
          )}
        </form>
    </BoxLid>
  )
}

function Choice({ legend, grid = false, children }: { legend: string; grid?: boolean; children: ReactNode }) {
  return (
    <fieldset className="mt-3 short:mt-2">
      <legend className="mb-1 font-medium">{legend}</legend>
      <div className={grid ? 'grid grid-cols-2 gap-2' : 'flex gap-2'}>{children}</div>
    </fieldset>
  )
}
