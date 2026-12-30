import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import type { ThreeEvent } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import type { ReactNode } from 'react'
import { ExtrudeGeometry, MathUtils, PlaneGeometry, Shape, Vector2 } from 'three'
import type { Group, MeshStandardMaterial, Texture } from 'three'
import { BOARD, PROPERTY_INDEXES } from '../../engine/board.ts'
import { getCard } from '../../engine/cards.ts'
import { HOTEL_LEVEL } from '../../engine/constants.ts'
import { getRent } from '../../engine/rules.ts'
import type { DeckName, GameState } from '../../engine/types.ts'
import { SPAN, tileAt, tilePoint, tileRect } from '../geometry.ts'
import { picture } from '../pictures.ts'
import { money, playerColor } from '../theme.ts'
import { Enamel, Gold, Ivory, Lit, Slab, usePainted } from './materials.tsx'
import { bounceOut, clamp01, easeInOut, easeOut, prefersStill, useAppear } from './motion.ts'
import { boardTexture, CARD_SIZE, cardBack, cardFront, DECK_SPOTS } from './paint.tsx'
import { useViewStore } from './viewStore.ts'

const RIM = 0.17
const THICK = 0.2
const UNFOLD_MS = 1_500

/** One half of the folding board, its hinge along x = 0 and its face at y = 0. */
function Half({ side, map }: { side: 1 | -1; map: Texture | null }) {
  const face = useMemo(() => {
    const plane = new PlaneGeometry(SPAN / 2, SPAN).rotateX(-Math.PI / 2)
    const uv = plane.getAttribute('uv')
    for (let n = 0; n < uv.count; n++) uv.setX(n, uv.getX(n) / 2 + (side === 1 ? 0.5 : 0))
    return plane
  }, [side])
  const width = SPAN / 2 + RIM
  return (
    <group>
      <mesh position={[(side * width) / 2, -THICK / 2 - 0.012, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, THICK, SPAN + RIM * 2]} />
        <meshStandardMaterial color="#0d0c0e" roughness={0.6} />
      </mesh>
      {/* A brushed metal frame on the three outer edges. */}
      <mesh position={[side * (SPAN / 2 + RIM / 2), -0.03, 0]} castShadow receiveShadow>
        <boxGeometry args={[RIM, 0.09, SPAN + RIM * 2]} />
        <Gold />
      </mesh>
      {[1, -1].map((end) => (
        <mesh key={end} position={[(side * SPAN) / 4, -0.03, end * (SPAN / 2 + RIM / 2)]} castShadow receiveShadow>
          <boxGeometry args={[SPAN / 2, 0.09, RIM]} />
          <Gold />
        </mesh>
      ))}
      <mesh geometry={face} position={[(side * SPAN) / 4, 0, 0]} receiveShadow>
        <meshPhysicalMaterial
          key={map ? 'printed' : 'blank'}
          color={map ? '#ffffff' : '#0b0b0d'}
          map={map}
          roughness={0.62}
          clearcoat={0.18}
          clearcoatRoughness={0.35}
          envMapIntensity={0.45}
          specularIntensity={0.5}
        />
      </mesh>
    </group>
  )
}

