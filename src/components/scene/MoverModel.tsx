import { Billboard } from '@react-three/drei'
import type { ComponentType } from 'react'
import type { Tier } from '../../engine/types.ts'
import type { Fleet } from '../../fleets.ts'
import { picture, slotFor } from '../pictures.ts'
import { MOVER_NAMES } from '../theme.ts'
import { Enamel, Gold, usePhoto } from './materials.tsx'
import { FishingBoat, Superyacht, Xebec } from './movers/boats.tsx'
import { Rover, Taxi, WeddingCar } from './movers/cars.tsx'
import { Moped, RallyBike, Scooter } from './movers/motos.tsx'
import type { PartProps } from './movers/parts.tsx'
import { MailPlane, PrivateJet, WaterBomber } from './movers/planes.tsx'

const MODELS: Record<Fleet, Record<Tier, ComponentType<PartProps>>> = {
  CARS: { 1: Taxi, 3: Rover, 5: WeddingCar },
  MOTOS: { 1: Moped, 3: Scooter, 5: RallyBike },
  BOATS: { 1: FishingBoat, 3: Xebec, 5: Superyacht },
  PLANES: { 1: MailPlane, 3: WaterBomber, 5: PrivateJet },
}

export const BASE_RADIUS: Record<Tier, number> = { 1: 0.27, 3: 0.31, 5: 0.36 }

interface Props {
  fleet: Fleet
  tier: Tier
  color: string
}

/** The piece on its weighted base, or your own photo standing in the same base. */
export function MoverModel({ fleet, tier, color }: Props) {
  const Model = MODELS[fleet][tier]
  const photo = usePhoto(picture(slotFor.mover(MOVER_NAMES[fleet][tier])))
  const radius = BASE_RADIUS[tier]
  return (
    <group>
      <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[radius * 0.94, radius, 0.06, 40]} />
        <Enamel color={color} />
      </mesh>
      <mesh position={[0, 0.06, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[radius * 0.93, 0.014, 10, 48]} />
        <Gold />
      </mesh>
      <group position={[0, 0.065, 0]}>
        {photo ? (
          <Billboard position={[0, 0.36, 0]}>
            <mesh castShadow>
              <planeGeometry args={[0.84, 0.54]} />
              <meshBasicMaterial map={photo} transparent alphaTest={0.4} side={2} />
            </mesh>
          </Billboard>
        ) : (
          <Model color={color} />
        )}
      </group>
    </group>
  )
}
