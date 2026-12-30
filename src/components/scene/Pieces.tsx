import { FLEETS } from '../../fleets.ts'
import { useFrame } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { MathUtils, Object3D, Vector2, Quaternion, SphereGeometry, Vector3 } from 'three'
import type { Group, InstancedMesh, Mesh } from 'three'
import { RoundedBox } from '@react-three/drei'
import type { BillStack } from '../../engine/money.ts'
import type { Dice, GameState, Player } from '../../engine/types.ts'
import type { Fleet } from '../../store/gameStore.ts'
import { BANK_SPOTS, pathBetween, tilePoint, tileRect } from '../geometry.ts'
import { playerColor } from '../theme.ts'
import { DICE_MS, moveDuration, pace } from '../timing.ts'
import { Slab, usePainted } from './materials.tsx'
import { bounceOut, clamp01, cubeLift, DIE_FACES, dieRest, easeInOut, easeOut, prefersStill, useAppear } from './motion.ts'
import { BASE_RADIUS, MoverModel } from './MoverModel.tsx'
import { billTexture } from './paint.tsx'
import { Footsteps } from './Effects.tsx'

/** Where each mover is right now, shared with the camera and the flying cash. */
export const spots = new Map<number, Vector3>()
/** When the dice last hit the board, so the camera can feel it. */
export const impact = { at: -Infinity }

/** Movers sharing a space stand apart. */
const SLOTS = [[-0.22, -0.1], [0.22, 0.38], [-0.22, 0.46], [0.22, -0.2]] as const

function standAt(game: GameState, player: Player, space: number): { at: Vector3; crowded: boolean } {
  const here = game.players.filter(
    (other) => !other.bankrupt && (other.id === player.id || other.position === space),
  )
  const slot = SLOTS[here.indexOf(player)] ?? [0, 0]
  const wide = tileRect(space).corner ? 1.7 : 1
  const crowded = here.length > 1
  const { x, z } = crowded ? tilePoint(space, slot[0] * wide, slot[1] * wide) : tilePoint(space, 0, 0.2)
  return { at: new Vector3(x, 0, z), crowded: crowded && wide === 1 }
}

interface Journey {
  points: Vector3[]
  start: number
  ms: number
  height: number
}

export function Movers({ game, fleets, fast }: { game: GameState; fleets: Fleet[]; fast: boolean }) {
  return game.players
    .filter((player) => !player.bankrupt)
    .map((player) => (
      <Mover key={player.id} game={game} player={player} fleet={fleets[player.id] ?? 'CARS'} fast={fast} />
    ))
}

const SWAY: Record<Fleet, [pace: number, reach: number]> = {
  CARS: [2, 0.014],
  MOTOS: [1.6, 0.07],
  BOATS: [2.2, 0.045],
  PLANES: [1.4, 0.045],
}

