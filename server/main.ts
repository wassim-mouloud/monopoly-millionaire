import { spawn } from 'node:child_process'
import type { ChildProcess } from 'node:child_process'
import { createReadStream } from 'node:fs'
import { mkdir, readFile, stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import { networkInterfaces } from 'node:os'
import { extname, join, normalize, sep } from 'node:path'
import { promisify } from 'node:util'
import { gzip } from 'node:zlib'
import { attachTables } from './tables.ts'

/* Serves the built game and runs its online tables, all on one port. */

const PORT = Number(process.env.PORT ?? 4_173)
const ROOT = join(import.meta.dirname, '..', 'dist')
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
}

const SQUEEZED = new Set(['.html', '.js', '.css', '.svg'])
const squeezed = new Map<string, Promise<Buffer>>()

/** Text files shrink to about a third, which matters over a home connection. */
function squeeze(file: string, changed: number): Promise<Buffer> {
  const key = `${file}:${changed}`
  const ready = squeezed.get(key) ?? readFile(file).then((data) => promisify(gzip)(data))
  squeezed.set(key, ready)
  return ready
}

const server = createServer(async (request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405).end()
    return
  }
  try {
    const path = decodeURIComponent(new URL(request.url ?? '/', 'http://game').pathname)
    const file = normalize(join(ROOT, path === '/' ? 'index.html' : path))
    if (!file.startsWith(ROOT + sep)) throw new Error('Not found')
    const found = await stat(file)
    if (!found.isFile()) throw new Error('Not found')
    const small = SQUEEZED.has(extname(file)) && /\bgzip\b/.test(String(request.headers['accept-encoding'] ?? ''))
    const body = small ? await squeeze(file, found.mtimeMs) : null
    response.writeHead(200, {
      'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream',
      // Built files have their contents in their names, so they never change.
      'Cache-Control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
      'X-Content-Type-Options': 'nosniff',
      Vary: 'Accept-Encoding',
      ...(body && { 'Content-Encoding': 'gzip', 'Content-Length': body.length }),
    })
    if (request.method === 'HEAD') response.end()
    else if (body) response.end(body)
    else createReadStream(file).on('error', () => response.destroy()).pipe(response)
  } catch {
    response.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found')
  }
})

attachTables(server)
server.on('error', (error) => {
  console.error(`The game could not start: ${error.message}`)
  process.exit(1)
})
server.listen(PORT, () => {
  console.log(`\nOn this computer:   http://localhost:${PORT}`)
  const wifi = Object.values(networkInterfaces()).flat().find((one) => one?.family === 'IPv4' && !one.internal)
  if (wifi) console.log(`On the same Wi-Fi:  http://${wifi.address}:${PORT}`)
  if (process.argv.includes('--share')) void share()
  else console.log('For friends elsewhere, use: npm run share\n')
})

const CLOUDFLARE_LINK = /https:\/\/[a-z0-9]+(?:-[a-z0-9]+)+\.trycloudflare\.com/
const PINGGY_LINK = /https:\/\/[a-z0-9.-]+\.pinggy(?:-free)?\.(?:link|net)/
/** Cloudflare sometimes hands out an address that never starts working. */
const PUBLISH_MS = 20_000
const RETRY_MS = 5_000
const MAX_FAILURES = 5

let tunnel: ChildProcess | undefined

/**
 * Keeps a temporary public address open that leads to this computer. Cloudflare
 * has no time limit but isn't always working; Pinggy needs only ssh, and closes
 * its free links after an hour. The games here carry on from one link to the next.
 */
async function share(): Promise<void> {
  const stop = () => {
    tunnel?.kill()
    process.exit()
  }
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.on(signal, stop)

  console.log('\nOpening a public link. This can take a minute…')
  const link = await cloudflare()
  if (link) {
    announce(link)
    await closed()
    console.log('\nThat link has closed. Opening another…')
  }
  for (let failures = 0; failures < MAX_FAILURES; ) {
    const next = await pinggy()
    if (next) {
      failures = 0
      announce(next)
      console.log('This free link lasts an hour. A new one opens here by itself, and the game carries on: send friends')
      console.log('the new invite link and have everyone enter the same name as before.')
      console.log('The first visit shows a notice from Pinggy; press its button to continue.\n')
      await closed()
      console.log('\nThat link has closed. Opening another…')
    } else {
      failures += 1
      tunnel?.kill()
      await wait(RETRY_MS)
    }
  }
  console.error('\nNo public link could be opened. The game still runs at the addresses above.\n')
}

function announce(link: string): void {
  console.log(`\nFor friends anywhere:  ${link}\n\nOpen that address yourself, create a table and send the invite link.`)
  console.log('It works while this window stays open. Press Ctrl + C to stop.\n')
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Resolves once the open tunnel ends. */
const closed = () =>
  new Promise<void>((resolve) => {
    if (!tunnel || tunnel.exitCode !== null || tunnel.signalCode !== null) resolve()
    else tunnel.once('exit', () => resolve())
  })

async function cloudflare(): Promise<string | null> {
  const link = await open('cloudflared', ['tunnel', '--url', `http://localhost:${PORT}`], CLOUDFLARE_LINK)
  if (link && (await isPublished(new URL(link).hostname))) return link
  tunnel?.kill()
  return null
}

async function pinggy(): Promise<string | null> {
  const cache = join(import.meta.dirname, '..', 'node_modules', '.cache')
  await mkdir(cache, { recursive: true })
  return open(
    'ssh',
    [
      // Neither your ssh settings nor your keys are used.
      ...['-F', '/dev/null', '-T', '-p', '443'],
      ...[
        'PubkeyAuthentication=no',
        'StrictHostKeyChecking=accept-new',
        `UserKnownHostsFile="${join(cache, 'pinggy_host')}"`,
        'ServerAliveInterval=30',
        'ExitOnForwardFailure=yes',
        'ConnectTimeout=10',
      ].flatMap((option) => ['-o', option]),
      ...['-R', `0:localhost:${PORT}`, 'free@a.pinggy.io'],
    ],
    PINGGY_LINK,
  )
}

/** Starts a tunnel and waits for the address it's given; null if it gets none. */
function open(command: string, args: string[], pattern: RegExp): Promise<string | null> {
  return new Promise((resolve) => {
    const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'] })
    tunnel = child
    let heard = ''
    const read = (data: Buffer) => {
      if (heard.length < 100_000) heard += String(data)
      const link = pattern.exec(heard)?.[0]
      if (link) resolve(link)
    }
    child.stdout.on('data', read)
    child.stderr.on('data', read)
    child.on('error', () => resolve(null))
    child.on('exit', () => resolve(null))
    setTimeout(() => resolve(null), 25_000).unref()
  })
}

/** Asks Cloudflare's DNS over https: asking the router too early makes it remember a "no". */
async function isPublished(host: string): Promise<boolean> {
  const deadline = Date.now() + PUBLISH_MS
  while (Date.now() < deadline) {
    await wait(3_000)
    try {
      const reply = await fetch(`https://cloudflare-dns.com/dns-query?name=${host}&type=A`, {
        headers: { accept: 'application/dns-json' },
        signal: AbortSignal.timeout(5_000),
      })
      const { Answer } = (await reply.json()) as { Answer?: unknown[] }
      if (Answer?.length) return true
    } catch {
      // No answer this time; ask again.
    }
  }
  return false
}
