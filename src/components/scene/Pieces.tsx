import { useFrame } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { MathUtils, Object3D, Quaternion, SphereGeometry, Vector3 } from 'three'
import type { Group, InstancedMesh, Mesh } from 'three'
import { RoundedBox } from '@react-three/drei'
import type { BillStack } from '../../engine/money.ts'
import type { Dice, GameState, Player } from '../../engine/types.ts'
import type { Fleet } from '../../store/gameStore.ts'
import { pathBetween, tilePoint, tileRect } from '../geometry.ts'
import { playerColor } from '../theme.ts'
import { DICE_MS, moveDuration, pace } from '../timing.ts'
import { Gold, Slab, usePainted } from './materials.tsx'
import { bounceOut, clamp01, cubeLift, DIE_FACES, dieRest, easeInOut, easeOut, prefersStill, useAppear } from './motion.ts'
import { BASE_RADIUS, MoverModel } from './MoverModel.tsx'
import { billTexture } from './paint.tsx'

/** Where each mover is right now, shared with the camera and the flying cash. */
export const spots = new Map<number, Vector3>()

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
      <Mover key={player.id} game={game} player={player} fleet={fleets[player.id] ?? 'SEA'} fast={fast} />
    ))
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
  const heading = useRef(Math.PI + tilePoint(player.position).turn)

  useLayoutEffect(() => {
    if (!movement) return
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
    // Being sent somewhere (Jail, a trip) is one great leap.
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
      if (a && b) {
        const part = along - step
        position.current.lerpVectors(a, b, easeInOut(part) * 0.6 + part * 0.4)
        hop = Math.sin(Math.PI * part) * trip.height
        squash = Math.max(0, 1 - Math.min(part, 1 - part) * 9) * 0.14
        goal = Math.atan2(-(b.z - a.z), b.x - a.x)
      }
      if (t === 1 && !movement) journey.current = null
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
    // Boats rock and aircraft bank while it's their turn; everything tips into a hop.
    const sway = still || !current ? 0 : Math.sin(clock.elapsedTime * (fleet === 'SEA' ? 2.2 : 1.4)) * 0.045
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
      <cylinderGeometry args={[0.075, 0.075, 0.016, 20]} />
      <Gold />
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
const PIP = new SphereGeometry(0.046, 18, 12).scale(1, 0.22, 1)

/** Repeatable per throw, so a redraw never moves resting dice. */
const scatter = (n: number) => {
  const value = Math.sin(n * 78.233) * 43_758.5453
  return value - Math.floor(value)
}

export function RollingDice({ dice, throws, fast, thrower }: { dice: Dice; throws: number; fast: boolean; thrower: number }) {
  return ([0, 1] as const).map((n) => (
    <Die key={n} n={n} value={dice[n]} throws={throws} fast={fast} thrower={thrower} />
  ))
}

function Die({ n, value, throws, fast, thrower }: { n: 0 | 1; value: number; throws: number; fast: boolean; thrower: number }) {
  const ref = useRef<Group>(null)
  const start = useRef(-Infinity)
  const first = useRef(throws)
  const plan = useMemo(() => {
    const seed = throws * 2 + n
    const side = n === 0 ? -1 : 1
    const end = new Vector3(side * (0.42 + scatter(seed) * 0.5), 0, 1.35 + scatter(seed + 50) * 1.1)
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
    if (throws !== first.current) start.current = performance.now()
    first.current = -1
  }, [throws])

  const spin = useRef(new Quaternion())
  useFrame(() => {
    if (!ref.current) return
    const t = prefersStill() ? 1 : clamp01((performance.now() - start.current) / pace(DICE_MS, fast))
    const travelled = 1 - (1 - t) ** 2.4
    ref.current.position.lerpVectors(plan.begin, plan.end, travelled)
    spin.current.setFromAxisAngle(plan.axis, (-(1 - travelled) * plan.length) / (DIE * 0.42))
    ref.current.quaternion.copy(spin.current).multiply(plan.rest)
    ref.current.position.y = 2.4 * (1 - bounceOut(clamp01(t / 0.8))) + cubeLift(ref.current.quaternion, DIE * 0.96)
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

/** The bank's tray, behind the board. */
const BANK = new Vector3(0, 0.2, -6.6)
const PILES: { value: BillStack['value']; height: number }[] = [
  { value: 1_000, height: 0.3 },
  { value: 5_000, height: 0.38 },
  { value: 10_000, height: 0.44 },
  { value: 20_000, height: 0.36 },
  { value: 50_000, height: 0.42 },
  { value: 100_000, height: 0.3 },
]

export function Bank() {
  return (
    <group position={[0, -0.22, BANK.z]}>
      <RoundedBox args={[7, 0.12, 1.1]} radius={0.04} position={[0, 0.05, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial color="#121114" roughness={0.35} clearcoat={0.8} />
      </RoundedBox>
      <mesh position={[0, 0.1, 0.55]} castShadow>
        <boxGeometry args={[7, 0.06, 0.04]} />
        <Gold />
      </mesh>
      {PILES.map((pile, n) => (
        <group key={pile.value} position={[(n - 2.5) * 1.12, 0.11 + pile.height / 2, 0]} rotation={[0, Math.sin(n * 5) * 0.05, 0]}>
          <BillSlab value={pile.value} height={pile.height} width={0.98} />
        </group>
      ))}
    </group>
  )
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
    const bill = (amount: number) => PILES.findLast(({ value }) => value <= Math.max(1_000, Math.abs(amount) / 2))?.value ?? 1_000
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

/** The six pieces on show around the box before a game starts. */
export function Showcase() {
  const pieces = (['SEA', 'AIR'] as const).flatMap((fleet) =>
    ([1, 3, 5] as const).map((tier, n) => ({ fleet, tier, side: fleet === 'SEA' ? -1 : 1, n })),
  )
  return pieces.map(({ fleet, tier, side, n }) => (
    <Turntable key={`${fleet}${tier}`} x={side * (5.6 + n * 0.35)} z={3 - n * 2.9} phase={n + side}>
      <MoverModel fleet={fleet} tier={tier} color={playerColor(side === -1 ? 0 : 1)} />
    </Turntable>
  ))
}

function Turntable({ x, z, phase, children }: { x: number; z: number; phase: number; children: ReactNode }) {
  const ref = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = phase + (prefersStill() ? 0.6 : clock.elapsedTime * 0.35)
  })
  return (
    <group ref={ref} position={[x, -0.22, z]} scale={2.3}>
      {children}
    </group>
  )
}