/** Folded shut until a game starts, then opens flat. */
export function BoardModel({ open, children }: { open: boolean; children: ReactNode }) {
  const size = innerWidth < 1_024 ? 2_048 : 4_096
  const map = usePainted(`board-${size}`, () => boardTexture(size))
  const all = useRef<Group>(null)
  const lid = useRef<Group>(null)
  const progress = useRef(0)
  const { inspect, hover, setLaidOut } = useViewStore.getState()

  useFrame((_, delta) => {
    const step = prefersStill() ? 1 : (Math.min(delta, 0.05) * 1_000) / UNFOLD_MS
    progress.current = open ? clamp01(progress.current + step) : 0
    const laidOut = progress.current === 1
    if (useViewStore.getState().laidOut !== laidOut) setLaidOut(laidOut)
    const t = easeInOut(progress.current)
    if (lid.current) lid.current.rotation.z = -Math.PI * (1 - t)
    if (all.current) all.current.position.x = (-SPAN / 4) * (1 - t)
  })

  const under = (event: ThreeEvent<MouseEvent | PointerEvent>) => tileAt(event.point.x, event.point.z)
  const point = (index: number | null) => {
    if (useViewStore.getState().hovered === index) return
    hover(index)
    document.body.style.cursor = index !== null && BOARD[index]?.kind === 'PROPERTY' ? 'pointer' : ''
  }

  return (
    <group ref={all}>
      <Half side={1} map={map} />
      <group ref={lid} rotation={[0, 0, -Math.PI]}>
        <Half side={-1} map={map} />
      </group>
      {open && (
        <>
          <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 0.004, 0]}
            onPointerMove={(event) => point(under(event))}
            onPointerOut={() => point(null)}
            onClick={(event) => {
              const index = under(event)
              // A drag turns the camera; only a still click opens a deed.
              if (event.delta < 6 && index !== null && BOARD[index]?.kind === 'PROPERTY') inspect(index)
            }}
          >
            <planeGeometry args={[SPAN, SPAN]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {children}
        </>
      )}
    </group>
  )
}

/** A soft light on the space being pointed at, with its name standing over it. */
export function HoveredSpace({ game }: { game: GameState }) {
  const index = useViewStore((view) => view.hovered)
  const blocked = useViewStore((view) => view.inspecting !== null)
  if (index === null || blocked) return null
  const space = BOARD[index]
  if (!space) return null
  const { x, z, turn } = tilePoint(index)
  const property = game.properties[index]
  const owner = property?.owner != null ? game.players[property.owner] : null
  const note =
    space.kind !== 'PROPERTY'
      ? null
      : owner
        ? property?.mortgaged
          ? `${owner.name}, mortgaged`
          : `${owner.name}, rent ${money(getRent(game, index))}`
        : `For sale, ${money(space.price)}`
  return (
    <group position={[x, 0, z]}>
      <mesh rotation={[-Math.PI / 2, 0, turn]} position={[0, 0.008, 0]}>
        <planeGeometry args={[tileRect(index).corner ? 1.58 : 0.98, 1.58]} />
        <meshBasicMaterial color="#ffe08a" transparent opacity={0.2} depthWrite={false} />
      </mesh>
      <Html center position={[0, 0.95, 0]} zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
        <div className="rounded-md bg-onyx-deep/95 px-3 py-1.5 text-center whitespace-nowrap text-cream ring-1 ring-gold/60">
          <span className="block font-display text-base leading-tight text-gold-light">{space.name}</span>
          {note && <span className="block text-sm leading-tight">{note}</span>}
        </div>
      </Html>
    </group>
  )
}

/** Four beveled bars of polished gold, standing up off the board. */
const EMBLEM_BARS = [
  [[4, 88], [20, 4], [40, 4], [26, 88]],
  [[116, 88], [100, 4], [80, 4], [94, 88]],
  [[22, 4], [40, 4], [66, 62], [56, 82]],
  [[98, 4], [80, 4], [54, 62], [64, 82]],
] as const

export function GoldEmblem() {
  const ref = useRef<Group>(null)
  const bars = useMemo(
    () =>
      EMBLEM_BARS.map((points, n) => {
        const shape = new Shape(points.map(([x, y]) => new Vector2((x - 60) / 36, (46 - y) / 36)))
        return new ExtrudeGeometry(shape, {
          // Each bar a little higher than the last, so none share a surface where they cross.
          depth: 0.14 + n * 0.05,
          bevelSize: 0.03,
          bevelThickness: 0.05,
          bevelSegments: 5,
        }).rotateX(-Math.PI / 2)
      }),
    [],
  )
  useAppear(900, 0, (t) => {
    ref.current?.scale.set(1, Math.max(0.001, easeOut(t)), 1)
  })
  if (picture('board-center')) return null
  return (
    <group ref={ref} position={[0, 0, -1.35]}>
      {bars.map((bar, n) => (
        <mesh key={n} geometry={bar} castShadow receiveShadow>
          <Gold dull={n === 2} />
        </mesh>
      ))}
    </group>
  )
}