function Mover({ game, player, fleet, fast }: { game: GameState; player: Player; fleet: Fleet; fast: boolean }) {
  const current = player.id === game.currentPlayer && game.phase !== 'GAME_OVER'
  const movement = current && game.phase === 'MOVING' ? game.movement : null
  const color = playerColor(player.id)
  const { at, crowded } = standAt(game, player, player.position)
  const body = useRef<Group>(null)
  const lean = useRef<Group>(null)
  const ring = useRef<Mesh>(null)
  const journey = useRef<Journey | null>(null)
  const position = useRef(at.clone())
  const land = useRef<(x: number, z: number) => void>(() => {})
  const lastStep = useRef(0)
  const heading = useRef(Math.PI + tilePoint(player.position).turn)

  useLayoutEffect(() => {
    if (!movement) return
    lastStep.current = 0
    journey.current = {
      points: pathBetween(movement.from, movement.to).map((space) => standAt(game, player, space).at),
      start: performance.now(),
      ms: moveDuration(movement.from, movement.to, fast),
      height: 0.6,
    }
    // One journey per movement, whatever else changes meanwhile.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [movement])

  useFrame(({ clock }, delta) => {
    if (!body.current || !lean.current) return
    const now = performance.now()
    const still = prefersStill()
    // Being sent somewhere (Kharrouba, a trip) is one great leap.
    if (!movement && !journey.current && position.current.distanceTo(at) > 1.6) {
      journey.current = { points: [position.current.clone(), at], start: now, ms: 900, height: 2.4 }
    }
    const trip = journey.current
    let hop = 0
    let squash = 0
    let goal = Math.PI + tilePoint(player.position).turn
    if (trip) {
      const t = still ? 1 : clamp01((now - trip.start) / trip.ms)
      const along = t * (trip.points.length - 1)
      const step = Math.min(Math.floor(along), trip.points.length - 2)
      const [a, b] = [trip.points[step], trip.points[step + 1]]
      const touched = t === 1 ? trip.points.length - 1 : step
      const under = trip.points[touched]
      if (touched > lastStep.current && under) land.current(under.x, under.z)
      lastStep.current = touched
      if (a && b) {
        const part = along - step
        position.current.lerpVectors(a, b, easeInOut(part) * 0.6 + part * 0.4)
        hop = Math.sin(Math.PI * part) * trip.height
        squash = Math.max(0, 1 - Math.min(part, 1 - part) * 9) * 0.14
        goal = Math.atan2(-(b.z - a.z), b.x - a.x)
      }
      if (t === 1 && !movement) {
        journey.current = null
        lastStep.current = 0
      }
    } else {
      position.current.x = MathUtils.damp(position.current.x, at.x, 7, delta)
      position.current.z = MathUtils.damp(position.current.z, at.z, 7, delta)
    }
    const turn = Math.atan2(Math.sin(goal - heading.current), Math.cos(goal - heading.current))
    heading.current += turn * (1 - Math.exp(-12 * delta))
    body.current.position.set(position.current.x, hop, position.current.z)
    body.current.rotation.y = heading.current
    const size = MathUtils.damp(body.current.scale.x, crowded && !trip ? 0.8 : 1, 8, delta)
    body.current.scale.set(size, size * (1 - squash), size)
    // Boats rock, aircraft bank and motorcycles lean while it's their turn; everything tips into a hop.
    const [pace, reach] = SWAY[fleet]
    const sway = still || !current ? 0 : Math.sin(clock.elapsedTime * pace) * reach
    lean.current.rotation.set(sway, 0, trip && !still ? hop * 0.22 : sway * 0.6)
    if (ring.current) {
      ring.current.visible = current
      ring.current.position.set(position.current.x, 0.012, position.current.z)
      ring.current.scale.setScalar(1 + (still ? 0 : 0.09 * Math.sin(clock.elapsedTime * 4)))
    }
    spots.set(player.id, position.current)
  })

  return (
    <>
      <group ref={body} position={at}>
        <group ref={lean}>
          <Arrival key={player.tier} tier={player.tier}>
            <MoverModel fleet={fleet} tier={player.tier} color={color} />
          </Arrival>
        </group>
      </group>
      <Footsteps color={color} land={land} />
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[BASE_RADIUS[player.tier] + 0.05, BASE_RADIUS[player.tier] + 0.1, 48]} />
        <meshBasicMaterial color={color} transparent opacity={0.9} depthWrite={false} />
      </mesh>
    </>
  )
}

/** A new piece spins up out of a shower of gold; the first one just drops in. */
function Arrival({ tier, children }: { tier: number; children: ReactNode }) {
  const ref = useRef<Group>(null)
  useAppear(tier === 1 ? 800 : 1_300, tier === 1 ? 500 : 0, (t) => {
    if (!ref.current) return
    if (tier === 1) {
      ref.current.position.y = 3 * (1 - bounceOut(t))
      return
    }
    ref.current.position.y = Math.sin(Math.PI * t) * 1.1
    ref.current.rotation.y = easeOut(t) * Math.PI * 4
    ref.current.scale.setScalar(Math.max(0.01, easeOut(clamp01(t * 1.6))))
  })
  return (
    <>
      <group ref={ref} position={[0, tier === 1 ? 3 : 0, 0]}>
        {children}
      </group>
      {tier > 1 && <CoinBurst count={36} />}
    </>
  )
}

const dummy = new Object3D()

/** Half a coin seen from the side: a sunken face inside a raised rim. */
const COIN = [[0, -0.007], [0.062, -0.007], [0.068, -0.014], [0.088, -0.014], [0.088, 0.014], [0.068, 0.014], [0.062, 0.007], [0, 0.007]].map(
  ([x = 0, y = 0]) => new Vector2(x, y),
)

/** Gold coins thrown up from a point, tumbling back down. */
export function CoinBurst({ count, spread = 1.3 }: { count: number; spread?: number }) {
  const ref = useRef<InstancedMesh>(null)
  const start = useRef<number | null>(null)
  const coins = useMemo(
    () =>
      Array.from({ length: count }, () => ({
        angle: Math.random() * Math.PI * 2,
        out: (0.3 + Math.random()) * spread,
        up: 3.2 + Math.random() * 3,
        spin: 5 + Math.random() * 12,
      })),
    [count, spread],
  )
  useFrame(() => {
    if (!ref.current) return
    start.current ??= performance.now()
    const t = (performance.now() - start.current) / 1_000
    ref.current.visible = t < 2.4 && !prefersStill()
    if (!ref.current.visible) return
    coins.forEach((coin, n) => {
      const y = 0.2 + coin.up * t - 4.9 * t * t
      const slide = coin.out * Math.min(t, 1.3)
      dummy.position.set(Math.cos(coin.angle) * slide, Math.max(0.02, y), Math.sin(coin.angle) * slide)
      dummy.rotation.set(y > 0.02 ? t * coin.spin : 0, coin.angle, 0)
      dummy.scale.setScalar(clamp01((2.4 - t) * 3))
      dummy.updateMatrix()
      ref.current?.setMatrixAt(n, dummy.matrix)
    })
    ref.current.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} castShadow frustumCulled={false}>
      <latheGeometry args={[COIN, 28]} />
      <meshStandardMaterial color="#d9a441" metalness={0.45} roughness={0.42} emissive="#6b4310" emissiveIntensity={0.55} />
    </instancedMesh>
  )
}

const DIE = 0.48
/** Each player throws from their own side of the table. */
const THROW_FROM = [[0, 6.5], [-6.5, 1], [0, -6.5], [6.5, 1]] as const

const PIPS: Record<number, readonly (readonly [number, number])[]> = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, 1], [-1, 1], [1, -1]],
  5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]],
  6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]],
}
const FLOAT_AXIS = new Vector3(0.75, 0.5, 0.35).normalize()
const PIP = new SphereGeometry(0.046, 18, 12).scale(1, 0.22, 1)

