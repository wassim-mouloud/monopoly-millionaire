import { randomInt, randomUUID } from 'node:crypto'
import type { IncomingMessage } from 'node:http'
import type { Duplex } from 'node:stream'
import { WebSocketServer } from 'ws'
import type { WebSocket } from 'ws'
import { readClientMessage, SOCKET_PATH } from '../src/online/protocol.ts'
import type { ServerMessage } from '../src/online/protocol.ts'
import { Table } from '../src/online/table.ts'
import type { Line } from '../src/online/table.ts'

const MAX_TABLES = 300
/** An abandoned table is cleared away after this long. */
const KEEP_EMPTY_MS = 30 * 60_000
const HEARTBEAT_MS = 25_000
/** Far more than anyone clicks, far less than a flood. */
const MESSAGES_PER_BEAT = 300
/** No letters or digits that look alike. */
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

interface Upgradable {
  on: (event: 'upgrade', listener: (request: IncomingMessage, socket: Duplex, head: Buffer) => void) => unknown
}

/** Adds online tables to a web server. */
export function attachTables(server: Upgradable): void {
  const tables = new Map<string, Table>()
  const sockets = new WebSocketServer({ noServer: true, maxPayload: 8_192 })
  const pulse = new Map<WebSocket, { alive: boolean; messages: number }>()

  server.on('upgrade', (request, socket, head) => {
    // Vite's own socket shares this server while developing.
    if (request.url?.split('?')[0] !== SOCKET_PATH) return
    sockets.handleUpgrade(request, socket, head, (ws) => welcome(ws))
  })

  const heartbeat = setInterval(() => {
    for (const [ws, state] of pulse) {
      if (!state.alive) ws.terminate()
      state.alive = false
      state.messages = 0
      ws.ping()
    }
    for (const [code, table] of tables) {
      if (table.emptySince > 0 && Date.now() - table.emptySince > KEEP_EMPTY_MS) {
        table.close()
        tables.delete(code)
      }
    }
  }, HEARTBEAT_MS)
  heartbeat.unref()

  function newTable(): Table {
    let code: string
    do code = Array.from({ length: 8 }, () => LETTERS[randomInt(LETTERS.length)]).join('')
    while (tables.has(code))
    const table = new Table(code, randomUUID, () => randomInt(2 ** 32))
    tables.set(code, table)
    return table
  }

  function welcome(ws: WebSocket): void {
    const state = { alive: true, messages: 0 }
    pulse.set(ws, state)
    let table: Table | null = null
    const line: Line = {
      send: (message: ServerMessage) => ws.send(JSON.stringify(message)),
      close: (code) => ws.close(code),
    }
    const sit = (at: Table | undefined, take: (at: Table) => string | null) => {
      if (table) return
      const reason = at ? take(at) : "That table doesn't exist any more."
      if (reason === null && at) table = at
      else line.send({ type: 'refused', reason: reason ?? '' })
    }

    ws.on('pong', () => {
      state.alive = true
    })
    ws.on('error', () => ws.terminate())
    ws.on('close', () => {
      pulse.delete(ws)
      table?.lost(line)
    })
    ws.on('message', (data, binary) => {
      state.messages += 1
      if (binary || state.messages > MESSAGES_PER_BEAT) return ws.close(1_008)
      const message = readClientMessage(String(data))
      if (!message) return
      try {
        if (message.type === 'create') {
          if (tables.size >= MAX_TABLES) return line.send({ type: 'refused', reason: 'Every table is taken. Try again later.' })
          if (!table) sit(newTable(), (at) => at.join(line, message.name, message.fleet))
        } else if (message.type === 'join') {
          sit(tables.get(message.code.toUpperCase()), (at) => at.join(line, message.name, message.fleet))
        } else if (message.type === 'return') {
          sit(tables.get(message.code.toUpperCase()), (at) => at.comeBack(line, message.key))
        } else {
          table?.handle(line, message)
          if (message.type === 'leave') table = null
        }
      } catch (error) {
        // One bad table must not take the others down.
        console.error('A message could not be handled:', error)
      }
    })
  }
}
