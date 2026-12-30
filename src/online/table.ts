import { freshFleet } from '../fleets.ts'
import { nextStep } from '../components/pacing.ts'
import { pace } from '../components/timing.ts'
import { chooseAiAction } from '../engine/aiPlayer.ts'
import { MAX_PLAYERS, MIN_PLAYERS, STARTING_CASH } from '../engine/constants.ts'
import { gameReducer } from '../engine/gameReducer.ts'
import { getActivePlayer } from '../engine/rules.ts'
import { createGame } from '../engine/setup.ts'
import type { GameAction, GameState } from '../engine/types.ts'
import type { Fleet } from '../store/gameStore.ts'
import { cleanName, GONE, REPLACED, viewFor } from './protocol.ts'
import type { ClientMessage, ServerMessage } from './protocol.ts'

/** One browser. */
export interface Line {
  send: (message: ServerMessage) => void
  close: (code: number) => void
}

interface Seat {
  name: string
  fleet: Fleet
  /** Null for a computer rival. */
  key: string | null
  line: Line | null
  /** When the connection was lost. */
  awaySince: number
}

/** After this long without a connection, the computer plays a friend's turns until they're back. */
export const PATIENCE_MS = 30_000
/** Time for everyone's board to unfold. */
const OPENING_MS = 3_500
const RIVAL_NAMES = ['Victoria', 'Sterling', 'Margaux']

/** One online game and the people around it. The server's copy is the only real one. */
export class Table {
  readonly code: string
  private readonly newKey: () => string
  private readonly newSeed: () => number
  private seats: Seat[] = []
  private host = 0
  private cash: number = STARTING_CASH
  private jailRent = true
  private game: GameState | null = null
  private fast = false
  private version = 0
  private timer: ReturnType<typeof setTimeout> | undefined
  /** When the last person disconnected, or 0 while somebody's here. */
  emptySince = Date.now()

  constructor(code: string, newKey: () => string, newSeed: () => number) {
    this.code = code
    this.newKey = newKey
    this.newSeed = newSeed
  }

  /** Seats someone new, or says why not. */
  join(line: Line, name: string, fleet: Fleet): string | null {
    if (this.game) {
      // Under a new address the browser has lost its key, so an absent friend is known by name.
      const absent = this.seats.find(
        (seat) => seat.key !== null && !seat.line && seat.name.toLowerCase() === cleanName(name).toLowerCase(),
      )
      if (!absent) return 'That game has already started. To get your seat back, enter the same name as before.'
      absent.key = this.newKey()
      return this.comeBack(line, absent.key)
    }
    if (this.seats.length >= MAX_PLAYERS) {
      const spare = this.seats.findLastIndex((seat) => seat.key === null)
      if (spare === -1) return 'That table is full.'
      this.removeSeat(spare)
    }
    const key = this.newKey()
    this.seats.push({ name: this.freeName(cleanName(name) || 'Player'), fleet, key, line, awaySince: 0 })
    this.emptySince = 0
    line.send({ type: 'seated', code: this.code, key })
    this.tellTable()
    return null
  }

  /** Puts someone back in the seat their key belongs to. */
  comeBack(line: Line, key: string): string | null {
    const seat = this.seats.find((one) => one.key === key)
    if (!seat) return 'Your seat at that table is gone.'
    seat.line?.close(REPLACED)
    seat.line = line
    this.emptySince = 0
    line.send({ type: 'seated', code: this.code, key })
    this.tellTable()
    if (this.game) this.tellGame(null, seat)
    this.schedule()
    return null
  }

  lost(line: Line): void {
    const seat = this.seatOf(line)
    if (!seat) return
    seat.line = null
    seat.awaySince = Date.now()
    this.noteEmpty()
    this.tellTable()
    this.schedule()
  }

  handle(line: Line, message: ClientMessage): void {
    const seat = this.seatOf(line)
    if (!seat) return
    const index = this.seats.indexOf(seat)
    switch (message.type) {
      case 'rivals':
        if (index === this.host && !this.game) this.setRivals(message.count)
        break
      case 'cash':
        if (index === this.host && !this.game) {
          this.cash = message.amount
          this.tellTable()
        }
        break
      case 'jailRent':
        if (index === this.host && !this.game) {
          this.jailRent = message.on
          this.tellTable()
        }
        break
      case 'start':
        if (index === this.host && !this.game) this.start()
        break
      case 'act':
        if (this.game && message.version === this.version && getActivePlayer(this.game) === index) this.act(message.action)
        break
      case 'fast':
        this.fast = !this.fast
        if (this.game) this.tellGame(null)
        this.schedule()
        break
      case 'again':
        if (this.game?.phase === 'GAME_OVER') this.backToLobby()
        break
      case 'leave':
        this.leave(seat)
        break
      default:
        break
    }
  }