/** Repeatable per throw, so a redraw never moves resting dice. */
const scatter = (n: number) => {
  const value = Math.sin(n * 78.233) * 43_758.5453
  return value - Math.floor(value)
}

interface DiceProps {
  dice: Dice
  throws: number
  fast: boolean
  thrower: number
  /** It's this person's throw, so the dice float up and turn while they wait. */
  ready: boolean
}

export function RollingDice({ dice, ...rest }: DiceProps) {
  return ([0, 1] as const).map((n) => <Die key={n} n={n} value={dice[n]} {...rest} />)
}

function Die({ n, value, throws, fast, thrower, ready }: Omit<DiceProps, 'dice'> & { n: 0 | 1; value: number }) {
  const lift = useRef(0)
  const float = useRef(new Quaternion())
  const ref = useRef<Group>(null)
  const start = useRef(-Infinity)
  const hit = useRef(true)
  const first = useRef(throws)
  const plan = useMemo(() => {
    const seed = throws * 2 + n
    const side = n === 0 ? -1 : 1
    const end = new Vector3(side * (0.42 + scatter(seed) * 0.4), 0, 1.55 + scatter(seed + 50) * 0.35)
    const [fromX, fromZ] = THROW_FROM[thrower % THROW_FROM.length] ?? [0, 6.5]
    const begin = new Vector3(fromX + side * 0.4, 0, fromZ)
    const path = end.clone().sub(begin)
    const axis = new Vector3(0, 1, 0).cross(path).normalize()
    // A little off true, so the two never tumble in step.
    axis.applyAxisAngle(new Vector3(0, 1, 0), (scatter(seed + 9) - 0.5) * 0.9)
    return { begin, end, axis, length: path.length(), rest: dieRest(value, scatter(seed + 20) * Math.PI * 2) }
    // The thrower is read as the dice leave the hand, not when the turn passes on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [throws, value, n])

  useLayoutEffect(() => {
    if (throws !== first.current) {
      start.current = performance.now()
      hit.current = false
    }
    first.current = -1
  }, [throws])

  const spin = useRef(new Quaternion())
  useFrame(({ clock }, delta) => {
    if (!ref.current) return
    const t = prefersStill() ? 1 : clamp01((performance.now() - start.current) / pace(DICE_MS, fast))
    if (!hit.current && t > 0.4) {
      hit.current = true
      impact.at = performance.now()
    }
    const travelled = 1 - (1 - t) ** 2.4
    ref.current.position.lerpVectors(plan.begin, plan.end, travelled)
    spin.current.setFromAxisAngle(plan.axis, (-(1 - travelled) * plan.length) / (DIE * 0.42))
    ref.current.quaternion.copy(spin.current).multiply(plan.rest)
    ref.current.position.y = 2.4 * (1 - bounceOut(clamp01(t / 0.8))) + cubeLift(ref.current.quaternion, DIE * 0.96)
    lift.current = t < 1 ? 0 : MathUtils.damp(lift.current, ready && !prefersStill() ? 1 : 0, 5, delta)
    if (lift.current < 0.001) return
    // Floating: a slow turn on a tilted axis, each die in its own time.
    const time = clock.elapsedTime + n * 1.7
    float.current.setFromAxisAngle(FLOAT_AXIS, Math.sin(time * 0.7) * 0.75 * lift.current)
    ref.current.quaternion.premultiply(float.current)
    ref.current.position.y += lift.current * (0.55 + Math.sin(time * 1.6) * 0.07)
  })

  return (
    <group ref={ref}>
      <RoundedBox args={[DIE, DIE, DIE]} radius={0.07} smoothness={5} castShadow receiveShadow>
        <meshPhysicalMaterial color="#fbf3df" roughness={0.22} clearcoat={1} clearcoatRoughness={0.08} />
      </RoundedBox>
      {Object.entries(DIE_FACES).map(([face, normal]) => (
        <group key={face} quaternion={new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(...normal))}>
          {PIPS[Number(face)]?.map(([x, z]) => (
            <mesh key={`${x}${z}`} geometry={PIP} position={[x * 0.125, DIE / 2, z * 0.125]}>
              <meshStandardMaterial color="#141210" roughness={0.35} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}

/** The bank's money comes from the middle of the board. */
const BANK = new Vector3(0, 0.2, -2.4)
const BILL_VALUES: BillStack['value'][] = [1_000, 5_000, 10_000, 20_000, 50_000, 100_000]

/** Six piles of money around the diamond. */
export function Bank() {
  return BANK_SPOTS.map(({ value, x, z, turn }, n) => {
    const height = 0.3 + ((n * 5) % 3) * 0.06
    return (
      <group key={value} position={[x, 0.005 + height / 2, z]} rotation={[0, turn, 0]}>
        <BillSlab value={value} height={height} width={1.2} />
      </group>
    )
  })
}

function BillSlab({ value, height, width }: { value: BillStack['value']; height: number; width: number }) {
  const texture = usePainted(`bill-${value}`, () => billTexture(value))
  return <Slab size={[width, height, width / 2]} top={texture} bottom={texture} edge="#ddd3b6" />
}

interface Payment {
  id: number
  from: number | null
  to: number | null
  value: BillStack['value']
}

const FLIGHT_MS = 900
const GAP_MS = 80
const BILLS = 6
let payments = 0

/** Whenever cash changes hands, bills fly between the movers and the bank. */
export function FlyingCash({ game }: { game: GameState }) {
  const before = useRef(game.players.map((player) => player.cash))
  const [flying, setFlying] = useState<Payment[]>([])

  useEffect(() => {
    const changes = game.players.map((player, id) => ({ id, by: player.cash - (before.current[id] ?? player.cash) }))
    before.current = game.players.map((player) => player.cash)
    const payers = changes.filter(({ by }) => by < 0)
    const earners = changes.filter(({ by }) => by > 0)
    if (payers.length + earners.length === 0 || prefersStill()) return
    const bill = (amount: number) => BILL_VALUES.findLast((value) => value <= Math.max(1_000, Math.abs(amount) / 2)) ?? 1_000
    const batch: Payment[] =
      payers.length > 0 && earners.length > 0
        ? payers.flatMap((payer) =>
            earners.map((earner) => ({ id: payments++, from: payer.id, to: earner.id, value: bill(earner.by) })),
          )
        : [...payers, ...earners].map(({ id, by }) => ({
            id: payments++,
            from: by < 0 ? id : null,
            to: by < 0 ? null : id,
            value: bill(by),
          }))
    const ids = new Set(batch.map((payment) => payment.id))
    setFlying((all) => [...all, ...batch])
    // Not cancelled by the next change: each batch clears itself.
    setTimeout(() => setFlying((all) => all.filter((payment) => !ids.has(payment.id))), FLIGHT_MS + GAP_MS * BILLS + 100)
  }, [game.players])

  return flying.flatMap((payment) =>
    Array.from({ length: BILLS }, (_, n) => <FlyingBill key={`${payment.id}-${n}`} payment={payment} n={n} />),
  )
}

function FlyingBill({ payment, n }: { payment: Payment; n: number }) {
  const ref = useRef<Group>(null)
  useAppear(FLIGHT_MS, n * GAP_MS, (t) => {
    if (!ref.current) return
    const from = payment.from === null ? BANK : spots.get(payment.from)
    const to = payment.to === null ? BANK : spots.get(payment.to)
    if (!from || !to) return
    ref.current.visible = t > 0 && t < 1
    ref.current.position.lerpVectors(from, to, easeInOut(t))
    ref.current.position.y += 0.3 + Math.sin(Math.PI * t) * (1.6 + n * 0.12)
    ref.current.rotation.set(Math.sin(t * 9 + n) * 0.6, n * 0.7 + t * 3, Math.cos(t * 8 + n) * 0.5)
  })
  return (
    <group ref={ref} visible={false}>
      <BillSlab value={payment.value} height={0.012} width={0.72} />
    </group>
  )
}

/** The twelve pieces on show around the box before a game starts. */
export function Showcase() {
  const pieces = FLEETS.flatMap((fleet, line) =>
    ([1, 3, 5] as const).map((tier, n) => ({ fleet, tier, line, n })),
  )
  // Two families on each side of the box, the first tier nearest.
  return pieces.map(({ fleet, tier, line, n }) => (
    <Turntable key={`${fleet}${tier}`} x={([-7.1, -4.9, 4.9, 7.1][line] ?? 0) * (1 + n * 0.09)} z={3 - n * 2.9} phase={n + line}>
      <MoverModel fleet={fleet} tier={tier} color={playerColor(line)} />
    </Turntable>
  ))
}

function Turntable({ x, z, phase, children }: { x: number; z: number; phase: number; children: ReactNode }) {
  const ref = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = phase + (prefersStill() ? 0.6 : clock.elapsedTime * 0.35)
  })
  return (
    <group ref={ref} position={[x, -0.22, z]} scale={1.85}>
      {children}
    </group>
  )
}

