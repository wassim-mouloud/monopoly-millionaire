import { Sparkles } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import { AdditiveBlending, DoubleSide } from 'three'
import type { Group, Mesh, MeshBasicMaterial } from 'three'
import type { GameState } from '../../engine/types.ts'
import { tilePoint, tileRect } from '../geometry.ts'
import { playerColor } from '../theme.ts'
import { clamp01, easeOut, prefersStill, useAppear } from './motion.ts'
import { CoinBurst } from './Pieces.tsx'

/** Light standing on the space a mover is heading for. */
export function Destination({ game }: { game: GameState }) {
  const beam = useRef<Mesh>(null)
  const ring = useRef<Mesh>(null)
  const to = game.phase === 'MOVING' ? game.movement?.to : undefined
  useFrame(({ clock }) => {
    const wave = prefersStill() ? 0.5 : (clock.elapsedTime * 1.4) % 1
    ring.current?.scale.setScalar(0.55 + wave * 0.6)
    if (ring.current) (ring.current.material as MeshBasicMaterial).opacity = 0.9 * (1 - wave)
    if (beam.current) (beam.current.material as MeshBasicMaterial).opacity = 0.16 + 0.07 * Math.sin(clock.elapsedTime * 6)
  })
  if (to === undefined) return null
  const { x, z, turn } = tilePoint(to)
  const color = playerColor(game.currentPlayer)
  return (
    <group position={[x, 0, z]} rotation={[0, turn, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <planeGeometry args={[tileRect(to).corner ? 1.56 : 0.97, 1.56]} />
        <meshBasicMaterial color={color} transparent opacity={0.28} depthWrite={false} />
      </mesh>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.07, 0.2]}>
        <ringGeometry args={[0.62, 0.7, 56]} />
        <meshBasicMaterial color={color} transparent depthWrite={false} />
      </mesh>
      <mesh ref={beam} position={[0, 0.9, 0.2]}>
        <cylinderGeometry args={[0.5, 0.4, 1.8, 40, 1, true]} />
        <meshBasicMaterial color={color} transparent opacity={0.2} depthWrite={false} side={DoubleSide} blending={AdditiveBlending} />
      </mesh>
    </group>
  )
}

/** A ring of light racing outwards, once. */
export function Shockwave({ color, size = 1.5, ms = 750 }: { color: string; size?: number; ms?: number }) {
  const ref = useRef<Mesh>(null)
  useAppear(ms, 0, (t) => {
    if (!ref.current) return
    ref.current.scale.setScalar(0.15 + easeOut(t) * size)
    ;(ref.current.material as MeshBasicMaterial).opacity = 0.85 * (1 - t)
    ref.current.visible = t < 1
  })
  return (
    <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, 0]}>
      <ringGeometry args={[0.78, 0.9, 64]} />
      <meshBasicMaterial color={color} transparent depthWrite={false} />
    </mesh>
  )
}

interface Splash {
  id: number
  space: number
  color: string
  coins: number
}

/** Celebrates what just happened: a city bought, a landing, a salary from GO. */
export function Celebrations({ game }: { game: GameState }) {
  const before = useRef(game)
  const count = useRef(0)
  const [splashes, setSplashes] = useState<Splash[]>([])

  useEffect(() => {
    const was = before.current
    before.current = game
    if (was === game || prefersStill()) return
    const fresh: Splash[] = []
    const add = (space: number, player: number, coins: number) =>
      fresh.push({ id: count.current++, space, color: playerColor(player), coins })

    for (const [key, { owner }] of Object.entries(game.properties)) {
      const last = was.properties[Number(key)]
      if (owner !== null && last && last.owner !== owner) add(Number(key), owner, 22)
    }
    if (was.phase === 'MOVING' && game.phase !== 'MOVING' && was.movement) {
      add(was.movement.to, was.currentPlayer, 0)
      if (was.movement.to < was.movement.from) add(0, was.currentPlayer, 40)
    }
    if (fresh.length === 0) return
    const ids = new Set(fresh.map((splash) => splash.id))
    setSplashes((all) => [...all, ...fresh])
    // Not cancelled by the next change: each batch clears itself.
    setTimeout(() => setSplashes((all) => all.filter((splash) => !ids.has(splash.id))), 2_600)
  }, [game])

  return splashes.map(({ id, space, color, coins }) => {
    const { x, z } = tilePoint(space)
    return (
      <group key={id} position={[x, 0, z]}>
        <Shockwave color={color} size={coins > 0 ? 1.9 : 1.2} />
        {coins > 0 && <CoinBurst count={coins} spread={0.8} />}
      </group>
    )
  })
}

/** Specks of light drifting over the board, so it's never quite still. */
export function Motes() {
  if (prefersStill()) return null
  return <Sparkles count={46} size={2.4} scale={[10, 2.4, 10]} position={[0, 1.6, 0]} speed={0.28} opacity={0.42} color="#f7ecd2" />
}

const PUFFS = 5

/** Dust kicked up wherever a mover touches down. `land` is filled in for the mover to call. */
export function Footsteps({ color, land }: { color: string; land: { current: (x: number, z: number) => void } }) {
  const group = useRef<Group>(null)
  const steps = useRef(Array.from({ length: PUFFS }, () => ({ x: 0, z: 0, at: -Infinity })))
  const next = useRef(0)
  useEffect(() => {
    land.current = (x, z) => {
      steps.current[next.current++ % PUFFS] = { x, z, at: performance.now() }
    }
  }, [land])
  useFrame(() => {
    const now = performance.now()
    group.current?.children.forEach((puff, n) => {
      const step = steps.current[n]
      if (!step) return
      const t = clamp01((now - step.at) / 480)
      puff.visible = t < 1
      puff.position.set(step.x, 0.03, step.z)
      puff.scale.setScalar(0.35 + easeOut(t) * 0.6)
      ;((puff as Mesh).material as MeshBasicMaterial).opacity = 0.6 * (1 - t)
    })
  })
  return (
    <group ref={group}>
      {steps.current.map((_, n) => (
        <mesh key={n} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
          <ringGeometry args={[0.5, 0.62, 40]} />
          <meshBasicMaterial color={color} transparent depthWrite={false} />
        </mesh>
      ))}
    </group>
  )
}