  close(): void {
    clearTimeout(this.timer)
    for (const seat of this.seats) seat.line?.close(GONE)
  }

  private seatOf(line: Line): Seat | undefined {
    return this.seats.find((seat) => seat.line === line)
  }

  private freeName(name: string): string {
    const taken = new Set(this.seats.map((seat) => seat.name))
    let free = name
    for (let n = 2; taken.has(free); n++) free = `${Array.from(name).slice(0, 12).join('')} ${n}`
    return free
  }

  private setRivals(count: number): void {
    this.seats = this.seats.filter((seat) => seat.key !== null)
    // Only people are left, and the host is always one of them.
    this.host = Math.min(this.host, this.seats.length - 1)
    const wanted = Math.min(count, MAX_PLAYERS - this.seats.length)
    for (let n = 0; n < wanted; n++) {
      const name = RIVAL_NAMES[n] ?? 'Rival'
      this.seats.push({ name: this.freeName(name), fleet: freshFleet(this.seats.map((seat) => seat.fleet)), key: null, line: null, awaySince: 0 })
    }
    this.tellTable()
  }

  private removeSeat(index: number): void {
    this.seats.splice(index, 1)
    if (index < this.host) this.host -= 1
  }

  private start(): void {
    if (this.seats.length < MIN_PLAYERS) return
    this.game = createGame(
      this.seats.map(({ name, key }) => ({ name, isAI: key === null })),
      this.newSeed(),
      this.cash,
      this.jailRent,
    )
    this.version += 1
    this.tellTable()
    this.tellGame(null)
    this.schedule(OPENING_MS)
  }

  private act(action: GameAction): void {
    if (!this.game) return
    const game = gameReducer(this.game, action)
    if (game === this.game) return
    this.game = game
    this.version += 1
    this.tellGame(action)
    this.schedule()
  }

  /** Sets the clock for whatever happens next by itself. */
  private schedule(extra = 0): void {
    clearTimeout(this.timer)
    const { game } = this
    // With nobody watching, the game waits.
    if (!game || game.phase === 'GAME_OVER' || this.emptySince > 0) return
    let step = nextStep(game, this.fast)
    if (!step) {
      const seat = this.seats[getActivePlayer(game)]
      if (!seat || seat.line) return
      const patience = seat.key === null ? 0 : Math.max(0, seat.awaySince + PATIENCE_MS - Date.now())
      step = { delay: patience + pace(900, this.fast), action: () => chooseAiAction(game) }
    }
    const { action } = step
    this.timer = setTimeout(() => this.act(action()), step.delay + extra)
  }

  private leave(seat: Seat): void {
    const index = this.seats.indexOf(seat)
    if (this.game) {
      seat.key = null
      seat.line = null
      const player = this.game.players[index]
      if (player) this.game = { ...this.game, players: this.game.players.with(index, { ...player, isAI: true }) }
    } else {
      this.removeSeat(index)
    }
    this.passHost(index)
    this.noteEmpty()
    this.tellTable()
    this.schedule()
  }

  /** Someone who's here takes over when the host has left. */
  private passHost(left: number): void {
    if (left !== this.host && this.seats[this.host]?.key != null) return
    const next = this.seats.findIndex((seat) => seat.line !== null)
    this.host = Math.max(0, next)
  }

  private backToLobby(): void {
    this.game = null
    this.version += 1
    // Friends who left or dropped out don't hold a place in the next game.
    const host = this.seats[this.host]
    this.seats = this.seats.filter((seat) => seat.line !== null)
    this.host = Math.max(0, host ? this.seats.indexOf(host) : 0)
    this.tellTable()
  }

  private noteEmpty(): void {
    if (this.seats.every((seat) => seat.line === null)) this.emptySince = Date.now()
  }

  private tellTable(): void {
    const seats = this.seats.map(({ name, fleet, key, line }) => ({
      name,
      fleet,
      computer: key === null,
      online: key === null || line !== null,
    }))
    this.seats.forEach((seat, you) =>
      seat.line?.send({
        type: 'table',
        table: { code: this.code, seats, you, host: this.host, cash: this.cash, jailRent: this.jailRent, playing: this.game !== null },
      }),
    )
  }

  private tellGame(action: GameAction | null, only?: Seat): void {
    const { game, fast, version } = this
    if (!game) return
    const fleets = this.seats.map((seat) => seat.fleet)
    this.seats.forEach((seat, index) => {
      if (!seat.line || (only && seat !== only)) return
      seat.line.send({ type: 'game', game: viewFor(game, index), action, fleets, fast, version })
    })
  }
}
