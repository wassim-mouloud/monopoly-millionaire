import { create } from 'zustand'
import type { GameAction } from '../engine/types.ts'
import { useGameStore } from '../store/gameStore.ts'
import type { Fleet } from '../store/gameStore.ts'
import { GONE, REPLACED, SOCKET_PATH } from './protocol.ts'
import type { ClientMessage, ServerMessage, TableInfo } from './protocol.ts'

const PARAMETER = 'table'
const RETRY_MS = 1_500
/** Keep trying for as long as the server might still hold the seat. */
const GIVE_UP_MS = 10 * 60_000

interface OnlineStore {
  /** The table in the address bar, for someone following an invitation. */
  invitation: string | null
  /** This browser sat at the invited table before and can take its seat again. */
  canReturn: boolean
  table: TableInfo | null
  busy: boolean
  /** The connection dropped and is being restored. */
  reconnecting: boolean
  problem: string | null
}

export const useOnlineStore = create<OnlineStore>()(() => ({
  invitation: null,
  canReturn: false,
  table: null,
  busy: false,
  reconnecting: false,
  problem: null,
}))

const { setState: set, getState: get } = useOnlineStore

let socket: WebSocket | null = null
let version = 0
let lostAt = 0

export function inviteLink(code: string): string {
  return `${location.origin}/?${PARAMETER}=${code}`
}

/** Each tab keeps its own seat; the longer memory only offers the seat back. */
function seatKey(code: string, memory: 'tab' | 'browser'): string | null {
  try {
    return (memory === 'tab' ? sessionStorage : localStorage).getItem(`seat:${code}`)
  } catch {
    return null
  }
}

function keepSeat(code: string, key: string | null): void {
  try {
    for (const storage of [sessionStorage, localStorage]) {
      if (key === null) storage.removeItem(`seat:${code}`)
      else storage.setItem(`seat:${code}`, key)
    }
  } catch {
    // Without storage, a refresh loses the seat. Nothing else depends on it.
  }
}

function send(message: ClientMessage): void {
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message))
}

function connect(first: ClientMessage): void {
  socket?.close()
  const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}${SOCKET_PATH}`)
  socket = ws
  set({ busy: true, problem: null })
  ws.onopen = () => send(first)
  ws.onmessage = (event) => receive(JSON.parse(String(event.data)) as ServerMessage)
  ws.onclose = (event) => {
    if (socket !== ws) return
    socket = null
    dropped(event.code)
  }
}

function receive(message: ServerMessage): void {
  switch (message.type) {
    case 'seated':
      lostAt = 0
      keepSeat(message.code, message.key)
      history.replaceState(null, '', inviteLink(message.code))
      set({ busy: false, reconnecting: false, invitation: message.code })
      break
    case 'table':
      set({ table: message.table })
      if (!message.table.playing) useGameStore.setState({ game: null, notice: null })
      break
    case 'game':
      version = message.version
      useGameStore.getState().receive(message.game, message.action, message.fleets, message.fast)
      break
    case 'refused': {
      const { invitation } = get()
      // A key that no longer opens anything is forgotten.
      if (invitation && get().canReturn) keepSeat(invitation, null)
      stop(message.reason)
      break
    }
  }
}

function dropped(code: number): void {
  const { table } = get()
  if (code === REPLACED) return stop('You opened this seat in another window.')
  if (code === GONE) return stop('That table has closed.')
  if (!table) return stop("The game server can't be reached. Check your connection and try again.")
  lostAt ||= Date.now()
  if (Date.now() - lostAt > GIVE_UP_MS) return stop('The connection was lost.')
  set({ reconnecting: true })
  setTimeout(() => {
    const key = seatKey(table.code, 'tab')
    // Leaving or starting something else meanwhile cancels the attempt.
    if (get().reconnecting && !socket && key) connect({ type: 'return', code: table.code, key })
  }, RETRY_MS)
}

/** Back to the start screen, with a word on why. */
function stop(problem: string | null): void {
  const old = socket
  socket = null
  old?.close()
  lostAt = 0
  if (get().table) useGameStore.setState({ game: null, notice: null })
  set({ table: null, busy: false, reconnecting: false, canReturn: false, problem })
}

/** Reads an invitation from the address; after a refresh, goes straight back to the seat. */
export function openInvitation(): void {
  const code = new URLSearchParams(location.search).get(PARAMETER)?.toUpperCase()
  if (!code || get().invitation) return
  const key = seatKey(code, 'tab')
  set({ invitation: code, canReturn: seatKey(code, 'browser') !== null })
  if (key) connect({ type: 'return', code, key })
}

export function createTable(name: string, fleet: Fleet): void {
  connect({ type: 'create', name, fleet })
}

export function joinTable(name: string, fleet: Fleet): void {
  const { invitation } = get()
  if (invitation) connect({ type: 'join', code: invitation, name, fleet })
}

export function returnToSeat(): void {
  const { invitation } = get()
  const key = invitation && seatKey(invitation, 'browser')
  if (invitation && key) connect({ type: 'return', code: invitation, key })
}

export function forgetInvitation(): void {
  history.replaceState(null, '', location.pathname)
  set({ invitation: null, canReturn: false, problem: null })
}

export function leaveTable(): void {
  const { table } = get()
  send({ type: 'leave' })
  if (table) keepSeat(table.code, null)
  stop(null)
  forgetInvitation()
}

export const setRivals = (count: number) => send({ type: 'rivals', count })
export const setStartingCash = (amount: number) => send({ type: 'cash', amount })
export const setJailRent = (on: boolean) => send({ type: 'jailRent', on })
export const startOnline = () => send({ type: 'start' })
export const playAgain = () => send({ type: 'again' })
export const toggleOnlineSpeed = () => send({ type: 'fast' })
export const act = (action: GameAction) => send({ type: 'act', action, version })