/** Drops its contents onto the board once, with a bounce. */
export function Drop({ from = 2.2, delay = 0, ms = 750, children }: { from?: number; delay?: number; ms?: number; children: ReactNode }) {
  const ref = useRef<Group>(null)
  useAppear(ms, delay, (t) => {
    if (!ref.current) return
    ref.current.visible = t > 0
    ref.current.position.y = from * (1 - bounceOut(t))
  })
  return (
    <group ref={ref} visible={false}>
      {children}
    </group>
  )
}

const gable = (w: number, h: number, d: number) =>
  new ExtrudeGeometry(new Shape([new Vector2(-w / 2, 0), new Vector2(w / 2, 0), new Vector2(0, h)]), {
    depth: d,
    bevelSize: 0.008,
    bevelThickness: 0.008,
    bevelSegments: 2,
  }).translate(0, 0, -d / 2)
const HOUSE_ROOF = gable(0.23, 0.11, 0.24)

function House() {
  return (
    <group>
      <mesh position={[0, 0.07, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.17, 0.14, 0.21]} />
        <Enamel color="#3ccf80" />
      </mesh>
      <mesh geometry={HOUSE_ROOF} position={[0, 0.14, 0]} castShadow>
        <Enamel color="#23935a" />
      </mesh>
      <mesh position={[0.055, 0.23, -0.05]} castShadow>
        <boxGeometry args={[0.035, 0.09, 0.035]} />
        <Ivory />
      </mesh>
      {[-0.045, 0.045].map((x) => (
        <mesh key={x} position={[x, 0.08, 0.106]}>
          <boxGeometry args={[0.035, 0.045, 0.006]} />
          <Lit />
        </mesh>
      ))}
    </group>
  )
}

