import { useState } from 'react'
import type { ReactNode } from 'react'
import type { PlayerConfig } from '../engine/setup.ts'
import type { Fleet } from '../store/gameStore.ts'
import { createTable, forgetInvitation, joinTable, returnToSeat, useOnlineStore } from '../online/onlineStore.ts'
import { BoxLid } from './BoxLid.tsx'
import { Button } from './Button.tsx'
import { Emblem, Wordmark } from './Emblem.tsx'
import { MoverIcon } from './MoverIcon.tsx'
import { useViewStore } from './scene/viewStore.ts'
import { MOVER_NAMES, playerColor } from './theme.ts'

const RIVALS = ['Victoria', 'Sterling', 'Margaux']
const FLEETS: Fleet[] = ['SEA', 'AIR']
const FLEET_LABELS: Record<Fleet, string> = { SEA: 'By sea', AIR: 'By air' }

export function SetupScreen({ onStart }: { onStart: (players: PlayerConfig[], fleets: Fleet[]) => void }) {
  const flat = useViewStore((view) => view.flat)
  const [name, setName] = useState('')
  const [rivals, setRivals] = useState(2)
  const [fleet, setFleet] = useState<Fleet>('SEA')
  const [friends, setFriends] = useState(false)
  const { invitation, canReturn, busy, problem } = useOnlineStore()

  const start = () => {
    if (invitation) return joinTable(name, fleet)
    if (friends) return createTable(name, fleet)
    const bots = RIVALS.slice(0, rivals).map((rival) => ({ name: rival, isAI: true }))
    const other: Fleet = fleet === 'SEA' ? 'AIR' : 'SEA'
    onStart(
      [{ name: name.trim() || 'Player 1', isAI: false }, ...bots],
      [fleet, ...bots.map((_, n) => (n % 2 === 0 ? other : fleet))],
    )
  }

  return (
    <BoxLid>
        <form
          className="onyx rounded-lg px-6 py-8 sm:px-10"
          onSubmit={(event) => {
            event.preventDefault()
            start()
          }}
        >
          <Emblem className="mx-auto mb-3 w-32" />
          <h1 className="text-center font-display text-5xl leading-[0.95] font-semibold text-gold-light">
            <Wordmark />
          </h1>
          <p className="mt-4 text-center">
            {invitation ? "You're invited to a game with friends." : 'Be the first to hold M1,000,000 in cash.'}
          </p>
          {flat && (
            <p role="note" className="mt-4 rounded-md border border-gold/40 bg-onyx-deep p-3 text-sm leading-snug">
              You'll get the flat board, because 3D is switched off in this browser. For the 3D table, turn on graphics
              (hardware) acceleration in the browser's System settings, then restart it.
            </p>
          )}

          <label className="mt-7 block font-medium">
            Your name
            <input
              value={name}
              placeholder="Player 1"
              maxLength={14}
              autoComplete="off"
              onChange={(event) => setName(event.target.value)}
              className="mt-1 w-full rounded-md border border-gold/60 bg-onyx-deep px-3 py-2"
            />
          </label>

          {!invitation && (
            <Choice legend="Who are you playing?">
              {[false, true].map((option) => (
                <Button
                  key={String(option)}
                  aria-pressed={friends === option}
                  variant={friends === option ? 'primary' : 'secondary'}
                  className="flex-1 text-base!"
                  onClick={() => setFriends(option)}
                >
                  {option ? 'Friends online' : 'The computer'}
                </Button>
              ))}
            </Choice>
          )}

          {!invitation && !friends && (
          <Choice legend="Rivals">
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
          )}

          <Choice legend="How will you travel?">
            {FLEETS.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={fleet === option}
                onClick={() => setFleet(option)}
                className={`flex flex-1 flex-col rounded-md border p-3 text-left ${fleet === option ? 'border-gold-light bg-onyx-raised ring-1 ring-gold-light' : 'border-gold/40 hover:bg-onyx-raised/60'}`}
              >
                <span className="font-medium">{FLEET_LABELS[option]}</span>
                <span className="mt-1 flex items-end gap-1.5">
                  <MoverIcon fleet={option} tier={1} color={playerColor(0)} className="w-[24%]" />
                  <MoverIcon fleet={option} tier={3} color={playerColor(0)} className="w-[31%]" />
                  <MoverIcon fleet={option} tier={5} color={playerColor(0)} className="w-[39%]" />
                </span>
                <span className="mt-1.5 block text-sm leading-snug text-mist">
                  {Object.values(MOVER_NAMES[option]).join(', ')}
                </span>
              </button>
            ))}
          </Choice>

          {problem && <p role="alert" className="mt-5 text-center text-[#ffb4a3]">{problem}</p>}
          <Button type="submit" variant="primary" disabled={busy} className="mt-7 w-full py-3 text-lg!">
            {busy ? 'Connecting…' : invitation ? 'Join the table' : friends ? 'Create a table' : 'Start game'}
          </Button>
          {invitation && (
            <div className="mt-2.5 flex gap-2 [&>button]:flex-1">
              {canReturn && (
                <Button disabled={busy} onClick={returnToSeat}>
                  Return to my seat
                </Button>
              )}
              <Button onClick={forgetInvitation}>Play something else</Button>
            </div>
          )}
        </form>
    </BoxLid>
  )
}

function Choice({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset className="mt-5">
      <legend className="mb-1 font-medium">{legend}</legend>
      <div className="flex gap-2">{children}</div>
    </fieldset>
  )
}