function Hotel() {
  return (
    <group>
      {([[0.66, 0.22, 0.25, 0.11], [0.42, 0.18, 0.21, 0.31], [0.2, 0.12, 0.16, 0.46]] as const).map(([w, h, d, y]) => (
        <group key={y} position={[0, y, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[w, h, d]} />
            <Enamel color="#e0384b" />
          </mesh>
          <mesh position={[0, h / 2, 0]} castShadow>
            <boxGeometry args={[w + 0.025, 0.018, d + 0.025]} />
            <Gold />
          </mesh>
          {Array.from({ length: Math.round(w / 0.1) }, (_, n, count = Math.round(w / 0.1)) => (
            <mesh key={n} position={[(n - (count - 1) / 2) * 0.095, 0, d / 2 + 0.002]}>
              <boxGeometry args={[0.04, h * 0.5, 0.006]} />
              <Lit />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[0, 0.6, 0]}>
        <coneGeometry args={[0.03, 0.14, 12]} />
        <Gold />
      </mesh>
    </group>
  )
}

/** A face-down card waiting on a property; it whirls up and away when someone takes it. */
function WaitingFortune({ present, back, phase }: { present: boolean; back: Texture | null; phase: number }) {
  const ref = useRef<Group>(null)
  const halo = useRef<MeshStandardMaterial>(null)
  const gone = useRef(present ? 0 : 1)
  useFrame(({ clock }, delta) => {
    gone.current = clamp01(gone.current + (present ? -1 : delta / 0.9))
    const t = prefersStill() && !present ? 1 : easeOut(gone.current)
    if (halo.current) halo.current.emissiveIntensity = 0.55 + 0.35 * Math.sin(clock.elapsedTime * 2 + phase)
    if (!ref.current) return
    ref.current.visible = t < 1
    ref.current.position.y = 0.03 + t * 2.6
    ref.current.rotation.set(t * Math.PI, 0.12 * Math.sin(phase * 5) + t * 5, 0)
    ref.current.scale.setScalar(1 - 0.7 * t)
  })
  return (
    <group ref={ref} position={[0.33, 0.03, 0.36]}>
      <Slab size={[0.23, 0.025, 0.31]} top={back} bottom={back} edge="#d8b24a" />
      <mesh position={[0, -0.012, 0]}>
        <boxGeometry args={[0.27, 0.008, 0.35]} />
        <meshStandardMaterial ref={halo} color="#ffcf5e" emissive="#ffb92e" emissiveIntensity={0.6} />
      </mesh>
    </group>
  )
}

/** Everything standing on the properties: Fortune cards, owner markers, houses and hotels. */
export function Properties({ game }: { game: GameState }) {
  const back = usePainted('back-FORTUNE', () => cardBack('FORTUNE'))
  return PROPERTY_INDEXES.map((index, order) => {
    const property = game.properties[index]
    if (!property) return null
    const { x, z, turn } = tilePoint(index)
    const hotel = property.buildings === HOTEL_LEVEL
    return (
      <group key={index} position={[x, 0, z]} rotation={[0, turn, 0]}>
        <Drop from={3} delay={order * 45}>
          <WaitingFortune present={property.fortuneCard !== null} back={back} phase={order} />
        </Drop>
        {property.owner !== null && (
          <Drop key={property.owner} from={1.4}>
            <mesh position={[0, 0.035, 0.74]} castShadow>
              <boxGeometry args={[0.88, 0.07, 0.08]} />
              <Enamel color={playerColor(property.owner)} />
            </mesh>
          </Drop>
        )}
        {property.mortgaged && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
            <planeGeometry args={[0.97, 1.57]} />
            <meshBasicMaterial color="#000000" transparent opacity={0.66} depthWrite={false} />
          </mesh>
        )}
        <group position={[0, 0, -0.63]}>
          {hotel ? (
            <Drop key="hotel" from={3}>
              <Hotel />
            </Drop>
          ) : (
            Array.from({ length: property.buildings }, (_, n) => (
              <Drop key={n} delay={n * 60}>
                <group position={[-0.36 + n * 0.24, 0, 0]}>
                  <House />
                </group>
              </Drop>
            ))
          )}
        </group>
      </group>
    )
  })
}

/** The two decks; the drawn card rises off its deck and turns to face the table. */
export function Decks({ game }: { game: GameState }) {
  const backs = {
    CHANCE: usePainted('back-CHANCE', () => cardBack('CHANCE')),
    LIFESTYLE: usePainted('back-LIFESTYLE', () => cardBack('LIFESTYLE')),
  }
  const drawn = game.phase === 'SPACE_ACTION' && game.spaceAction?.kind === 'CARD' ? game.spaceAction : null
  return (Object.keys(DECK_SPOTS) as DeckName[]).map((deck) => {
    const spot = DECK_SPOTS[deck]
    return (
      <group key={deck} position={[spot.x, 0, spot.z]} rotation={[0, spot.turn, 0]}>
        <Drop from={2.5} delay={300}>
          {/* A slightly untidy stack. */}
          {Array.from({ length: 7 }, (_, n) => (
            <group key={n} position={[Math.sin(n * 4) * 0.012, 0.02 + n * 0.034, Math.cos(n * 7) * 0.012]} rotation={[0, Math.sin(n * 9) * 0.025, 0]}>
              <Slab size={[CARD_SIZE.w, 0.031, CARD_SIZE.h]} top={backs[deck]} />
            </group>
          ))}
        </Drop>
        {drawn?.deck === deck && (
          <DrawnCard key={`${game.turn}-${drawn.cardId}`} cardId={drawn.cardId} back={backs[deck]} turn={spot.turn} />
        )}
      </group>
    )
  })
}

function DrawnCard({ cardId, back, turn }: { cardId: string; back: Texture | null; turn: number }) {
  const card = getCard(cardId)
  const front = usePainted(`front-${cardId}`, () => cardFront(card.title, card.text))
  const ref = useRef<Group>(null)
  useAppear(1_000, 0, (raw) => {
    const t = easeInOut(raw)
    if (!ref.current) return
    ref.current.position.set(0, MathUtils.lerp(0.3, 1.5, t), 0.3 * t)
    // The back starts on top; half a turn about the long side shows the front.
    ref.current.rotation.set(0.6 * t, -turn * t, Math.PI * (1 - t), 'YXZ')
    ref.current.scale.setScalar(1 + 0.45 * t)
  })
  return (
    <group ref={ref} position={[0, 0.3, 0]}>
      <Slab size={[CARD_SIZE.w, 0.031, CARD_SIZE.h]} top={front} bottom={back} />
    </group>
  )
}
